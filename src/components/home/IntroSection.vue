<template>
  <section ref="sectionRef" class="intro-section reveal">
    <div class="intro-content">
      <span class="intro-kicker">LEARN &bull; CHALLENGE &bull; GROW</span>
      <h2>Don't Just Learn It, Test It.</h2>
      <p class="intro-lead">
        Jangan cuma berhenti di nonton tutorial. Di IC Game-Z, kamu bisa
        langsung nulis dan ngetes kode JavaScript, Python, PHP, hingga query SQL
        langsung di browser tanpa ribet install environment lokal.
      </p>
      <p class="intro-sub">
        Uji logikamu lewat Hidden Test Cases otomatis, pakai Pro Hint bertahap
        saat mentok, dan taklukkan 305+ soal latihan technical interview di 15
        alur belajar terstruktur.
      </p>
      <router-link to="/challenges" class="btn-learn-more">
        Mulai Tes Skill Kamu <i class="fa-solid fa-arrow-right"></i>
      </router-link>
    </div>

    <div class="intro-mockup">
      <div
        class="sim-card"
        :class="{
          'is-running': phase === 'RUNNING',
          'is-passed': isPassedPhase,
          'is-paused': isPaused,
        }"
        @mouseenter="isPaused = true"
        @mouseleave="handleMouseLeave"
      >
        <!-- Header Kartu -->
        <div class="sim-header">
          <div class="sim-header-left">
            <span class="sim-dots" aria-hidden="true">
              <i class="sim-dot red"></i>
              <i class="sim-dot yellow"></i>
              <i class="sim-dot green"></i>
            </span>
            <span class="sim-mission-pill">{{ currentPreset.missionLabel }}</span>
          </div>

          <div class="sim-header-right">
            <span class="sim-reward-pill">Reward: +{{ currentPreset.xp }} XP</span>
            <button
              type="button"
              class="sim-replay-btn"
              @click="restartSimulation"
              title="Ulangi simulasi dari awal"
            >
              &#8635; Ulangi
            </button>
          </div>
        </div>

        <!-- Model Test Case Switcher (JS / Python / PHP / SQL) -->
        <div class="sim-mode-bar" role="tablist" aria-label="Pilih model test case">
          <button
            v-for="(preset, idx) in SIM_PRESETS"
            :key="preset.id"
            type="button"
            role="tab"
            :aria-selected="activePresetIndex === idx"
            class="sim-mode-tab"
            :class="{ 'is-active': activePresetIndex === idx }"
            @click="selectPreset(idx)"
          >
            <span class="sim-mode-dot" :style="{ background: preset.accent }"></span>
            <span>{{ preset.shortLabel }}</span>
          </button>
        </div>

        <!-- Area Code Editor (Fixed Height -> CLS = 0) -->
        <div class="sim-editor" aria-label="Simulator eksekusi kode interaktif">
          <div class="sim-line-nums" aria-hidden="true">
            <span>1</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
          </div>
          <pre class="sim-code"><code><span class="sim-code-line" v-html="highlightedHeaderLine"></span>
