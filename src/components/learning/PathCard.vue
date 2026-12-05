<template>
  <div 
    class="path-card group" 
    :class="{ premium: path.isPremium || path.is_premium, locked: path.isLocked || path.is_locked }"
    @click="handleClick"
  >
    <div class="card-glow" :style="{ background: themeColor }"></div>
    <div class="path-card-inner">
      <div class="path-icon-container">
        <div class="path-icon" :style="{ color: themeColor, backgroundColor: themeColor + '20', border: `1px solid ${themeColor}50` }">
          <i :class="pathIcon"></i>
        </div>
        <div v-if="path.isLocked || path.is_locked" class="locked-badge-float">
          <i class="fa-solid fa-lock"></i> TAHAP MVP
        </div>
        <div v-else-if="path.isPremium || path.is_premium" class="premium-badge-float">
          <i class="fa-solid" :class="isPathUnlocked ? 'fa-lock-open' : 'fa-lock'"></i> {{ pathBadgeLabel }}
        </div>
      </div>
      
      <div class="path-content">
        <h3 class="title">
          <!-- Real <a href> so crawlers can reach each learning path -->
          <router-link v-if="!path.isLocked && !path.is_locked" :to="`/learning/${path.slug || path.id}`" class="card-title-link" @click.stop>{{ path.title }}</router-link>
          <template v-else>{{ path.title }}</template>
        </h3>
        <p class="desc">{{ path.description }}</p>
      </div>
      
      <div class="path-footer">
        <div class="path-stats">
          <div class="stat-item">
            <i class="fa-solid fa-book-open"></i> {{ path.chapters?.length || path.chapters_count || 0 }} Modul
          </div>
        </div>
        <div class="action-btn" :style="{ color: (path.isLocked || path.is_locked) ? '#64748b' : themeColor }">
          <span v-if="path.isLocked || path.is_locked">Terkunci</span>
          <span v-else>Mulai</span>
          <i v-if="!path.isLocked && !path.is_locked" class="fa-solid fa-arrow-right icon-arrow"></i>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useUserAccount } from '../../composables/useUserAccount'
import { getPathThemeColor, getPathIconClass, getPathAccessBadge } from '../../utils/pathTheme'

const props = defineProps({
  path: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['click'])

const { hasModuleAccess } = useUserAccount()

const isPathUnlocked = computed(() => hasModuleAccess(props.path))
const pathBadgeLabel = computed(() => getPathAccessBadge(props.path))

const handleClick = () => {
  if (!props.path.isLocked) {
    emit('click')
  }
}

const themeColor = computed(() => {
  return getPathThemeColor(props.path, props.index)
})

const pathIcon = computed(() => {
  return getPathIconClass(props.path)
})
</script>

<style scoped>
.card-title-link { color: inherit; text-decoration: none; }
</style>

<style scoped src="../../assets/css/components/learning/PathCard.css"></style>
