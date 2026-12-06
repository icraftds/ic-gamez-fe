<template>
  <section class="instruction-column">
    <div class="instruction-content">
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

        <!-- Segmented Tab Switcher: Instruksi Soal vs Submissions -->
        <div class="challenge-segmented-tabs">
          <button
            type="button"
            class="seg-tab-btn"
            :class="{ active: store.activeTab === 'Description' }"
            @click="store.activeTab = 'Description'"
          >
            <i class="fa-solid fa-list-check"></i>
            <span>Instruksi Soal</span>
          </button>
          <button
            type="button"
            class="seg-tab-btn"
            :class="{ active: store.activeTab === 'Submissions' }"
            @click="store.activeTab = 'Submissions'"
          >
            <i class="fa-solid fa-clock-rotate-left"></i>
            <span>Submissions</span>
            <span v-if="store.submissions.length > 0" class="seg-tab-counter">{{ store.submissions.length }}</span>
          </button>
        </div>
      </header>

      <!-- Tab 1: Instruksi Soal (gaya PracticePanel) -->
      <div v-show="store.activeTab === 'Description'" class="practice-cards">
        <div class="p-card task-card">
          <div class="card-header">
            <i class="fa-solid fa-list-check"></i>
            <h4>Instruksi Tugas</h4>
          </div>
          <div class="task-markdown" v-html="store.stageData?.prose || '<p>Memuat deskripsi tantangan...</p>'"></div>
        </div>

        <div v-if="sampleTestCase" class="terminal-preview-card">
          <div class="terminal-bar">
            <div class="terminal-dots">
              <span class="dot red"></span>
              <span class="dot yellow"></span>
              <span class="dot green"></span>
            </div>
            <div class="terminal-label">
              <i class="fa-solid fa-terminal"></i> CONTOH INPUT &amp; OUTPUT YANG DIHARAPKAN
            </div>
            <div class="terminal-badge">
              {{ store.stageData?.funcName ? `${store.stageData.funcName}()` : 'TEST CASE' }}
            </div>
          </div>
          <div class="terminal-body">
            <div class="tc-group">
              <span class="tc-label">Input:</span>
              <pre class="tc-pre"><code>{{ formattedSampleInput }}</code></pre>
            </div>
            <div class="tc-group">
              <span class="tc-label expected">Output Diharapkan:</span>
              <pre class="tc-pre expected"><code>{{ formattedSampleExpected }}</code></pre>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Submissions -->
      <div v-show="store.activeTab === 'Submissions'" class="submissions-tab-body">
        <div v-if="store.submissions.length === 0" class="empty-submissions">
          <i class="fa-solid fa-inbox"></i>
          <p>Belum ada submission. Tekan <strong>Jalankan</strong> atau <strong>Submit Jawaban</strong> untuk mulai menguji kode Anda.</p>
        </div>

        <div v-else class="submissions-list">
          <div
            v-for="(sub, idx) in store.submissions"
            :key="idx"
            class="submission-card"
            :class="sub.status === 'Accepted' ? 'is-success' : 'is-fail'"
          >
            <span class="sub-status" :class="sub.status === 'Accepted' ? 'success' : 'fail'">
              <i :class="sub.status === 'Accepted' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-xmark'"></i>
              {{ sub.status }}
            </span>
            <span class="sub-time">Percobaan ke-{{ sub.attempt }} &bull; {{ sub.date }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Action Footer (persis seperti PracticePanel) -->
    <footer class="instruction-footer">
      <div class="footer-left">
        <button type="button" class="nav-btn prev-btn" @click="$emit('back')">
          <i class="fa-solid fa-arrow-left"></i> Kembali
        </button>

        <div class="lives-pill" :class="{ low: store.tokens <= 2 }" title="Sisa Nyawa Percobaan">
          <i class="fa-solid fa-heart"></i>
          <span>Nyawa: {{ store.tokens }}/5</span>
        </div>
      </div>

      <button
        type="button"
        class="nav-btn finish-btn"
        :disabled="store.isSubmitting"
        @click="$emit('submit')"
      >
        <i :class="store.isSubmitting ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-cloud-arrow-up'"></i>
        <span>{{ store.isSubmitting ? 'Mengirim...' : 'Submit Jawaban' }}</span>
      </button>
    </footer>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useChallengeStore } from '../../stores/challengeStore'

defineEmits(['submit', 'back'])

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
.instruction-column {
  width: 38%;
  min-width: 320px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(147, 51, 234, 0.18);
  background: rgba(8, 5, 20, 0.96);
  overflow: hidden;
  min-height: 0;
}

.instruction-content {
  flex: 1;
  overflow-y: auto;
  padding: 26px 28px;
  min-height: 0;
}

.instruction-content::-webkit-scrollbar { width: 4px; }
.instruction-content::-webkit-scrollbar-thumb { background: rgba(147, 51, 234, 0.3); border-radius: 2px; }

.instruction-header { margin-bottom: 20px; }

.header-badges {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.type-badge.code {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 20px;
  background: rgba(124, 58, 237, 0.18);
  border: 1px solid rgba(168, 85, 247, 0.35);
  color: #d8b4fe;
  font-size: 0.74rem;
  font-weight: 700;
}

.lang-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.3);
  color: #7dd3fc;
  font-size: 0.74rem;
  font-weight: 600;
}

