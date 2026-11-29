import { ref, computed } from 'vue'
import api from '../services/api'
import { getPathThemeColor } from '../utils/pathTheme'

const materials = ref([])
const groupedMaterials = ref({ free: [], pro: [] })
const meta = ref({
  tier: 'all',
  user_plan: 'free',
  is_pro_user: false,
  counts: { all: 0, free: 0, pro: 0 }
})
const isLoading = ref(false)
const selectedTier = ref('all') // 'all', 'free', 'pro'
const searchQuery = ref('')

// Curated learning objectives fallback if backend description is brief
const PATH_GOALS = {
  'dasar-pemrograman': 'Membangun fondasi logika coding dari nol: variabel, percabangan, perulangan, hingga fungsi siap pakai.',
  'database-sql': 'Menguasai perancangan basis data relasional, query SELECT, agregasi, JOIN multi-tabel, hingga normalisasi industri.',
  'fondasi-informatika': 'Memahami cara kerja komputer, sistem bilangan biner, memori, jaringan, dan arsitektur perangkat lunak modern.',
  'logika-dan-berpikir-komputasional': 'Melatih pola pikir algoritmik, dekomposisi masalah, pengenalan pola, dan pemecahan masalah terstruktur.',
  'dasar-python': 'Menguasai sintaks Python modern untuk otomasi, pengolahan data, dan fondasi pengembangan AI.',
  'matematika-informatika': 'Memahami logika proposisional, himpunan, kombinatorika, dan graf yang menopang ilmu komputer.',
  'html-css-dasar': 'Membangun struktur halaman web semantik dengan HTML5 dan styling modern menggunakan CSS3.',
  'layout-dan-responsive-design': 'Menguasai Flexbox, CSS Grid, dan teknik desain responsif agar tampilan rapi di semua ukuran layar.',
  'javascript-pemula': 'Memahami DOM, event, asynchronous programming, dan logika interaktif menggunakan JavaScript ES6+.',
  'frontend-web': 'Merancang antarmuka web modern yang cepat, aksesibel, dan terstruktur sesuai standar industri.',
  'backend-development': 'Membangun server, autentikasi, manajemen database, dan arsitektur layanan backend yang skalabel.',
  'frontend-framework': 'Mengembangkan aplikasi SPA berbasis komponen reaktif, state management, dan routing dengan React.',
  'php-laravel': 'Membangun aplikasi web full-stack yang rapi dan aman menggunakan ekosistem PHP modern & Laravel.',
  'rest-api': 'Merancang, mendokumentasikan, dan menguji RESTful API yang konsisten, aman, dan berkinerja tinggi.',
  'data-science-python': 'Mengolah, menganalisis, dan memvisualisasikan dataset nyata menggunakan pustaka data science Python.',
  'struktur-data-algoritma': 'Menguasai array, linked list, stack, queue, tree, sorting, dan analisis kompleksitas Big-O.',
  'object-oriented-programming': 'Menerapkan enkapsulasi, pewarisan, polimorfisme, dan prinsip SOLID dalam desain perangkat lunak.',
  'software-engineering-fundamentals': 'Memahami SDLC, version control Git, clean code, testing, dan kolaborasi tim rekayasa perangkat lunak.',
  'ai-machine-learning-dasar': 'Memahami konsep dasar kecerdasan buatan, supervised/unsupervised learning, serta evaluasi model ML.'
}

