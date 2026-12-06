<template>
  <aside class="ws-problem-panel">
    <!-- Tab Switcher: Deskripsi vs Submissions -->
    <div class="problem-tabs-bar">
      <button
        type="button"
        class="problem-tab-btn"
        :class="{ active: store.activeTab === 'Description' }"
        @click="store.activeTab = 'Description'"
      >
        <i class="fa-solid fa-list-check"></i>
        <span>Instruksi Soal</span>
      </button>
      <button
        type="button"
        class="problem-tab-btn"
        :class="{ active: store.activeTab === 'Submissions' }"
        @click="store.activeTab = 'Submissions'"
      >
        <i class="fa-solid fa-clock-rotate-left"></i>
        <span>Submissions</span>
        <span v-if="store.submissions.length > 0" class="tab-count">{{ store.submissions.length }}</span>
      </button>
    </div>

    <!-- Tab 1: Deskripsi Soal (disamakan dengan PracticePanel Alur Belajar) -->
    <div v-show="store.activeTab === 'Description'" class="problem-scroll-body">
      <header class="instruction-header">
        <div class="header-badges">
          <span class="type-badge code">
            <i class="fa-solid fa-laptop-code"></i>
            {{ store.mode === 'weekly' ? 'Weekly Boss' : (store.mode === 'speedrun' ? 'Daily Speedrun' : 'Tantangan Koding') }}
          </span>
          <span class="lang-badge">
            <i :class="langIcon"></i> {{ langLabel }}
          </span>
          <span class="difficulty-badge" :class="normalizedDiffClass" v-if="store.stageData?.diff">
            {{ formattedDiff }}
          </span>
        </div>
        <h2 class="lesson-title">{{ store.stageData?.title || 'Memuat Soal...' }}</h2>
      </header>

      <!-- Card Deskripsi & Aturan -->
      <div class="p-card task-card">
        <div class="card-header">
          <i class="fa-solid fa-file-lines"></i>
          <h4>Deskripsi &amp; Aturan Soal</h4>
        </div>
        <div class="task-markdown" v-html="store.stageData?.prose || '<p>Memuat deskripsi tantangan...</p>'"></div>
      </div>

      <!-- Card Preview Contoh Input & Output (Test Case #1) -->
      <div v-if="sampleTestCase" class="terminal-preview-card">
        <div class="terminal-bar">
          <div class="terminal-dots">
            <span class="dot red"></span>
            <span class="dot yellow"></span>
            <span class="dot green"></span>
          </div>
          <div class="terminal-label">
            <i class="fa-solid fa-terminal"></i> CONTOH INPUT &amp; OUTPUT (TEST CASE #1)
          </div>
          <div class="terminal-badge">
            {{ store.stageData?.funcName ? `${store.stageData.funcName}()` : 'TEST' }}
          </div>
        </div>
        <div class="terminal-body">
          <div class="tc-block">
            <span class="tc-label">Input:</span>
            <pre class="tc-pre"><code>{{ formattedSampleInput }}</code></pre>
          </div>
          <div class="tc-block">
            <span class="tc-label expected">Expected Output:</span>
            <pre class="tc-pre expected"><code>{{ formattedSampleExpected }}</code></pre>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 2: Riwayat Submissions -->
    <div v-show="store.activeTab === 'Submissions'" class="problem-scroll-body">
      <header class="instruction-header">
        <h2 class="lesson-title">Riwayat Submissions</h2>
        <p class="sub-intro">Catatan percobaan Run Code &amp; Submit Anda pada tantangan ini.</p>
      </header>

      <div v-if="store.submissions.length === 0" class="empty-submissions">
        <i class="fa-solid fa-inbox"></i>
        <p>Belum ada submission. Klik <strong>Run Code</strong> atau <strong>Submit</strong> untuk mulai menguji solusi Anda.</p>
      </div>

      <div v-else class="submissions-list">
        <div
          v-for="(sub, idx) in store.submissions"
          :key="idx"
          class="submission-card"
          :class="sub.status === 'Accepted' ? 'is-success' : 'is-fail'"
        >
          <div class="sub-left">
            <span class="sub-status-pill" :class="sub.status === 'Accepted' ? 'success' : 'fail'">
              <i :class="sub.status === 'Accepted' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'"></i>
              {{ sub.status }}
            </span>
            <span class="sub-time">Percobaan ke-{{ sub.attempt }} &bull; {{ sub.date }}</span>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useChallengeStore } from '../../stores/challengeStore'

const store = useChallengeStore()

const langLabel = computed(() => {
  const l = (store.language || 'javascript').toLowerCase()
  if (l === 'python') return 'Python'
  if (l === 'sql') return 'SQL'
  if (l === 'php') return 'PHP'
  return 'JavaScript'
})

const langIcon = computed(() => {
  const l = (store.language || 'javascript').toLowerCase()
  if (l === 'python') return 'fa-brands fa-python'
  if (l === 'sql') return 'fa-solid fa-database'
  if (l === 'php') return 'fa-brands fa-php'
  return 'fa-brands fa-js'
})

const normalizedDiffClass = computed(() => {
  const d = String(store.stageData?.diff || '').toLowerCase()
  if (d === 'easy' || d === 'mudah') return 'easy'
  if (d === 'hard' || d === 'sulit' || d === 'boss') return 'hard'
  return 'medium'
})

const formattedDiff = computed(() => {
  const d = String(store.stageData?.diff || '').toLowerCase()
  if (d === 'easy' || d === 'mudah') return 'Mudah'
  if (d === 'medium' || d === 'sedang') return 'Menengah'
  if (d === 'hard' || d === 'sulit') return 'Sulit'
  if (d === 'boss') return 'Boss'
  return store.stageData?.diff || ''
})

const sampleTestCase = computed(() => {
  const tcs = store.stageData?.testCases
  return Array.isArray(tcs) && tcs.length > 0 ? tcs[0] : null
})

const formattedSampleInput = computed(() => {
  if (!sampleTestCase.value) return ''
  try {
    return JSON.stringify(sampleTestCase.value.input, null, 2)
  } catch {
    return String(sampleTestCase.value.input ?? '')
  }
})

const formattedSampleExpected = computed(() => {
  if (!sampleTestCase.value) return ''
  try {
    return JSON.stringify(sampleTestCase.value.expected, null, 2)
  } catch {
    return String(sampleTestCase.value.expected ?? '')
  }
})
</script>

<style scoped>
.ws-problem-panel {
  width: 42%;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  background: rgba(9, 7, 22, 0.92);
  border: 1px solid rgba(147, 51, 234, 0.22);
  border-radius: 14px;
  overflow: hidden;
  min-height: 0;
}

.problem-tabs-bar {
  display: flex;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(15, 23, 42, 0.85);
  border-bottom: 1px solid rgba(147, 51, 234, 0.18);
  flex-shrink: 0;
}

.problem-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 9px;
  border: 1px solid transparent;
  background: transparent;
  color: #94a3b8;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.problem-tab-btn:hover {
  color: #e2e8f0;
  background: rgba(255, 255, 255, 0.05);
}

