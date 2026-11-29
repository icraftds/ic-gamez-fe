<template>
  <main
    class="docs-main"
    ref="scrollContainerRef"
    :style="{ '--path-accent': pathColor || '#00f0ff' }"
    @scroll.passive="handleScroll"
  >
    <!-- Mobile Utility Bar -->
    <div class="mobile-topbar" v-if="isMobile || isTabletOrSmaller">
      <button type="button" class="mobile-action-btn" @click="$emit('open-sidebar')">
        <i class="fa-solid fa-bars"></i>
        <span>Daftar Bab</span>
      </button>
      <button
        v-if="extractedHeadings.length > 0 || chapterLessons.length > 0"
        type="button"
        class="mobile-action-btn"
        @click="mobileTocOpen = !mobileTocOpen"
      >
        <i class="fa-solid fa-bars-staggered"></i>
        <span>Isi Bab & On this page</span>
      </button>
    </div>

    <!-- Collapsible Mobile On This Page & Isi Bab -->
    <div v-if="(isMobile || isTabletOrSmaller) && mobileTocOpen" class="mobile-toc-drawer">
      <template v-if="extractedHeadings.length > 0">
        <div class="mobile-toc-title">On this page</div>
        <a
          v-for="h in extractedHeadings"
          :key="'m-' + h.id"
          :href="'#' + h.id"
          class="mobile-toc-link"
          :class="{ 'is-sub': h.level >= 3 }"
          @click.prevent="jumpToHeading(h.id); mobileTocOpen = false"
        >
          {{ h.text }}
        </a>
      </template>

      <template v-if="chapterLessons.length > 0">
        <div class="mobile-toc-title" :style="extractedHeadings.length > 0 ? 'margin-top: 12px;' : ''">
          Isi Bab Ini ({{ chapterTitle }})
        </div>
        <button
          v-for="(item, idx) in chapterLessons"
          :key="'ml-' + item.id"
          type="button"
          class="mobile-toc-lesson-btn"
          :class="{ 'is-active': String(item.id) === String(lesson?.id) }"
          @click="$emit('select-toc-lesson', item); mobileTocOpen = false"
        >
          <span class="m-num">{{ idx + 1 }}.</span>
          <span>{{ item.title }}</span>
        </button>
      </template>
    </div>

    <!-- Empty State -->
    <div v-if="!lesson" class="empty-state">
      <div class="empty-icon"><i class="fa-solid fa-book-open"></i></div>
      <h3>Pilih materi di sidebar untuk mulai membaca</h3>
      <p>Temukan bab dan sub-materi yang ingin Anda pelajari di sebelah kiri.</p>
    </div>

    <!-- Lesson Documentation Article -->
    <article v-else class="lesson-content">
      <header class="lesson-header">
        <div class="header-meta-row">
          <div class="breadcrumb-trail">
            <button type="button" class="crumb-link" @click="$emit('back-to-catalog')">
              Pusat Materi
            </button>
            <i class="fa-solid fa-chevron-right crumb-sep"></i>
            <span class="crumb-path">{{ pathTitle }}</span>
            <i class="fa-solid fa-chevron-right crumb-sep"></i>
            <span class="crumb-chapter">{{ chapterTitle }}</span>
          </div>

          <div class="header-right-pills">
            <span v-if="!isLocked && readingMinutes > 0" class="read-time-pill">
              <i class="fa-regular fa-clock"></i> ~{{ readingMinutes }} mnt baca
            </span>
            <span v-if="isLessonPro" class="content-tier-pill pro">
              <i class="fa-solid fa-crown"></i> PRO
            </span>
            <span v-else class="content-tier-pill free">
              <i class="fa-solid fa-gift"></i> GRATIS
            </span>
          </div>
        </div>

        <h1 class="lesson-title">{{ lesson.title }}</h1>
      </header>

      <!-- GATED ACCESS: Locked for Pro -->
      <div v-if="isLocked" class="pro-locked-card">
        <div class="lock-glow-orb"></div>

        <div class="lock-badge-pill">
          <i class="fa-solid fa-lock"></i> KONTEN EKSKLUSIF PRO
        </div>

        <div class="lock-icon-wrapper">
          <i class="fa-solid fa-crown crown-glow"></i>
        </div>

        <h2 class="lock-title">Materi Ini Khusus Pengguna Paket PRO</h2>

        <p class="lock-desc">
          Materi <strong>"{{ lesson.title }}"</strong> merupakan bagian dari kurikulum lanjutan. Tingkatkan ke paket PRO atau beli modul satuan untuk membuka akses materi ini secara lengkap.
        </p>

        <div v-if="lesson.preview_snippet" class="teaser-preview-box">
          <div class="teaser-header">
            <i class="fa-solid fa-eye"></i> Cuplikan Singkat Materi:
          </div>
          <p class="teaser-text">{{ lesson.preview_snippet }}</p>
          <div class="teaser-fade"></div>
        </div>

        <div class="pro-features-grid">
          <div class="feature-item">
            <i class="fa-solid fa-circle-check"></i>
            <span>Akses Penuh Modul & Materi Lanjutan</span>
          </div>
          <div class="feature-item">
            <i class="fa-solid fa-circle-check"></i>
            <span>Bebas Akses Kuis Evaluasi & Tantangan Praktik</span>
          </div>
          <div class="feature-item">
            <i class="fa-solid fa-circle-check"></i>
            <span>Pembahasan AI & Solusi Koding Lengkap</span>
          </div>
          <div class="feature-item">
            <i class="fa-solid fa-circle-check"></i>
            <span>Sertifikat Resmi Penyelesaian Kurikulum</span>
          </div>
        </div>

        <div class="lock-actions">
          <button v-if="isLoggedIn" type="button" class="btn-upgrade-now" @click="$router.push('/pricing')">
            <i class="fa-solid fa-bolt"></i> Tingkatkan ke Paket PRO
          </button>
          <template v-else>
            <button type="button" class="btn-upgrade-now" @click="handleAuthClick">
              <i class="fa-solid fa-arrow-right-to-bracket"></i> Masuk / Daftar Akun PRO
            </button>
            <button type="button" class="btn-see-pricing" @click="$router.push('/pricing')">
              Lihat Pilihan Paket
            </button>
          </template>
        </div>
      </div>

      <!-- FULL CONTENT -->
      <div v-else>
        <div
          class="lesson-body markdown-body"
          ref="markdownBodyRef"
          v-html="parsedResult.html"
          @click="handleMarkdownClick"
        ></div>

        <!-- Practice CTA Banner -->
        <div class="practice-cta-strip" v-if="lesson.path_slug && lesson.chapter_slug">
          <div class="cta-strip-info">
            <div class="cta-strip-icon">
              <i class="fa-solid fa-code"></i>
            </div>
            <div>
              <strong>Lanjutkan ke Mode Praktik & Kuis</strong>
              <p>Terapkan materi "{{ lesson.title }}" langsung di editor interaktif Game-Z untuk meraih XP & iCoinZ.</p>
            </div>
          </div>
          <button type="button" class="btn-workspace-link" @click="goToWorkspace">
            <span>Mulai Praktik</span>
            <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>

        <!-- Laravel Docs Style Prev / Next Pagination -->
        <nav class="docs-pagination" v-if="prevLesson || nextLesson" aria-label="Navigasi Materi">
          <button
            v-if="prevLesson"
            type="button"
            class="page-nav-card prev"
            @click="$emit('select-neighbor', prevLesson)"
          >
            <span class="nav-dir"><i class="fa-solid fa-arrow-left"></i> Sebelumnya</span>
            <span class="nav-title">{{ prevLesson.lesson.title }}</span>
            <span class="nav-chapter">{{ prevLesson.chapterTitle }}</span>
          </button>
          <div v-else class="page-nav-spacer"></div>

          <button
            v-if="nextLesson"
            type="button"
            class="page-nav-card next"
            @click="$emit('select-neighbor', nextLesson)"
          >
            <span class="nav-dir">Selanjutnya <i class="fa-solid fa-arrow-right"></i></span>
            <span class="nav-title">{{ nextLesson.lesson.title }}</span>
            <span class="nav-chapter">{{ nextLesson.chapterTitle }}</span>
          </button>
        </nav>
      </div>
    </article>
  </main>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Marked } from 'marked'