export function useMaterials() {
  const fetchMaterials = async (tier = selectedTier.value, search = searchQuery.value) => {
    isLoading.value = true
    try {
      const response = await api.get('/materials', {
        params: {
          tier: tier || 'all',
          search: search || ''
        }
      })
      if (response.data && response.data.status === 'success') {
        materials.value = response.data.data || []
        if (response.data.grouped) {
          groupedMaterials.value = response.data.grouped
        }
        if (response.data.meta) {
          meta.value = response.data.meta
        }
      }
    } catch (error) {
      console.error('Failed to fetch materials from /materials, attempting fallback...', error)
      try {
        const { useLearningPaths } = await import('./useLearningPaths')
        const { paths, fetchAllPathsDetails } = useLearningPaths()
        await fetchAllPathsDetails()
        materials.value = paths.value || []
      } catch (fallbackErr) {
        console.error('Fallback also failed', fallbackErr)
      }
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Merge paths that might be split across `free` and `pro` buckets by backend
   * so each Learning Path appears once with all its chapters intact in sort_order.
   */
  const unifiedPaths = computed(() => {
    const map = new Map()

    for (const rawPath of materials.value || []) {
      const key = String(rawPath.slug || rawPath.id)
      if (!map.has(key)) {
        map.set(key, {
          id: String(rawPath.id),
          slug: rawPath.slug,
          title: rawPath.title,
          description: rawPath.description || '',
          goal: rawPath.description?.trim() || PATH_GOALS[rawPath.slug] || 'Pelajari konsep fundamental hingga penerapan praktis secara terstruktur.',
          icon: rawPath.icon || 'fa-solid fa-book',
          sort_order: Number(rawPath.sort_order ?? 999),
          chaptersMap: new Map()
        })
      }

      const target = map.get(key)
      for (const ch of rawPath.chapters || []) {
        const chKey = String(ch.slug || ch.id)
        if (!target.chaptersMap.has(chKey)) {
          target.chaptersMap.set(chKey, {
            id: String(ch.id),
            slug: ch.slug,
            title: ch.title,
            sort_order: Number(ch.sort_order ?? 999),
            lessonsMap: new Map()
          })
        }
        const targetChapter = target.chaptersMap.get(chKey)
        for (const lesson of ch.lessons || []) {
          const lKey = String(lesson.id || lesson.slug)
          if (!targetChapter.lessonsMap.has(lKey)) {
            targetChapter.lessonsMap.set(lKey, {
              ...lesson,
              id: String(lesson.id),
              chapter_id: String(ch.id),
              path_id: String(target.id),
              path_slug: target.slug,
              chapter_slug: ch.slug
            })
          }
        }
      }
    }

    const list = Array.from(map.values())
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((entry, idx) => {
        const chapters = Array.from(entry.chaptersMap.values())
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((ch) => {
            const lessons = Array.from(ch.lessonsMap.values()).sort(
              (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
            )
            const freeCount = lessons.filter((l) => !l.is_premium).length
            const proCount = lessons.filter((l) => Boolean(l.is_premium)).length
            return {
              id: ch.id,
              slug: ch.slug,
              title: ch.title,
              sort_order: ch.sort_order,
              lessons,
              lessonCount: lessons.length,
              freeCount,
              proCount,
              isPremium: lessons.length > 0 && freeCount === 0
            }
          })

        const totalLessons = chapters.reduce((sum, c) => sum + c.lessonCount, 0)
        const freeLessonsCount = chapters.reduce((sum, c) => sum + c.freeCount, 0)
        const proLessonsCount = chapters.reduce((sum, c) => sum + c.proCount, 0)
        const isFullyFree = totalLessons > 0 && proLessonsCount === 0
        const hasFreePreview = freeLessonsCount > 0 && proLessonsCount > 0

        return {
          id: entry.id,
          slug: entry.slug,
          title: entry.title,
          description: entry.description,
          goal: entry.goal,
          icon: entry.icon,
          sort_order: entry.sort_order,
          themeColor: getPathThemeColor({ slug: entry.slug, title: entry.title, icon: entry.icon }, idx),
          chapters,
          totalChapters: chapters.length,
          totalLessons,
          freeLessonsCount,
          proLessonsCount,
          isFullyFree,
          hasFreePreview,
          is_premium: !isFullyFree,
          tier: isFullyFree ? 'free' : 'pro'
        }
      })

    return list
  })

  const getPathById = (pathIdOrSlug) => {
    const target = String(pathIdOrSlug ?? '')
    return unifiedPaths.value.find((p) => String(p.id) === target || p.slug === target) || null
  }

  const getChapterById = (pathIdOrSlug, chapterIdOrSlug) => {
    const path = getPathById(pathIdOrSlug)
    if (!path || !path.chapters) return null
    const target = String(chapterIdOrSlug ?? '')
    return path.chapters.find((c) => String(c.id) === target || c.slug === target) || null
  }

  const getLessonById = (pathIdOrSlug, chapterIdOrSlug, lessonIdOrSlug) => {
    const chapter = getChapterById(pathIdOrSlug, chapterIdOrSlug)
    if (!chapter || !chapter.lessons) return null
    const target = String(lessonIdOrSlug ?? '')
    return chapter.lessons.find((l) => String(l.id) === target || l.slug === target) || null
  }

  return {
    materials,
    unifiedPaths,
    groupedMaterials,
    meta,
    isLoading,
    selectedTier,
    searchQuery,
    fetchMaterials,
    getLessonById,
    getPathById,
    getChapterById
  }
}
