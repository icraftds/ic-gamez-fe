<template>
  <div class="materials-view" :class="{ 'is-catalog-mode': !isReadingMode }">
    <SimpleBackground />

    <!-- Reading / Catalog Topbar -->
    <header class="reading-topbar">
      <div class="topbar-left">
        <button
          v-if="isReadingMode"
          type="button"
          class="back-btn"
          @click="backToCatalog"
        >
          <i class="fa-solid fa-arrow-left"></i>
          <span>Katalog Materi</span>
        </button>
        <router-link v-else to="/learning" class="back-btn">
          <i class="fa-solid fa-arrow-left"></i>
          <span>Alur Belajar</span>
        </router-link>

        <div v-if="isReadingMode && activePath" class="topbar-path-chip">
          <i :class="activePath.icon" :style="{ color: activePath.themeColor }"></i>
          <span>{{ activePath.title }}</span>
        </div>
      </div>

      <router-link to="/" class="reading-logo" aria-label="iC GameZ Home">
        <img
          :src="isLightMode ? '/images/logo-gamez-light.webp' : '/images/logo-gamez-dark.webp'"
          alt="iC GameZ"
          height="24"
        />
      </router-link>

      <div class="topbar-right">
        <!-- Theme toggle temporarily disabled
        <button
          type="button"
          class="theme-toggle-icon"
          @click="toggleTheme"
          :title="isLightMode ? 'Ubah ke Mode Gelap' : 'Ubah ke Mode Terang'"
          aria-label="Toggle tema"
        >
          <i :class="isLightMode ? 'fa-solid fa-moon' : 'fa-solid fa-sun'"></i>
        </button>
        -->

        <div v-if="isPremiumUser" class="topbar-tier-pill pro">
          <i class="fa-solid fa-crown"></i>
          <span>PRO</span>
        </div>
        <div v-else-if="isLoggedIn" class="topbar-upgrade-group">
          <router-link to="/pricing" class="topbar-upgrade-btn">
            <i class="fa-solid fa-bolt"></i> Upgrade PRO
          </router-link>
        </div>
        <div v-else class="topbar-upgrade-group">
          <router-link to="/pricing" class="topbar-upgrade-btn">
            <i class="fa-solid fa-crown"></i> Coba PRO
          </router-link>
        </div>

        <template v-if="isLoggedIn">
          <UserProfileDropdown />
        </template>
        <template v-else>
          <button type="button" class="auth-btn" @click="handleAuthClick">Masuk</button>
        </template>
      </div>
    </header>

    <!-- MODE 1: Catalog Landing View (Dicoding-inspired Learning Path Explorer) -->
    <div v-if="!isReadingMode" class="catalog-viewport">
      <MaterialCatalog
        :paths="filteredCatalogPaths"
        :allPaths="unifiedPaths"
        :isLoading="isLoading"
        :selectedTier="selectedTier"
        :searchQuery="searchQuery"
        @select-path="openPath"
        @update:selectedTier="selectedTier = $event"
        @update:searchQuery="searchQuery = $event"
        @reset-filter="handleResetCatalogFilter"
      />
    </div>

    <!-- MODE 2: 3-Column Laravel Documentation Reader Layout -->
    <div v-else class="docs-layout">
      <!-- Left Sidebar: Path Title & Chapters -->
      <MaterialSidebar
        :activePath="activePath"
        :allPaths="unifiedPaths"
        :isOpen="isSidebarOpen"
        :activeChapterId="activeChapterId"
        :activeLessonId="activeLessonId"
        :isProUser="isPremiumUser"
        @close="isSidebarOpen = false"
        @select-lesson="selectLesson"
        @switch-path="openPath"
        @back-to-catalog="backToCatalog"
      />

      <!-- Center: Main Documentation Article -->
      <MaterialContent
        ref="contentRef"
        :lesson="selectedLesson"
        :pathTitle="activePath?.title || ''"
        :pathColor="activePath?.themeColor || '#00f0ff'"
        :chapterTitle="selectedChapter?.title || ''"
        :chapterLessons="selectedChapter?.lessons || []"
        :prevLesson="neighborLessons.prev"
        :nextLesson="neighborLessons.next"
        :isMobile="isMobile"
        :isProUser="isPremiumUser"
        :isLoggedIn="isLoggedIn"
        @open-sidebar="isSidebarOpen = true"
        @back-to-catalog="backToCatalog"
        @headings-updated="tocHeadings = $event"
        @active-heading-change="activeHeadingId = $event"
        @select-neighbor="handleSelectNeighbor"
        @select-toc-lesson="handleTocSelectLesson"
      />

      <!-- Right Sidebar: On This Page & Isi Bab Ini -->
      <MaterialToc
        :headings="tocHeadings"
        :activeHeadingId="activeHeadingId"
        :chapterTitle="selectedChapter?.title || ''"
        :chapterLessons="selectedChapter?.lessons || []"
        :activeLessonId="activeLessonId"
        :isProUser="isPremiumUser"
        :canOpenWorkspace="Boolean(selectedLesson && !isSelectedLessonLocked && selectedLesson.path_slug && selectedLesson.chapter_slug)"
        @jump-heading="handleJumpHeading"
        @select-lesson="handleTocSelectLesson"
        @open-workspace="handleOpenWorkspace"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import UserProfileDropdown from '../components/common/UserProfileDropdown.vue'