.difficulty-badge {
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.73rem;
  font-weight: 700;
}
.difficulty-badge.easy { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.35); }
.difficulty-badge.medium { background: rgba(245, 158, 11, 0.16); color: #fcd34d; border: 1px solid rgba(245, 158, 11, 0.35); }
.difficulty-badge.hard { background: rgba(239, 68, 68, 0.16); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.35); }

.lesson-title {
  margin: 0 0 14px;
  font-size: 1.35rem;
  font-weight: 800;
  color: #f8fafc;
  line-height: 1.3;
}

.challenge-segmented-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(147, 51, 234, 0.2);
}

.seg-tab-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 7px 10px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.seg-tab-btn.active {
  background: rgba(124, 58, 237, 0.28);
  color: #f3e8ff;
}

.seg-tab-counter {
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(168, 85, 247, 0.35);
  color: #f3e8ff;
  font-size: 0.7rem;
  font-weight: 700;
}

.practice-cards {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.p-card.task-card {
  background: rgba(20, 12, 42, 0.82);
  border: 1px solid rgba(147, 51, 234, 0.28);
  border-left: 3px solid #a855f7;
  border-radius: 12px;
  padding: 18px 20px;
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
  font-size: 0.94rem;
  font-weight: 700;
  color: #e9d5ff;
}

.task-markdown {
  color: #e2e8f0;
  font-size: 0.9rem;
  line-height: 1.7;
}
.task-markdown :deep(p) { margin: 0 0 10px; }
.task-markdown :deep(p:last-child) { margin-bottom: 0; }
.task-markdown :deep(h4) {
  color: #f8fafc;
  font-size: 0.92rem;
  font-weight: 700;
  margin: 14px 0 6px;
}
.task-markdown :deep(ul) { margin: 6px 0 10px; padding-left: 18px; }
.task-markdown :deep(li) { margin-bottom: 5px; color: #cbd5e1; }
.task-markdown :deep(code) {
  background: rgba(124, 58, 237, 0.22);
  color: #e9d5ff;
  padding: 1px 6px;
  border-radius: 4px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.84em;
}

/* Terminal Preview Card (exact PracticePanel style) */
.terminal-preview-card {
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: #070412;
}

.terminal-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 14px;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.terminal-dots { display: flex; gap: 5px; }
.dot { width: 9px; height: 9px; border-radius: 50%; }
.dot.red { background: #ef4444; }
.dot.yellow { background: #f59e0b; }
.dot.green { background: #10b981; }

.terminal-label {
  font-size: 0.7rem;
  font-weight: 700;
  color: #94a3b8;
  letter-spacing: 0.04em;
  display: flex;
  align-items: center;
  gap: 6px;
}

.terminal-badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.16);
  color: #34d399;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.68rem;
  font-weight: 700;
}

.terminal-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tc-label {
  display: block;
  font-size: 0.72rem;
  font-weight: 700;
  color: #94a3b8;
  text-transform: uppercase;
  margin-bottom: 4px;
}
.tc-label.expected { color: #34d399; }

.tc-pre {
  margin: 0;
  padding: 9px 11px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.12);
  color: #e2e8f0;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.78rem;
  line-height: 1.5;
  overflow-x: auto;
  max-height: 150px;
}
.tc-pre.expected { color: #6ee7b7; border-color: rgba(16, 185, 129, 0.25); }

/* Submissions */
.empty-submissions {
  text-align: center;
  padding: 32px 16px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.55);
  border: 1px dashed rgba(148, 163, 184, 0.22);
  color: #94a3b8;
  font-size: 0.88rem;
}
.empty-submissions i { font-size: 1.8rem; margin-bottom: 8px; display: block; color: #64748b; }

.submissions-list { display: flex; flex-direction: column; gap: 10px; }
.submission-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.16);
}
.submission-card.is-success { border-color: rgba(16, 185, 129, 0.35); }
.submission-card.is-fail { border-color: rgba(239, 68, 68, 0.32); }
.sub-status { display: inline-flex; align-items: center; gap: 6px; font-size: 0.84rem; font-weight: 700; }
.sub-status.success { color: #34d399; }
.sub-status.fail { color: #f87171; }
.sub-time { font-size: 0.76rem; color: #94a3b8; }

/* Bottom Action Footer (matching PracticePanel) */
.instruction-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid rgba(147, 51, 234, 0.16);
  background: rgba(10, 6, 24, 0.95);
  flex-shrink: 0;
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 16px;
  border-radius: 10px;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.prev-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #cbd5e1;
}
.prev-btn:hover { background: rgba(255, 255, 255, 0.12); color: #fff; }

.lives-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(251, 191, 36, 0.35);
  color: #fde68a;
  font-size: 0.8rem;
  font-weight: 700;
}
.lives-pill i { color: #ec4899; }
.lives-pill.low { background: rgba(239, 68, 68, 0.18); border-color: rgba(239, 68, 68, 0.45); color: #fca5a5; }

.finish-btn {
  border: none;
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: #ffffff;
  box-shadow: 0 4px 16px rgba(14, 165, 233, 0.38);
}
.finish-btn:hover:not(:disabled) { filter: brightness(1.08); transform: translateY(-1px); box-shadow: 0 6px 20px rgba(14, 165, 233, 0.5); }
.finish-btn:disabled { opacity: 0.6; cursor: not-allowed; }

@media (max-width: 960px) {
  .instruction-column {
    width: 100%;
    min-width: 0;
    border-right: none;
    border-bottom: 1px solid rgba(147, 51, 234, 0.18);
  }
}
</style>