<span class="sim-code-line">{{ currentPreset.bodyIndent }}<span v-html="highlightedLine1"></span><span v-if="caretOnLine === 1" class="sim-caret" aria-hidden="true"></span></span>
<span class="sim-code-line">{{ currentPreset.bodyIndent }}<span v-html="highlightedLine2"></span><span v-if="caretOnLine === 2" class="sim-caret" aria-hidden="true"></span></span>
<span class="sim-code-line" v-html="highlightedFooterLine"></span></code></pre>
        </div>

        <!-- Action Bar -->
        <div class="sim-action-bar">
          <div class="sim-status-meta">
            <span class="sim-status-dot" :class="phaseClass"></span>
            <span class="sim-status-label">{{ statusLabel }}</span>
          </div>

          <button
            type="button"
            class="sim-run-btn"
            :class="{
              'is-pressed': phase === 'RUNNING',
              'is-success': isPassedPhase,
            }"
            @click="triggerRunNow"
          >
            <span v-if="phase === 'RUNNING'" class="sim-spinner" aria-hidden="true"></span>
            <span v-else-if="isPassedPhase" aria-hidden="true">&#10003;</span>
            <span v-else aria-hidden="true">&#9654;</span>
            <span>{{ runButtonLabel }}</span>
          </button>
        </div>

        <!-- Area Console Output (WAJIB Fixed Height -> CLS = 0.0000) -->
        <div class="sim-console" :class="{ 'is-passed': isPassedPhase }">
          <div v-if="!isPassedPhase" class="sim-console-placeholder">
            <span v-if="phase === 'RUNNING'" class="sim-console-running">
              <span class="sim-spinner-sm" aria-hidden="true"></span>
              {{ currentPreset.runningText }}
            </span>
            <span v-else>
              Klik Run Code untuk menjalankan pengujian otomatis...
            </span>
          </div>

          <div v-else class="sim-console-results">
            <!-- SQL Real Table Output -->
            <div v-if="currentPreset.outputType === 'table'" class="sim-sql-table-wrap">
              <table class="sim-sql-table" aria-label="Hasil Query SQL">
                <thead>
                  <tr>
                    <th v-for="col in currentPreset.tableColumns" :key="col">{{ col }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(row, idx) in currentPreset.tableRows"
                    :key="`${currentPreset.id}-row-${idx}`"
                    class="sim-sql-row"
                    :class="{ 'is-visible': visibleTestCount > idx }"
                  >
                    <td v-for="(cell, cIdx) in row" :key="cIdx">{{ cell }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- JS / Python / PHP Real Console Output -->
            <div v-else class="sim-test-list">
              <div
                v-for="(item, idx) in currentPreset.tests"
                :key="`${currentPreset.id}-${idx}`"
                class="sim-test-row"
                :class="{ 'is-visible': visibleTestCount > idx }"
              >
                <span class="sim-test-expr">
                  <span class="sim-prompt">{{ currentPreset.promptSymbol || '>' }}</span>
                  <span class="sim-expected">{{ item.output }}</span>
                  <span class="sim-test-meta">{{ item.detail }}</span>
                </span>
                <span class="sim-pass-badge">[&#10003; PASS]</span>
              </div>
            </div>

            <div
              class="sim-reward-banner"
              :class="{ 'is-visible': showRewardBanner }"
            >
              <span class="sim-banner-status">{{ currentPreset.passStatusText }}</span>
              <span class="sim-banner-loot">
                +{{ currentPreset.xp }} XP &bull; +{{ currentPreset.coinz }} iCoinZ &bull; Streak +1 &#128293;
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'

const SIM_PRESETS = [
  {
    id: 'js',
    shortLabel: 'JavaScript',
    missionLabel: 'Misi #04 • JavaScript',
    accent: '#facc15',
    xp: 150,
    coinz: 50,
    outputType: 'tests',
    promptSymbol: '>',
    runningText: 'Mengevaluasi 3 test case JavaScript...',
    passStatusText: 'STATUS: SEMUA TEST CASE LOLOS',
    headerLine: 'function calculateStreakXp(days, baseXp) {',
    bodyIndent: '  ',
    line1: 'const multiplier = days >= 7 ? 1.5 : 1.0;',
    line2: 'return Math.round(baseXp * multiplier);',
    footerLine: '}',
    tests: [
      { output: '150', detail: '← calculateStreakXp(7, 100)' },
      { output: '100', detail: '← calculateStreakXp(3, 100)' },
      { output: '100', detail: '← Hidden Edge Case (0 days)' },
    ],
  },
  {
    id: 'python',
    shortLabel: 'Python',
    missionLabel: 'Misi #07 • Python',
    accent: '#38bdf8',
    xp: 180,
    coinz: 60,
    outputType: 'stdout',
    promptSymbol: 'py>',
    runningText: 'Menjalankan stdout Pyodide sandbox...',
    passStatusText: 'STATUS: STDOUT PYTHON COCOK',
    headerLine: 'def hitung_diskon(harga, is_pro):',
    bodyIndent: '    ',
    line1: 'potongan = 0.2 if is_pro else 0.05',
    line2: 'return int(harga * (1 - potongan))',
    footerLine: 'print(hitung_diskon(100000, True))',
    tests: [
      { output: '80000', detail: '(stdout: is_pro=True)' },
      { output: '95000', detail: '(stdout: is_pro=False)' },
      { output: '0', detail: '(hidden stdout: harga=0)' },
    ],
  },
  {
    id: 'php',
    shortLabel: 'PHP',
    missionLabel: 'Misi #11 • PHP',
    accent: '#a78bfa',
    xp: 160,
    coinz: 55,
    outputType: 'stdout',
    promptSymbol: 'php>',
    runningText: 'Memvalidasi output echo PHP runtime...',
    passStatusText: 'STATUS: OUTPUT PHP COCOK',
    headerLine: 'function cekLulus($nilai, $absen) {',
    bodyIndent: '  ',
    line1: '$valid = $nilai >= 75 && $absen >= 80;',
    line2: 'return $valid ? "LULUS" : "REMEDIAL";',
    footerLine: 'echo cekLulus(85, 90);',
    tests: [
      { output: 'LULUS', detail: '(echo: nilai 85, absen 90)' },
      { output: 'REMEDIAL', detail: '(echo: nilai 70, absen 95)' },
      { output: 'LULUS', detail: '(hidden echo: 75, 80)' },
    ],
  },
  {
    id: 'sql',
    shortLabel: 'SQL',
    missionLabel: 'Misi #15 • SQL Query',
    accent: '#34d399',
    xp: 200,
    coinz: 75,
    outputType: 'table',
    runningText: 'Menjalankan query pada SQLite sandbox...',
    passStatusText: 'STATUS: QUERY VALID (3 ROWS)',
    headerLine: 'SELECT username, total_xp, tier',
    bodyIndent: '',
    line1: 'FROM leaderboard WHERE total_xp >= 1000',
    line2: 'ORDER BY total_xp DESC LIMIT 3;',
    footerLine: '-- Expected: 3 baris terurut DESC',
    tableColumns: ['username', 'total_xp', 'tier'],
    tableRows: [
      ['raka_dev', '2450', 'EXPERT'],
      ['nadia_py', '1820', 'PRO'],
      ['bagas_js', '1340', 'PRO'],
    ],
  },
]

const CYCLE_DURATION_MS = 7500
const TICK_MS = 32
const PHASE_IDLE_END = 1200
const PHASE_TYPING_END = 3500
const PHASE_RUNNING_END = 4300
const PHASE_PASSED_END = 6200

const sectionRef = ref(null)
const activePresetIndex = ref(0)
const elapsedMs = ref(0)
const isPaused = ref(false)
const manualRunActive = ref(false)
const isInViewport = ref(true)
const isPageVisible = ref(true)
let timerId = null
let observer = null

const currentPreset = computed(() => SIM_PRESETS[activePresetIndex.value] || SIM_PRESETS[0])
const totalChars = computed(
  () => currentPreset.value.line1.length + currentPreset.value.line2.length
)

const phase = computed(() => {
  const t = elapsedMs.value
  if (t < PHASE_IDLE_END) return 'IDLE_STARTER'
  if (t < PHASE_TYPING_END) return 'TYPING'
  if (t < PHASE_RUNNING_END) return 'RUNNING'
  if (t < PHASE_PASSED_END) return 'PASSED'
  return 'HOLD_RESET'
})

const isPassedPhase = computed(
  () => phase.value === 'PASSED' || phase.value === 'HOLD_RESET'
)

const typedCharCount = computed(() => {
  const t = elapsedMs.value
  if (t < PHASE_IDLE_END) return 0
  if (t >= PHASE_TYPING_END) return totalChars.value
  const progress = (t - PHASE_IDLE_END) / (PHASE_TYPING_END - PHASE_IDLE_END)
  return Math.min(totalChars.value, Math.floor(progress * totalChars.value))
})

const typedLine1 = computed(() =>
  currentPreset.value.line1.slice(
    0,
    Math.min(currentPreset.value.line1.length, typedCharCount.value)
  )
)

const typedLine2 = computed(() => {
  const remaining = Math.max(0, typedCharCount.value - currentPreset.value.line1.length)
  return currentPreset.value.line2.slice(0, remaining)
})

const caretOnLine = computed(() => {
  if (phase.value === 'IDLE_STARTER') return 1
  if (phase.value !== 'TYPING') return 0
  return typedCharCount.value < currentPreset.value.line1.length ? 1 : 2
})

const visibleTestCount = computed(() => {
  if (!isPassedPhase.value) return 0
  const passedElapsed = elapsedMs.value - PHASE_RUNNING_END
  if (passedElapsed < 160) return 1
  if (passedElapsed < 320) return 2
  return 3
})

const showRewardBanner = computed(() => {
  if (!isPassedPhase.value) return false
  return elapsedMs.value - PHASE_RUNNING_END >= 440
})

const phaseClass = computed(() => {
  if (phase.value === 'RUNNING') return 'is-cyan'
  if (isPassedPhase.value) return 'is-emerald'
  return 'is-idle'
})

const statusLabel = computed(() => {
  if (isPaused.value && !manualRunActive.value) return 'Dijeda (Hover)'
  if (phase.value === 'IDLE_STARTER') return 'Siap dijalankan'
  if (phase.value === 'TYPING') return `Mengetik ${currentPreset.value.shortLabel}...`
  if (phase.value === 'RUNNING') return 'Menjalankan test...'
  return '3/3 Test Case Lolos'
})

const runButtonLabel = computed(() => {
  if (phase.value === 'RUNNING') return 'Menjalankan Test Case...'
  return 'Run Code'
})

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function highlightCodeLine(fragment, lang) {
  if (!fragment) return ''
  const escaped = escapeHtml(fragment)

  if (escaped.startsWith('#') || escaped.startsWith('--')) {
    return `<span class="tok-comment">${escaped}</span>`
  }

  if (lang === 'sql') {
    return escaped.replace(
      /\b(SELECT|FROM|WHERE|ORDER|BY|DESC|LIMIT)\b|(\b\d+(?:\.\d+)?\b)/g,
      (match, kw, num) => {
        if (num) return `<span class="tok-num">${num}</span>`
        return `<span class="tok-kw">${kw}</span>`
      }
    )
  }

  return escaped.replace(
    /("[^"]*")|(\$[a-zA-Z_]\w*)|\b(function|const|return|def|if|else|int|Math|round|print|echo|calculateStreakXp|hitung_diskon|cekLulus)\b|(\b\d+(?:\.\d+)?\b)/g,
    (match, str, phpVar, word, num) => {
      if (str) return `<span class="tok-str">${str}</span>`
      if (phpVar) return `<span class="tok-param">${phpVar}</span>`
      if (num) return `<span class="tok-num">${num}</span>`
      if (['function', 'const', 'return', 'def', 'if', 'else', 'echo'].includes(word)) {
        return `<span class="tok-kw">${word}</span>`
      }
      if (word === 'Math' || word === 'int') return `<span class="tok-type">${word}</span>`
      if (['round', 'print', 'calculateStreakXp', 'hitung_diskon', 'cekLulus'].includes(word)) {
        return `<span class="tok-fn">${word}</span>`
      }
      return match
    }
  )
}

const highlightedHeaderLine = computed(() =>
  highlightCodeLine(currentPreset.value.headerLine, currentPreset.value.id)
)
const highlightedLine1 = computed(() =>
  highlightCodeLine(typedLine1.value, currentPreset.value.id)
)
const highlightedLine2 = computed(() =>
  highlightCodeLine(typedLine2.value, currentPreset.value.id)
)
const highlightedFooterLine = computed(() =>
  highlightCodeLine(currentPreset.value.footerLine, currentPreset.value.id)
)

function selectPreset(index) {
  activePresetIndex.value = index
  elapsedMs.value = 0
  manualRunActive.value = true
}

function restartSimulation() {
  elapsedMs.value = 0
  manualRunActive.value = true
}

function triggerRunNow() {
  manualRunActive.value = true
  if (phase.value !== 'TYPING' && phase.value !== 'RUNNING') {
    elapsedMs.value = PHASE_IDLE_END
  }
}

function handleMouseLeave() {
  isPaused.value = false
  manualRunActive.value = false
}

function handleVisibilityChange() {
  isPageVisible.value = !document.hidden
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange)
  }

  if (typeof IntersectionObserver !== 'undefined' && sectionRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        isInViewport.value = Boolean(entries[0]?.isIntersecting)
      },
      { threshold: 0.1 }
    )
    observer.observe(sectionRef.value)
  }

  timerId = window.setInterval(() => {
    if ((isPaused.value && !manualRunActive.value) || !isInViewport.value || !isPageVisible.value) return
    const next = elapsedMs.value + TICK_MS
    if (manualRunActive.value && next >= PHASE_PASSED_END) {
      elapsedMs.value = PHASE_PASSED_END
      manualRunActive.value = false
      return
    }
    if (next >= CYCLE_DURATION_MS) {
      elapsedMs.value = 0
      activePresetIndex.value = (activePresetIndex.value + 1) % SIM_PRESETS.length
    } else {
      elapsedMs.value = next
    }
  }, TICK_MS)
})

