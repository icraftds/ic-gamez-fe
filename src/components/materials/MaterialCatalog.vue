<template>
  <div class="catalog-shell">
    <!-- Top Catalog Hero -->
    <section class="catalog-hero">
      <div class="catalog-hero-top">
        <div class="catalog-heading-col">
          <span class="catalog-eyebrow">
            <i class="fa-solid fa-book-open-reader"></i>
            KATALOG MATERI · IC GAME-Z
          </span>
          <h1 class="catalog-title">Jelajahi Pusat Materi</h1>
          <p class="catalog-subtitle">
            Pilih Learning Path yang ingin kamu kuasai. Setiap jalur dirancang terstruktur per bab agar nyaman dibaca, ringkas, dan fokus tanpa distraksi.
          </p>
        </div>

        <div class="catalog-search-col">
          <div class="catalog-search-box">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              :value="searchQuery"
              @input="onSearchInput"
              placeholder="Cari Learning Path, bab, atau topik..."
              aria-label="Cari Learning Path atau topik"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="search-clear-btn"
              @click="$emit('update:searchQuery', '')"
              aria-label="Hapus pencarian"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Filter Tabs (Dicoding-style clean pills) -->
      <div class="catalog-filter-row">
        <div class="catalog-tabs" role="tablist">
          <button
            type="button"
            class="catalog-tab"
            :class="{ active: selectedTier === 'all' }"
            @click="$emit('update:selectedTier', 'all')"
          >
            <span>Semua Learning Path</span>
            <span class="tab-count">{{ allPathsCount }}</span>
          </button>
          <button
            type="button"
            class="catalog-tab tab-free"
            :class="{ active: selectedTier === 'free' }"
            @click="$emit('update:selectedTier', 'free')"
          >
            <i class="fa-solid fa-gift"></i>
            <span>Materi Gratis</span>
            <span class="tab-count">{{ freePathsCount }}</span>
          </button>
          <button
            type="button"
            class="catalog-tab tab-pro"
            :class="{ active: selectedTier === 'pro' }"
            @click="$emit('update:selectedTier', 'pro')"
          >
            <i class="fa-solid fa-crown"></i>
            <span>Materi PRO</span>
            <span class="tab-count">{{ proPathsCount }}</span>
          </button>
        </div>

        <div class="catalog-stats-note" v-if="totalLessonsCount > 0">
          <i class="fa-solid fa-layer-group"></i>
          <span>{{ paths.length }} Jalur · {{ totalLessonsCount }} Modul Bacaan</span>
        </div>
      </div>
    </section>

    <!-- Loading State -->
    <div v-if="isLoading && paths.length === 0" class="catalog-loading">
      <TerminalLoader label="katalog pusat materi" />
    </div>

    <!-- Empty Search State -->
    <div v-else-if="paths.length === 0" class="catalog-empty">
      <div class="empty-orb">
        <i class="fa-solid fa-magnifying-glass"></i>
      </div>
      <h3>Materi tidak ditemukan</h3>
      <p>Tidak ada Learning Path atau topik yang cocok dengan pencarian "{{ searchQuery }}".</p>
      <button type="button" class="btn-reset-catalog" @click="$emit('reset-filter')">
        <i class="fa-solid fa-rotate-left"></i> Tampilkan Semua Materi
      </button>
    </div>

    <template v-else>
      <!-- Section 1: Featured Learning Path Cards Carousel (Dicoding-inspired with Cyber Icon Artwork) -->
      <section class="catalog-section">
        <div class="section-header-row">
          <div>
            <span class="section-kicker">KATEGORI</span>
            <h2 class="section-title">Jelajahi per Learning Path</h2>
          </div>

          <div class="carousel-controls" v-if="paths.length > 3">
            <button
              type="button"
              class="carousel-btn"
              @click="scrollCarousel(-1)"
              aria-label="Geser ke kiri"
            >
              <i class="fa-solid fa-arrow-left"></i>
            </button>
            <button
              type="button"
              class="carousel-btn"
              @click="scrollCarousel(1)"
              aria-label="Geser ke kanan"
            >
              <i class="fa-solid fa-arrow-right"></i>
            </button>
          </div>
        </div>

        <div class="lp-carousel-track" ref="carouselRef">
          <article
            v-for="path in paths"
            :key="'card-' + path.slug"
            class="lp-visual-card"
            :style="{ '--path-accent': path.themeColor }"
            @click="$emit('select-path', path)"
            tabindex="0"
            @keydown.enter="$emit('select-path', path)"
          >
            <!-- Visual Artwork Stage (Icon-based Cyber Glass Emblem, no generated images) -->
            <div class="lp-card-stage">
              <div class="stage-grid-overlay" aria-hidden="true"></div>
              <div class="stage-glow-orb" aria-hidden="true"></div>
              <div class="stage-ring stage-ring-outer" aria-hidden="true"></div>
              <div class="stage-ring stage-ring-inner" aria-hidden="true"></div>

              <!-- Top Tier Pill -->
              <div class="stage-top-badges">
                <span v-if="path.isFullyFree" class="lp-tier-badge free">
                  <i class="fa-solid fa-unlock"></i> GRATIS
                </span>
                <span v-else-if="path.hasFreePreview" class="lp-tier-badge hybrid">
                  <i class="fa-solid fa-sparkles"></i> FREE + PRO
                </span>
                <span v-else class="lp-tier-badge pro">
                  <i class="fa-solid fa-crown"></i> PRO
                </span>
              </div>

              <!-- Center Floating Icon Emblem -->
              <div class="stage-icon-emblem">
                <i :class="path.icon"></i>
              </div>

              <!-- Subtle Chapter Count Chip -->
              <div class="stage-bottom-meta">
                <span><i class="fa-solid fa-bookmark"></i> {{ path.totalChapters }} Bab</span>
                <span><i class="fa-solid fa-file-lines"></i> {{ path.totalLessons }} Materi</span>
              </div>
            </div>

            <!-- Card Body: Title & Tujuan Learning Path -->
            <div class="lp-card-body">
              <h3 class="lp-card-title">{{ path.title }}</h3>
              <p class="lp-card-goal">{{ path.goal }}</p>

              <div class="lp-card-footer">
                <span class="lp-cta-text">
                  Mulai Membaca <i class="fa-solid fa-arrow-right"></i>
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- Section 2: Semua Learning Path (2-Column Clean Directory like Dicoding) -->
      <section class="catalog-section directory-section">
        <div class="section-header-row">
          <div>
            <span class="section-kicker">DIREKTORI LENGKAP</span>
            <h2 class="section-title">Semua Learning Path</h2>
          </div>
        </div>

        <div class="lp-directory-grid">
          <button
            v-for="path in paths"
            :key="'dir-' + path.slug"
            type="button"
            class="lp-directory-item"
            :style="{ '--path-accent': path.themeColor }"
            @click="$emit('select-path', path)"
          >
            <div class="dir-left">
              <div class="dir-icon-tile">
                <i :class="path.icon"></i>
              </div>
              <div class="dir-info">
                <div class="dir-title-row">
                  <span class="dir-title">{{ path.title }}</span>
                  <span v-if="path.isFullyFree" class="dir-mini-badge free">Gratis</span>
                  <span v-else class="dir-mini-badge pro">PRO</span>
                </div>
                <p class="dir-goal">{{ path.goal }}</p>
              </div>
            </div>

            <div class="dir-right">
              <span class="dir-count">{{ path.totalChapters }} bab</span>
              <i class="fa-solid fa-arrow-right dir-arrow"></i>
            </div>
          </button>
        </div>
      </section>

      <!-- Section 3: Tautan Cepat -->
      <section class="catalog-section quick-links-section">
        <h3 class="quick-links-title">Tautan Cepat</h3>
        <div class="quick-links-row">
          <button
            type="button"
            class="quick-pill"
            @click="$emit('update:selectedTier', 'free')"
          >
            <i class="fa-solid fa-gift"></i> Materi Gratis
          </button>
          <button
            v-for="qp in quickPaths"
            :key="'qp-' + qp.slug"
            type="button"
            class="quick-pill"
            @click="$emit('select-path', qp)"
          >
            <i :class="qp.icon" :style="{ color: qp.themeColor }"></i>
            <span>{{ qp.title }}</span>
          </button>
          <router-link to="/pricing" class="quick-pill highlight">
            <i class="fa-solid fa-crown"></i> Langganan PRO & Expert
          </router-link>
          <router-link to="/learning" class="quick-pill">
            <i class="fa-solid fa-route"></i> Mode Praktik & Tantangan
          </router-link>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import TerminalLoader from '../common/TerminalLoader.vue'