.problem-tab-btn.active {
  background: rgba(124, 58, 237, 0.18);
  border-color: rgba(168, 85, 247, 0.4);
  color: #f3e8ff;
}

.tab-count {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(168, 85, 247, 0.28);
  color: #e9d5ff;
  font-size: 0.72rem;
  font-weight: 700;
}

.problem-scroll-body {
  flex: 1;
  overflow-y: auto;
  padding: 22px 24px;
  min-height: 0;
}

.problem-scroll-body::-webkit-scrollbar {
  width: 5px;
}

.problem-scroll-body::-webkit-scrollbar-thumb {
  background: rgba(147, 51, 234, 0.35);
  border-radius: 4px;
}

.instruction-header {
  margin-bottom: 18px;
}

.header-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.type-badge.code {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(124, 58, 237, 0.18);
  border: 1px solid rgba(168, 85, 247, 0.35);
  color: #d8b4fe;
  font-size: 0.75rem;
  font-weight: 700;
}

.lang-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #7dd3fc;
  font-size: 0.75rem;
  font-weight: 600;
}

.difficulty-badge {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
}

.difficulty-badge.easy {
  background: rgba(16, 185, 129, 0.16);
  color: #6ee7b7;
  border: 1px solid rgba(16, 185, 129, 0.35);
}