onUnmounted(() => {
  if (timerId !== null) {
    window.clearInterval(timerId)
    timerId = null
  }
  if (observer) {
    observer.disconnect()
    observer = null
  }
  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
})
</script>

<style scoped>
.intro-kicker {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #38bdf8;
  margin-bottom: 12px;
}

.intro-content h2 {
  font-size: clamp(2.1rem, 3.6vw, 2.75rem);
  font-weight: 800;
  color: #f8fafc;
  margin-bottom: 18px;
  line-height: 1.15;
}

.intro-lead,
.intro-sub {
  font-size: 1.05rem;
  color: #94a3b8;
  line-height: 1.72;
  margin-bottom: 16px;
}

.intro-sub {
  margin-bottom: 28px;
}

/* ═══ Live Function Execution Motion Simulator ═══ */
.intro-mockup {
  width: 100%;
  min-width: 0;
}

.sim-card {
  width: 100%;
  background: #0b1120;
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 18px;
  overflow: hidden;
  text-align: left;
  box-shadow:
    0 24px 60px rgba(2, 6, 23, 0.6),
    0 0 0 1px rgba(56, 189, 248, 0.06);
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
}

.sim-card.is-running {
  border-color: rgba(56, 189, 248, 0.45);
  box-shadow:
    0 24px 60px rgba(2, 6, 23, 0.65),
    0 0 28px rgba(56, 189, 248, 0.16);
}