import SimpleBackground from '../components/common/SimpleBackground.vue'
import MaterialCatalog from '../components/materials/MaterialCatalog.vue'
import MaterialSidebar from '../components/materials/MaterialSidebar.vue'
import MaterialContent from '../components/materials/MaterialContent.vue'
import MaterialToc from '../components/materials/MaterialToc.vue'
import { useMaterials } from '../composables/useMaterials'
import { useUserAccount } from '../composables/useUserAccount'
import { useTheme } from '../composables/useTheme'

const route = useRoute()
const router = useRouter()
const {
  unifiedPaths,
  isLoading,
  selectedTier,
  searchQuery,
  fetchMaterials,
  getPathById,
  getChapterById,
  getLessonById
} = useMaterials()
const { isLoggedIn, isPremiumUser, redirectToSso } = useUserAccount()
const { isLightMode, toggleTheme } = useTheme()

const activePathSlug = ref(null)
const activeChapterId = ref(null)
const activeLessonId = ref(null)
const activeLessonObj = ref(null)
const isSidebarOpen = ref(false)
const isMobile = ref(typeof window !== 'undefined' ? window.innerWidth <= 1024 : false)
const tocHeadings = ref([])
const activeHeadingId = ref('')
const contentRef = ref(null)

const isReadingMode = computed(() => Boolean(activePathSlug.value && activePath.value))

const activePath = computed(() => {
  if (!activePathSlug.value) return null
  return getPathById(activePathSlug.value)
})

const selectedChapter = computed(() => {
  if (!activePath.value || !activeChapterId.value) return null
  return getChapterById(activePath.value.slug, activeChapterId.value)
})

const selectedLesson = computed(() => {
  if (!activePath.value || !activeChapterId.value || !activeLessonId.value) return null
  return getLessonById(activePath.value.slug, activeChapterId.value, activeLessonId.value) || activeLessonObj.value
})

const isSelectedLessonLocked = computed(() => {
  const l = selectedLesson.value
  if (!l || !l.is_premium) return false
  if (isPremiumUser.value || l.can_access) return false
  return true
})

// Filtered paths for Catalog landing view
const filteredCatalogPaths = computed(() => {
  let list = unifiedPaths.value

  if (selectedTier.value === 'free') {
    list = list.filter((p) => p.isFullyFree || p.freeLessonsCount > 0)
  } else if (selectedTier.value === 'pro') {
    list = list.filter((p) => !p.isFullyFree || p.proLessonsCount > 0)
  }

  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    list = list.filter((p) => {
      if (p.title.toLowerCase().includes(q) || p.goal.toLowerCase().includes(q)) return true
      return (p.chapters || []).some(
        (ch) =>
          ch.title.toLowerCase().includes(q) ||
          (ch.lessons || []).some((l) => l.title.toLowerCase().includes(q))
      )
    })
  }

  return list
})

