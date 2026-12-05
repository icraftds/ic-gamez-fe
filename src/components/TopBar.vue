<template>
    <div class="top-bar">
        <router-link :to="backRoute" class="nav-btn">
            <i class="fa-solid fa-arrow-left"></i> Kembali
        </router-link>
        <div class="problem-info">
            <span>{{ title }}</span>
            <span class="badge">IC GameZ</span>
            <span class="badge lives-badge" :class="{ 'is-low': store.tokens <= 1 }" v-if="isTimedChallengeMode" title="Sisa Nyawa / Percobaan">
                <i class="fa-solid fa-bolt"></i> {{ store.tokens }}/5 Nyawa
            </span>
            <span class="badge time-badge" v-if="isTimedChallengeMode" title="Waktu Mengerjakan">
                <i class="fa-solid fa-stopwatch"></i> {{ formattedTime }}
            </span>
        </div>
    </div>
</template>

<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useChallengeStore } from '../stores/challengeStore'

const store = useChallengeStore()
const isTimedChallengeMode = computed(() => store.mode === 'speedrun' || store.mode === 'weekly')
const backRoute = computed(() => {
    if (store.mode === 'weekly') return '/challenges?tab=mingguan'
    if (store.mode === 'speedrun') return '/challenges?tab=harian'
    return '/challenges'
})

const title = computed(() => {
    const raw = store.stageData?.title
    if (!raw) return 'Loading...'
    return raw.includes('. ') ? raw.split('. ').slice(1).join('. ') : raw
})

const elapsedSeconds = ref(0)
let timerInterval = null

const updateTimer = () => {
    if (isTimedChallengeMode.value && store.startTime) {
        elapsedSeconds.value = Math.max(0, Math.floor((Date.now() - store.startTime) / 1000))
    } else {
        elapsedSeconds.value = 0
    }
}

watch(() => [store.mode, store.startTime], () => {
    updateTimer()
}, { immediate: true })

const formattedTime = computed(() => {
    const m = Math.floor(elapsedSeconds.value / 60).toString().padStart(2, '0')
    const s = (elapsedSeconds.value % 60).toString().padStart(2, '0')
    return `${m}:${s}`
})

onMounted(() => {
    updateTimer()
    timerInterval = setInterval(updateTimer, 1000)
})

onUnmounted(() => {
    if (timerInterval) clearInterval(timerInterval)
})
</script>

<style scoped>
.lives-badge {
    background: linear-gradient(135deg, #7c3aed, #6d28d9);
    color: #fff;
    margin-left: 8px;
    font-family: 'JetBrains Mono', monospace;
    font-weight: 700;
}
.lives-badge.is-low {
    background: linear-gradient(135deg, #ef4444, #dc2626);
    animation: pulseDanger 1.4s ease-in-out infinite;
}
.time-badge {
    background: linear-gradient(135deg, #f59e0b, #d97706);
    color: white;
    margin-left: 8px;
    font-family: 'JetBrains Mono', monospace;
    font-weight: 600;
}
@keyframes pulseDanger {
    0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.55); }
    50% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
}
</style>