.sim-card.is-passed {
  border-color: rgba(16, 185, 129, 0.48);
  box-shadow:
    0 24px 60px rgba(2, 6, 23, 0.65),
    0 0 32px rgba(16, 185, 129, 0.18);
}

/* Header */
.sim-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.92);
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.sim-header-left,
.sim-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.sim-dots {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-right: 4px;
}

.sim-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}

.sim-dot.red { background: #ef4444; }
.sim-dot.yellow { background: #f59e0b; }
.sim-dot.green { background: #10b981; }

.sim-mission-pill {
  font-size: 0.74rem;
  font-weight: 700;
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.28);
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
}

.sim-reward-pill {
  font-size: 0.72rem;
  font-weight: 700;
  color: #34d399;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.28);
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.sim-replay-btn {
  background: rgba(148, 163, 184, 0.1);
  border: 1px solid rgba(148, 163, 184, 0.22);
  color: #cbd5e1;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
  white-space: nowrap;
}

.sim-replay-btn:hover {
  background: rgba(56, 189, 248, 0.16);
  border-color: rgba(56, 189, 248, 0.4);
  color: #f8fafc;
}

/* Model Test Case Switcher */
.sim-mode-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: #090f1d;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  overflow-x: auto;
  scrollbar-width: none;
}

.sim-mode-bar::-webkit-scrollbar {
  display: none;
}

.sim-mode-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(15, 23, 42, 0.7);
  color: #94a3b8;
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.sim-mode-tab:hover {
  color: #e2e8f0;
  border-color: rgba(148, 163, 184, 0.35);
}

.sim-mode-tab.is-active {
  background: rgba(56, 189, 248, 0.14);
  border-color: rgba(56, 189, 248, 0.45);
  color: #f8fafc;
}

.sim-mode-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

/* Editor (Fixed Height for CLS = 0) */
.sim-editor {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: #070b18;
  padding: 16px;
  height: 144px;
  box-sizing: border-box;
  overflow-x: auto;
  overflow-y: hidden;
  font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85rem;
  line-height: 1.72;
}

.sim-line-nums {
  display: flex;
  flex-direction: column;
  color: #475569;
  user-select: none;
  text-align: right;
  min-width: 16px;
  flex-shrink: 0;
}

.sim-code {
  margin: 0;
  color: #e2e8f0;
  white-space: pre;
  flex: 1;
  min-width: 0;
}

.sim-code-line {
  display: block;
  min-height: 1.72em;
}

.sim-caret {
  display: inline-block;
  width: 2px;
  height: 1.1em;
  background: #38bdf8;
  vertical-align: text-bottom;
  margin-left: 1px;
  animation: sim-blink 0.85s steps(1) infinite;
}

@keyframes sim-blink {
  0%, 50% { opacity: 1; }
  50.01%, 100% { opacity: 0; }
}

.sim-code :deep(.tok-kw) { color: #c084fc; font-weight: 600; }
.sim-code :deep(.tok-fn) { color: #38bdf8; }
.sim-code :deep(.tok-type) { color: #fbbf24; }
.sim-code :deep(.tok-num) { color: #fb923c; }
.sim-code :deep(.tok-param) { color: #f472b6; }
.sim-code :deep(.tok-str) { color: #34d399; }
.sim-code :deep(.tok-comment) { color: #64748b; font-style: italic; }

/* Action Bar */
.sim-action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 16px;
  background: rgba(15, 23, 42, 0.88);
  border-top: 1px solid rgba(148, 163, 184, 0.12);
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}

.sim-status-meta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.sim-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.sim-status-dot.is-idle { background: #64748b; }
.sim-status-dot.is-cyan { background: #38bdf8; box-shadow: 0 0 8px #38bdf8; }
.sim-status-dot.is-emerald { background: #10b981; box-shadow: 0 0 8px #10b981; }

.sim-status-label {
  font-size: 0.76rem;
  color: #94a3b8;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sim-run-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 9px;
  border: 1px solid rgba(56, 189, 248, 0.4);
  background: linear-gradient(135deg, #0284c7, #2563eb);
  color: #f8fafc;
  font-size: 0.78rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  transition: transform 0.15s ease, background 0.25s ease, border-color 0.25s ease;
}

.sim-run-btn.is-pressed {
  transform: scale(0.95);
  background: rgba(56, 189, 248, 0.16);
  border-color: #38bdf8;
  color: #38bdf8;
}

.sim-run-btn.is-success {
  background: linear-gradient(135deg, #059669, #10b981);
  border-color: rgba(16, 185, 129, 0.6);
  color: #ecfdf5;
}

.sim-spinner,
.sim-spinner-sm {
  width: 12px;
  height: 12px;
  border: 2px solid rgba(56, 189, 248, 0.28);
  border-top-color: #38bdf8;
  border-radius: 50%;
  display: inline-block;
  animation: sim-spin 0.7s linear infinite;
}

@keyframes sim-spin {
  to { transform: rotate(360deg); }
}

/* Console Output (STRICT FIXED HEIGHT -> CLS = 0.0000) */
.sim-console {
  height: 176px;
  box-sizing: border-box;
  padding: 14px 16px;
  background: #060a14;
  display: flex;
  flex-direction: column;
  justify-content: center;
  font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace;
  transition: background 0.3s ease;
  overflow: hidden;
}

.sim-console.is-passed {
  background: linear-gradient(180deg, rgba(16, 185, 129, 0.07) 0%, #060a14 100%);
  justify-content: space-between;
}

.sim-console-placeholder {
  font-size: 0.8rem;
  color: #64748b;
  text-align: center;
  padding: 0 8px;
}

.sim-console-running {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #38bdf8;
}

.sim-console-results {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  gap: 10px;
}

.sim-test-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sim-test-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.78rem;
  color: #cbd5e1;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.sim-test-row.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.sim-test-expr {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.sim-prompt { color: #38bdf8; margin-right: 6px; font-weight: 700; }
.sim-expected { color: #f8fafc; font-weight: 700; }
.sim-test-meta { color: #64748b; margin-left: 6px; font-size: 0.72rem; }

/* SQL Real Table Output */
.sim-sql-table-wrap {
  width: 100%;
  border: 1px solid rgba(52, 211, 153, 0.25);
  border-radius: 8px;
  overflow: hidden;
  background: rgba(15, 23, 42, 0.75);
}

.sim-sql-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.72rem;
  text-align: left;
}

.sim-sql-table th {
  padding: 5px 10px;
  background: rgba(16, 185, 129, 0.14);
  color: #34d399;
  font-weight: 700;
  border-bottom: 1px solid rgba(52, 211, 153, 0.2);
}

.sim-sql-table td {
  padding: 4px 10px;
  color: #e2e8f0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08);
}

.sim-sql-row {
  opacity: 0;
  transition: opacity 0.2s ease;
}

.sim-sql-row.is-visible {
  opacity: 1;
}

.sim-sql-row:last-child td {
  border-bottom: none;
}

.sim-pass-badge {
  color: #10b981;
  font-weight: 700;
  font-size: 0.74rem;
  flex-shrink: 0;
}

.sim-reward-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.35);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.sim-reward-banner.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.sim-banner-status {
  font-size: 0.7rem;
  font-weight: 800;
  color: #34d399;
  letter-spacing: 0.03em;
}

.sim-banner-loot {
  font-size: 0.72rem;
  font-weight: 700;
  color: #ecfdf5;
}

@media (max-width: 640px) {
  .sim-header {
    padding: 10px 12px;
  }

  .sim-mode-bar {
    padding: 7px 12px;
  }

  .sim-editor {
    padding: 13px 12px;
    font-size: 0.73rem;
    height: 138px;
    gap: 10px;
  }

  .sim-action-bar {
    padding: 9px 12px;
  }

  .sim-run-btn {
    padding: 6px 11px;
    font-size: 0.72rem;
  }

  .sim-console {
    height: 194px;
    padding: 12px;
  }

  .sim-test-row {
    font-size: 0.7rem;
  }

  .sim-pass-badge {
    font-size: 0.68rem;
  }

  .sim-banner-status,
  .sim-banner-loot {
    font-size: 0.66rem;
  }
}
</style>
