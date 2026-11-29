<template>
  <aside
    class="docs-sidebar"
    :class="{ 'is-open': isOpen }"
    :style="{ '--path-accent': activePath?.themeColor || '#00f0ff' }"
  >
    <div class="sidebar-inner">
      <!-- Top Back to Catalog + Mobile Close -->
      <div class="sidebar-top-bar">
        <button type="button" class="back-catalog-btn" @click="$emit('back-to-catalog')">
          <i class="fa-solid fa-grid-2"></i>
          <span>Semua Learning Path</span>
        </button>
        <button
          type="button"
          class="close-sidebar-btn"
          @click="$emit('close')"
          aria-label="Tutup Sidebar"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Active Path Card + Switcher -->
      <div class="active-path-card" v-if="activePath">
        <div class="path-card-head">
          <div class="path-emblem">
            <i :class="activePath.icon || 'fa-solid fa-book'"></i>
          </div>
          <div class="path-meta">
            <div class="path-title-row">
              <h2 class="path-name">{{ activePath.title }}</h2>
            </div>
            <div class="path-sub-row">
              <span v-if="activePath.isFullyFree" class="mini-pill free">GRATIS</span>
              <span v-else class="mini-pill pro">PRO</span>
              <span class="path-counts">{{ activePath.totalChapters }} Bab · {{ activePath.totalLessons }} Materi</span>
            </div>
          </div>
        </div>

        <!-- Quick Path Switcher Dropdown -->
        <div class="path-switcher-wrap" v-if="allPaths.length > 1">
          <button
            type="button"
            class="path-switcher-btn"
            @click="showSwitcher = !showSwitcher"
            :aria-expanded="showSwitcher"
          >
            <span>Ganti Learning Path</span>
            <i class="fa-solid fa-chevron-down" :class="{ rotated: showSwitcher }"></i>
          </button>

          <div v-if="showSwitcher" class="path-switcher-menu">
            <button
              v-for="p in allPaths"
              :key="'sw-' + p.slug"
              type="button"
              class="switcher-option"
              :class="{ active: p.slug === activePath.slug }"
              @click="handleSwitchPath(p)"
            >
              <i :class="p.icon" :style="{ color: p.themeColor }"></i>
              <span class="sw-title">{{ p.title }}</span>
              <span v-if="p.isFullyFree" class="sw-tag free">Gratis</span>
              <span v-else class="sw-tag pro">PRO</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Local Search Inside Active Path -->
      <div class="sidebar-search-box">
        <i class="fa-solid fa-magnifying-glass search-icon"></i>
        <input
          type="text"
          v-model="localQuery"
          placeholder="Filter bab atau materi..."
          aria-label="Filter bab atau materi"
        />
        <button
          v-if="localQuery"
          type="button"
          class="clear-search-btn"
          @click="localQuery = ''"
          aria-label="Hapus filter"
        >
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- Laravel Docs Style Chapter & Lesson Tree -->
      <nav class="sidebar-nav" aria-label="Navigasi Bab dan Materi">
        <div v-if="filteredChapters.length === 0" class="empty-filter-state">
          <i class="fa-solid fa-filter-circle-xmark"></i>
          <p>Tidak ada bab yang cocok dengan "{{ localQuery }}"</p>
          <button type="button" class="reset-local-btn" @click="localQuery = ''">Reset Filter</button>
        </div>

        <ul v-else class="chapters-list">
          <li
            v-for="(chapter, chIdx) in filteredChapters"
            :key="chapter.id"
            class="chapter-group"
            :class="{ 'is-expanded': isChapterExpanded(chapter.id) }"
          >
            <button
              type="button"
              class="chapter-header-btn"
              :class="{ 'has-active': String(chapter.id) === String(activeChapterId) }"
              @click="toggleChapter(chapter.id)"
            >
              <span class="chapter-index">BAB {{ chIdx + 1 }}</span>
              <span class="chapter-title-text">{{ chapter.title }}</span>
              <i
                class="fa-solid fa-chevron-right chapter-chevron"
                :class="{ rotated: isChapterExpanded(chapter.id) }"
              ></i>
            </button>

            <ul v-show="isChapterExpanded(chapter.id)" class="lessons-list">
              <li
                v-for="lesson in chapter.lessons"
                :key="lesson.id"
                class="lesson-item"
              >
                <button
                  type="button"
                  class="lesson-btn"
                  :class="{
                    'is-active': String(lesson.id) === String(activeLessonId),
                    'is-locked': isLessonLocked(lesson)
                  }"
                  @click="$emit('select-lesson', activePath.id, chapter.id, lesson.id, lesson)"
                >
                  <span class="lesson-title-text">{{ lesson.title }}</span>
                  <i
                    v-if="isLessonLocked(lesson)"
                    class="fa-solid fa-lock lock-icon"
                    title="Materi PRO"
                  ></i>
                </button>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </div>
  </aside>

  <!-- Mobile Backdrop -->
  <div v-if="isOpen" class="sidebar-backdrop" @click="$emit('close')"></div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  activePath: {
    type: Object,
    default: null
  },
  allPaths: {
    type: Array,
    default: () => []
  },
  isOpen: {
    type: Boolean,
    default: false
  },
  activeChapterId: {
    type: [String, Number],
    default: null
  },
  activeLessonId: {
    type: [String, Number],
    default: null
  },
  isProUser: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'select-lesson', 'switch-path', 'back-to-catalog'])

const localQuery = ref('')
const showSwitcher = ref(false)
const expandedChapters = ref(new Set())

// Expand all chapters initially for small paths (<= 5 chapters), or expand active chapter
watch(
  () => [props.activePath?.id, props.activeChapterId],
  ([pathId, chId]) => {
    showSwitcher.value = false
    localQuery.value = ''
    if (!props.activePath) return

    const next = new Set()
    const chapters = props.activePath.chapters || []
    if (chapters.length <= 6) {
      chapters.forEach((c) => next.add(String(c.id)))
    } else {
      if (chId) next.add(String(chId))
      else if (chapters[0]) next.add(String(chapters[0].id))
    }
    expandedChapters.value = next
  },
  { immediate: true }
)

const filteredChapters = computed(() => {
  const chapters = props.activePath?.chapters || []
  const q = localQuery.value.trim().toLowerCase()
  if (!q) return chapters

  return chapters
    .map((ch) => {
      const chMatches = ch.title.toLowerCase().includes(q)
      const matchingLessons = chMatches
        ? ch.lessons
        : (ch.lessons || []).filter((l) => l.title.toLowerCase().includes(q))

      if (matchingLessons.length === 0) return null
      return {
        ...ch,
        lessons: matchingLessons
      }
    })
    .filter(Boolean)
})

const isChapterExpanded = (chapterId) => {
  if (localQuery.value.trim()) return true
  return expandedChapters.value.has(String(chapterId))
}

const toggleChapter = (chapterId) => {
  const key = String(chapterId)
  const next = new Set(expandedChapters.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedChapters.value = next
}

const isLessonLocked = (lesson) => {
  if (!lesson?.is_premium) return false
  if (props.isProUser) return false
  if (lesson.can_access) return false
  return true
}

const handleSwitchPath = (path) => {
  showSwitcher.value = false
  emit('switch-path', path)
}
</script>

<style scoped src="../../assets/css/components/materials/MaterialSidebar.css"></style>
