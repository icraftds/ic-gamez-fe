<template>
  <aside class="docs-toc-sidebar" aria-label="On This Page">
    <div class="toc-sticky-inner">
      <!-- On This Page: Current Lesson Headings -->
      <div class="toc-block" v-if="headings.length > 0">
        <div class="toc-header">
          <i class="fa-solid fa-bars-staggered"></i>
          <span>On this page</span>
        </div>

        <nav class="toc-nav">
          <a
            v-for="item in headings"
            :key="item.id"
            :href="'#' + item.id"
            class="toc-link"
            :class="{
              'is-active': activeHeadingId === item.id,
              'is-sub': item.level >= 3
            }"
            @click.prevent="$emit('jump-heading', item.id)"
          >
            {{ item.text }}
          </a>
        </nav>
      </div>

      <!-- Isi Bab Ini: Sibling Lessons in Current Chapter -->
      <div class="toc-block chapter-outline-block" v-if="chapterLessons.length > 0">
        <div class="toc-header">
          <i class="fa-solid fa-list-ul"></i>
          <span>Isi Bab Ini</span>
        </div>
        <div class="toc-chapter-label" v-if="chapterTitle">{{ chapterTitle }}</div>

        <nav class="toc-nav chapter-lessons-nav">
          <button
            v-for="(item, idx) in chapterLessons"
            :key="item.id"
            type="button"
            class="toc-lesson-btn"
            :class="{
              'is-active': String(item.id) === String(activeLessonId),
              'is-locked': item.is_premium && !item.can_access && !isProUser
            }"
            @click="$emit('select-lesson', item)"
          >
            <span class="toc-lesson-num">{{ idx + 1 }}</span>
            <span class="toc-lesson-text">{{ item.title }}</span>
            <i
              v-if="item.is_premium && !item.can_access && !isProUser"
              class="fa-solid fa-lock toc-lock"
            ></i>
          </button>
        </nav>
      </div>

      <!-- Practice Shortcut Card -->
      <div class="toc-practice-card" v-if="canOpenWorkspace">
        <div class="toc-practice-icon">
          <i class="fa-solid fa-terminal"></i>
        </div>
        <div class="toc-practice-copy">
          <strong>Siap Praktik?</strong>
          <p>Uji pemahamanmu langsung di editor interaktif & kuis Game-Z.</p>
        </div>
        <button type="button" class="toc-practice-btn" @click="$emit('open-workspace')">
          <span>Buka Workspace</span>
          <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup>
defineProps({
  headings: {
    type: Array,
    default: () => []
  },
  activeHeadingId: {
    type: String,
    default: ''
  },
  chapterTitle: {
    type: String,
    default: ''
  },
  chapterLessons: {
    type: Array,
    default: () => []
  },
  activeLessonId: {
    type: [String, Number],
    default: null
  },
  isProUser: {
    type: Boolean,
    default: false
  },
  canOpenWorkspace: {
    type: Boolean,
    default: false
  }
})

defineEmits(['jump-heading', 'select-lesson', 'open-workspace'])
</script>

<style scoped src="../../assets/css/components/materials/MaterialToc.css"></style>