// Flat list of lessons in active path for Prev/Next pagination
const flatPathLessons = computed(() => {
  const p = activePath.value
  if (!p) return []
  const items = []
  for (const ch of p.chapters || []) {
    for (const l of ch.lessons || []) {
      items.push({
        pathId: p.id,
        pathSlug: p.slug,
        chapterId: ch.id,
        chapterTitle: ch.title,
        lessonId: l.id,
        lesson: l
      })
    }
  }
  return items
})

const neighborLessons = computed(() => {
  const flat = flatPathLessons.value
  const idx = flat.findIndex((item) => String(item.lessonId) === String(activeLessonId.value))
  if (idx === -1) return { prev: null, next: null }
  return {
    prev: idx > 0 ? flat[idx - 1] : null,
    next: idx < flat.length - 1 ? flat[idx + 1] : null
  }
})

const syncRouteQuery = (pathSlug, lessonId = null) => {
  const query = {}
  if (pathSlug) query.path = pathSlug
  if (lessonId) query.lesson = String(lessonId)
  router.replace({ query }).catch(() => {})
}

const openPath = (path) => {
  if (!path) return
  activePathSlug.value = path.slug
  const firstChapter = path.chapters?.[0]
  const firstLesson = firstChapter?.lessons?.[0]
  if (firstChapter && firstLesson) {
    activeChapterId.value = firstChapter.id
    activeLessonId.value = firstLesson.id
    activeLessonObj.value = firstLesson
    syncRouteQuery(path.slug, firstLesson.id)
  } else {
    activeChapterId.value = null
    activeLessonId.value = null
    activeLessonObj.value = null
    syncRouteQuery(path.slug)
  }
  if (isMobile.value) isSidebarOpen.value = false
}

const selectLesson = (pathId, chapterId, lessonId, lessonObj = null) => {
  const p = getPathById(pathId) || activePath.value
  if (p) activePathSlug.value = p.slug
  activeChapterId.value = chapterId
  activeLessonId.value = lessonId
  activeLessonObj.value = lessonObj
  if (p) syncRouteQuery(p.slug, lessonId)

  if (isMobile.value) {
    isSidebarOpen.value = false
  }
}

const handleSelectNeighbor = (neighbor) => {
  if (!neighbor) return
  selectLesson(neighbor.pathSlug, neighbor.chapterId, neighbor.lessonId, neighbor.lesson)
}

const handleTocSelectLesson = (lessonItem) => {
  if (!activePath.value || !selectedChapter.value || !lessonItem) return
  selectLesson(activePath.value.slug, selectedChapter.value.id, lessonItem.id, lessonItem)
}

const handleJumpHeading = (headingId) => {
  contentRef.value?.jumpToHeading(headingId)
}

const handleOpenWorkspace = () => {
  contentRef.value?.goToWorkspace()
}

const backToCatalog = () => {
  activePathSlug.value = null
  activeChapterId.value = null
  activeLessonId.value = null
  activeLessonObj.value = null
  tocHeadings.value = []
  activeHeadingId.value = ''
  isSidebarOpen.value = false
  syncRouteQuery(null)
}

const handleResetCatalogFilter = () => {
  selectedTier.value = 'all'
  searchQuery.value = ''
}

const handleAuthClick = () => {
  redirectToSso('/materials', 'masuk')
}

const onResize = () => {
  isMobile.value = window.innerWidth <= 1024
}

onMounted(async () => {
  window.addEventListener('resize', onResize)
  await fetchMaterials('all', '')

  // Restore direct link ?path=...&lesson=... if present
  const qPath = route.query.path
  const qLesson = route.query.lesson
  if (typeof qPath === 'string' && qPath) {
    const matchedPath = getPathById(qPath)
    if (matchedPath) {
      activePathSlug.value = matchedPath.slug
      if (qLesson) {
        for (const ch of matchedPath.chapters || []) {
          const found = (ch.lessons || []).find(
            (l) => String(l.id) === String(qLesson) || l.slug === String(qLesson)
          )
          if (found) {
            activeChapterId.value = ch.id
            activeLessonId.value = found.id
            activeLessonObj.value = found
            return
          }
        }
      }
      openPath(matchedPath)
    }
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
})
</script>

<style scoped src="../assets/css/views/MaterialsView.css"></style>