.difficulty-badge.medium {
  background: rgba(245, 158, 11, 0.16);
  color: #fcd34d;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.difficulty-badge.hard {
  background: rgba(239, 68, 68, 0.16);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.35);
}

.lesson-title {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.35;
}

.sub-intro {
  margin: 6px 0 0;
  font-size: 0.86rem;
  color: #94a3b8;
}

/* Task Card */
.p-card.task-card {
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 14px;
  padding: 18px 20px;
  margin-bottom: 18px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  color: #c084fc;
}

.card-header h4 {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: #f1f5f9;
}

.task-markdown {
  color: #e2e8f0;
  font-size: 0.92rem;
  line-height: 1.7;
}

.task-markdown :deep(p) {
  margin: 0 0 12px;
}

.task-markdown :deep(p:last-child) {
  margin-bottom: 0;
}

.task-markdown :deep(h4),
.task-markdown :deep(h3) {
  color: #f8fafc;
  font-size: 0.96rem;
  font-weight: 700;
  margin: 16px 0 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.task-markdown :deep(ul),
.task-markdown :deep(ol) {
  margin: 8px 0 12px;
  padding-left: 20px;
}

.task-markdown :deep(li) {
  margin-bottom: 6px;
  color: #cbd5e1;
}

.task-markdown :deep(code) {
  background: rgba(124, 58, 237, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.28);
  color: #e9d5ff;
  padding: 1px 6px;
  border-radius: 5px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.84em;
}

.task-markdown :deep(strong) {
  color: #ffffff;
}

/* Terminal Preview Card */
.terminal-preview-card {
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid rgba(56, 189, 248, 0.25);
  background: #060310;
}

.terminal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.terminal-dots {
  display: flex;
  gap: 5px;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}
.dot.red { background: #ef4444; }
.dot.yellow { background: #f59e0b; }
.dot.green { background: #10b981; }

.terminal-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: #94a3b8;
  letter-spacing: 0.04em;
  display: flex;
  align-items: center;
  gap: 6px;
}

.terminal-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(56, 189, 248, 0.16);
  color: #7dd3fc;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.72rem;
  font-weight: 700;
}

.terminal-body {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tc-label {
  display: block;
  font-size: 0.76rem;
  font-weight: 700;
  color: #94a3b8;
  text-transform: uppercase;
  margin-bottom: 6px;
  letter-spacing: 0.04em;
}

.tc-label.expected {
  color: #34d399;
}

.tc-pre {
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.14);
  color: #e2e8f0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.8rem;
  line-height: 1.5;
  overflow-x: auto;
  max-height: 180px;
}

.tc-pre.expected {
  border-color: rgba(16, 185, 129, 0.28);
  color: #a7f3d0;
}

/* Submissions Tab */
.empty-submissions {
  text-align: center;
  padding: 36px 20px;
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px dashed rgba(148, 163, 184, 0.25);
  color: #94a3b8;
}

.empty-submissions i {
  font-size: 2rem;
  margin-bottom: 10px;
  color: #64748b;
}

.submissions-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.submission-card {
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
}

.submission-card.is-success {
  border-color: rgba(16, 185, 129, 0.35);
}

.submission-card.is-fail {
  border-color: rgba(239, 68, 68, 0.32);
}

.sub-left {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.sub-status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 700;
}

.sub-status-pill.success {
  color: #34d399;
}

.sub-status-pill.fail {
  color: #f87171;
}

.sub-time {
  font-size: 0.78rem;
  color: #94a3b8;
}

@media (max-width: 960px) {
  .ws-problem-panel {
    width: 100%;
    min-width: 0;
  }
}
</style>