const props = defineProps({
  paths: {
    type: Array,
    default: () => []
  },
  allPaths: {
    type: Array,
    default: () => []
  },
  isLoading: {
    type: Boolean,
    default: false
  },
  selectedTier: {
    type: String,
    default: 'all'
  },
  searchQuery: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['select-path', 'update:selectedTier', 'update:searchQuery', 'reset-filter'])

const carouselRef = ref(null)

const allPathsCount = computed(() => props.allPaths.length || props.paths.length)
const freePathsCount = computed(() => props.allPaths.filter((p) => p.isFullyFree || p.freeLessonsCount > 0).length)
const proPathsCount = computed(() => props.allPaths.filter((p) => !p.isFullyFree || p.proLessonsCount > 0).length)
const totalLessonsCount = computed(() => props.paths.reduce((sum, p) => sum + (p.totalLessons || 0), 0))

const quickPaths = computed(() => {
  const prioritySlugs = ['database-sql', 'dasar-pemrograman', 'fondasi-informatika', 'php-laravel', 'frontend-framework', 'rest-api']
  const found = []
  for (const slug of prioritySlugs) {
    const match = props.allPaths.find((p) => p.slug === slug)
    if (match) found.push(match)
  }
  return found.slice(0, 6)
})

let searchTimeout = null
const onSearchInput = (e) => {
  const val = e.target.value
  if (searchTimeout) clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    emit('update:searchQuery', val)
  }, 220)
}

const scrollCarousel = (dir) => {
  const el = carouselRef.value
  if (!el) return
  const amount = Math.max(300, Math.floor(el.clientWidth * 0.72))
  el.scrollBy({ left: dir * amount, behavior: 'smooth' })
}
</script>

<style scoped src="../../assets/css/components/materials/MaterialCatalog.css"></style>