import { redirectToSso } from '../../composables/useUserAccount'

const props = defineProps({
  lesson: {
    type: Object,
    default: null
  },
  pathTitle: {
    type: String,
    default: ''
  },
  pathColor: {
    type: String,
    default: '#00f0ff'
  },
  chapterTitle: {
    type: String,
    default: ''
  },
  chapterLessons: {
    type: Array,
    default: () => []
  },
  prevLesson: {
    type: Object,
    default: null
  },
  nextLesson: {
    type: Object,
    default: null
  },
  isMobile: {
    type: Boolean,
    default: false
  },
  isProUser: {
    type: Boolean,
    default: false
  },
  isLoggedIn: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['open-sidebar', 'back-to-catalog', 'headings-updated', 'active-heading-change', 'select-neighbor', 'select-toc-lesson'])

const router = useRouter()
const scrollContainerRef = ref(null)
const markdownBodyRef = ref(null)
const mobileTocOpen = ref(false)
const isTabletOrSmaller = computed(() => typeof window !== 'undefined' && window.innerWidth <= 1200)

const isLessonPro = computed(() => Boolean(props.lesson?.is_premium))

const isLocked = computed(() => {
  if (!props.lesson) return false
  if (!isLessonPro.value) return false
  if (props.isProUser) return false
  if (props.lesson.can_access) return false
  return true
})

const slugifyHeading = (text, usedIds) => {
  const base = String(text || '')
    .replace(/<[^>]*>/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-') || 'section'

  let candidate = base
  let counter = 2
  while (usedIds.has(candidate)) {
    candidate = `${base}-${counter}`
    counter++
  }
  usedIds.add(candidate)
  return candidate
}

const parsedResult = computed(() => {
  if (!props.lesson || !props.lesson.explanation || isLocked.value) {
    return { html: '', headings: [] }
  }

  let content = props.lesson.explanation
  content = content.replace(
    /<div class="code-block">\s*<div class="code-header">(.*?)<\/div>\s*<pre>\s*<code>([\s\S]*?)<\/code>\s*<\/pre>\s*<\/div>/gi,
    '\n\n```$1\n$2\n```\n\n'
  )

  const headings = []
  const usedIds = new Set()

  const parser = new Marked({
    renderer: {
      heading(token) {
        const level = token.depth || 2
        const rawText = (token.text || '').replace(/<[^>]*>/g, '').replace(/[*_`]/g, '').trim()
        const id = slugifyHeading(rawText, usedIds)
        if (level >= 2 && level <= 3 && rawText) {
          headings.push({ id, text: rawText, level })
        }
        const innerHtml = this.parser ? this.parser.parseInline(token.tokens) : rawText
        return `<h${level} id="${id}" class="doc-heading"><a class="heading-anchor" href="#${id}" aria-hidden="true">#</a>${innerHtml}</h${level}>\n`
      },
      code(token) {
        const lang = (token.lang || 'text').trim()
        const escapedCode = (token.text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        return `
          <div class="code-block">
            <div class="code-header">
              <span class="code-lang">${lang}</span>
              <button type="button" class="code-copy-btn" data-copy-code="1">
                <i class="fa-regular fa-copy"></i> <span>Salin</span>
              </button>
            </div>
            <pre><code>${escapedCode}</code></pre>
          </div>
        `
      }
    }
  })

  let html = parser.parse(content)

  // Also capture any raw HTML <h2>/<h3> tags that came directly from HTML-authored lessons
  if (headings.length === 0 && /<h[23][^>]*>/i.test(html)) {
    html = html.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (match, lvl, attrs, inner) => {
      const cleanText = inner.replace(/<[^>]*>/g, '').trim()
      if (!cleanText) return match
      const existingIdMatch = attrs.match(/id=["']([^"']+)["']/i)
      const id = existingIdMatch ? existingIdMatch[1] : slugifyHeading(cleanText, usedIds)
      headings.push({ id, text: cleanText, level: Number(lvl) })
      if (existingIdMatch) return match
      return `<h${lvl} id="${id}"${attrs}>${inner}</h${lvl}>`
    })
  }

  return { html, headings }
})

const extractedHeadings = computed(() => parsedResult.value.headings)

const readingMinutes = computed(() => {
  const raw = (props.lesson?.explanation || '').replace(/<[^>]*>/g, ' ')
  const words = raw.trim().split(/\s+/).filter(Boolean).length
  if (!words) return 0
  return Math.max(1, Math.ceil(words / 180))
})

watch(
  () => [props.lesson?.id, extractedHeadings.value],
  async () => {
    mobileTocOpen.value = false
    emit('headings-updated', extractedHeadings.value)
    emit('active-heading-change', extractedHeadings.value[0]?.id || '')
    await nextTick()
    if (scrollContainerRef.value) {
      scrollContainerRef.value.scrollTop = 0
    }
  },
  { immediate: true }
)

const handleScroll = () => {
  const container = scrollContainerRef.value
  const body = markdownBodyRef.value
  if (!container || !body || extractedHeadings.value.length === 0) return

  const scrollTop = container.scrollTop
  let activeId = extractedHeadings.value[0].id

  for (const h of extractedHeadings.value) {
    const el = body.querySelector(`[id="${CSS.escape(h.id)}"]`)
    if (el && el.offsetTop - 130 <= scrollTop) {
      activeId = h.id
    }
  }

  emit('active-heading-change', activeId)
}

const jumpToHeading = (headingId) => {
  const container = scrollContainerRef.value
  const body = markdownBodyRef.value
  if (!container || !body) return
  const el = body.querySelector(`[id="${CSS.escape(headingId)}"]`)
  if (!el) return
  container.scrollTo({
    top: Math.max(0, el.offsetTop - 28),
    behavior: 'smooth'
  })
  emit('active-heading-change', headingId)
}

const handleMarkdownClick = async (event) => {
  const copyBtn = event.target.closest?.('[data-copy-code]')
  if (!copyBtn) return
  const block = copyBtn.closest('.code-block')
  const codeEl = block?.querySelector('pre code')
  if (!codeEl) return

  try {
    await navigator.clipboard.writeText(codeEl.textContent || '')
    const span = copyBtn.querySelector('span')
    const icon = copyBtn.querySelector('i')
    if (span) span.textContent = 'Tersalin!'
    if (icon) icon.className = 'fa-solid fa-check'
    copyBtn.classList.add('copied')
    setTimeout(() => {
      if (span) span.textContent = 'Salin'
      if (icon) icon.className = 'fa-regular fa-copy'
      copyBtn.classList.remove('copied')
    }, 1800)
  } catch {}
}

const goToWorkspace = () => {
  if (!props.lesson) return
  const path = props.lesson.path_slug || props.lesson.path_id
  const chapter = props.lesson.chapter_slug || props.lesson.chapter_id
  const lesson = props.lesson.slug || props.lesson.id

  if (path && chapter && lesson) {
    router.push(`/learning/${path}/lesson/${chapter}/${lesson}`)
  }
}

const handleAuthClick = () => {
  redirectToSso('/materials', 'masuk')
}

defineExpose({
  jumpToHeading,
  goToWorkspace
})
</script>

<style scoped src="../../assets/css/components/materials/MaterialContent.css"></style>
