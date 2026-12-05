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
          <i class="fa-solid fa-arrow-left"></i>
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
          placeholder="Cari nama bab..."
          aria-label="Cari nama bab"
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

      <!-- Chapters-Only Navigation List -->
      <nav class="sidebar-nav" aria-label="Daftar Bab">
        <div class="nav-section-label">Daftar Bab</div>

        <div v-if="filteredChapters.length === 0" class="empty-filter-state">
          <i class="fa-solid fa-filter-circle-xmark"></i>
          <p>Tidak ada bab yang cocok dengan "{{ localQuery }}"</p>
          <button type="button" class="reset-local-btn" @click="localQuery = ''">Reset Filter</button>
        </div>

        <ul v-else class="chapters-list">
          <li
            v-for="chapter in filteredChapters"
            :key="chapter.id"
            class="chapter-item"
          >
            <button
              type="button"
              class="chapter-nav-btn"
              :class="{
                'is-active': String(chapter.id) === String(activeChapterId),
                'is-locked': isChapterLocked(chapter)
              }"
              @click="selectChapter(chapter)"
            >
              <div class="chapter-btn-top">
                <span class="chapter-index">BAB {{ chapter.displayIndex }}</span>
                <span class="chapter-meta-right">
                  <i
                    v-if="isChapterLocked(chapter)"
                    class="fa-solid fa-lock lock-icon"
                    title="Bab PRO"
                  ></i>
                  <span class="chapter-lesson-count">{{ chapter.lessonCount }} materi</span>
                </span>
              </div>
              <span class="chapter-title-text">{{ chapter.title }}</span>
            </button>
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

watch(
  () => props.activePath?.id,
  () => {
    showSwitcher.value = false
    localQuery.value = ''
  }
)

const indexedChapters = computed(() => {
  return (props.activePath?.chapters || []).map((ch, idx) => ({
    ...ch,
    displayIndex: idx + 1
  }))
})

const filteredChapters = computed(() => {
  const q = localQuery.value.trim().toLowerCase()
  if (!q) return indexedChapters.value

  return indexedChapters.value.filter((ch) => {
    if (ch.title.toLowerCase().includes(q)) return true
    return (ch.lessons || []).some((l) => l.title.toLowerCase().includes(q))
  })
})

const isChapterLocked = (chapter) => {
  if (props.isProUser) return false
  const lessons = chapter?.lessons || []
  if (lessons.length === 0) return false
  return lessons.every((l) => Boolean(l.is_premium) && !l.can_access)
}

const selectChapter = (chapter) => {
  if (!props.activePath || !chapter) return
  const firstLesson = chapter.lessons?.[0]
  if (firstLesson) {
    emit('select-lesson', props.activePath.id, chapter.id, firstLesson.id, firstLesson)
  }
}

const handleSwitchPath = (path) => {
  showSwitcher.value = false
  emit('switch-path', path)
}
</script>

<style scoped src="../../assets/css/components/materials/MaterialSidebar.css"></style>
