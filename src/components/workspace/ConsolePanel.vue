<template>
  <div class="ws-console-panel" :style="{ height: consoleHeight + 'px', minHeight: consoleHeight + 'px' }">
    <div class="console-header" @mousedown="startResize" @dblclick="resetConsoleHeight">
      <div class="console-title">
        <i class="fa-solid fa-terminal"></i>
        <span>Console &amp; Testcase Output</span>
      </div>

      <div class="drag-indicator" title="Tarik ke atas/bawah untuk mengatur tinggi (Klik 2x untuk reset)">
        <i class="fa-solid fa-grip-lines"></i> <span>Geser</span>
      </div>

      <div class="console-actions">
        <div class="token-badge" title="Sisa Nyawa Percobaan" :class="{ low: store.tokens <= 2 }">
          <i class="fa-solid fa-heart"></i>
          <span>{{ store.tokens }}/5</span>
        </div>
        <button type="button" class="btn-run-code" @click.stop="handleRunCode" :disabled="store.isRunning">
          <i :class="store.isRunning ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-play'"></i>
          <span>{{ store.isRunning ? 'Menjalankan...' : 'Run Code' }}</span>
        </button>
        <button type="button" class="btn-submit-code" @click.stop="handleSubmit" :disabled="store.isSubmitting">
          <i :class="store.isSubmitting ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-cloud-arrow-up'"></i>
          <span>{{ store.isSubmitting ? 'Mengirim...' : 'Submit' }}</span>
        </button>
      </div>
    </div>

    <div class="console-output" v-html="store.consoleOutputHtml"></div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useChallengeStore } from '../../stores/challengeStore'

const router = useRouter()
const store = useChallengeStore()

const consoleHeight = ref(240)
let isResizing = false
let startY = 0
let startHeight = 240

const startResize = (e) => {
  if (e.button !== 0) return
  isResizing = true
  startY = e.clientY
  startHeight = consoleHeight.value
  document.addEventListener('mousemove', doResize)
  document.addEventListener('mouseup', stopResize)
  document.body.style.userSelect = 'none'
}

const doResize = (e) => {
  if (!isResizing) return
  const deltaY = startY - e.clientY
  const maxH = typeof window !== 'undefined' ? Math.max(180, window.innerHeight - 220) : 500
  consoleHeight.value = Math.max(150, Math.min(startHeight + deltaY, maxH))
}

const stopResize = () => {
  isResizing = false
  document.removeEventListener('mousemove', doResize)
  document.removeEventListener('mouseup', stopResize)
  document.body.style.userSelect = ''
}

const resetConsoleHeight = () => {
  consoleHeight.value = 240
}

const handleRunCode = () => {
  store.runCode(router)
}

const handleSubmit = () => {
  store.submitCode(router)
}
</script>

<style scoped>
.ws-console-panel {
  display: flex;
  flex-direction: column;
  background: #060310;
  border: 1px solid rgba(147, 51, 234, 0.22);
  border-radius: 12px;
  overflow: hidden;
  flex-shrink: 0;
}

.console-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  background: rgba(15, 23, 42, 0.9);
  border-bottom: 1px solid rgba(147, 51, 234, 0.18);
  cursor: ns-resize;
  user-select: none;
  flex-shrink: 0;
}

.console-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #e2e8f0;
}

.console-title i {
  color: #38bdf8;
}

.drag-indicator {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.72rem;
  color: #64748b;
}

.console-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.token-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  background: rgba(236, 72, 153, 0.14);
  border: 1px solid rgba(236, 72, 153, 0.32);
  color: #f9a8d4;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.78rem;
  font-weight: 700;
}

.token-badge.low {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.45);
  color: #fca5a5;
}

.btn-run-code,
.btn-submit-code {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-run-code {
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.38);
  color: #7dd3fc;
}

.btn-run-code:hover:not(:disabled) {
  background: rgba(56, 189, 248, 0.24);
  color: #ffffff;
}

.btn-submit-code {
  border: none;
  background: linear-gradient(135deg, #7c3aed, #0ea5e9);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(124, 58, 237, 0.35);
}

.btn-submit-code:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.btn-run-code:disabled,
.btn-submit-code:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.console-output {
  flex: 1;
  overflow-y: auto;
  padding: 14px 16px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.84rem;
  color: #e2e8f0;
  line-height: 1.55;
}

.console-output::-webkit-scrollbar {
  width: 5px;
}

.console-output::-webkit-scrollbar-thumb {
  background: rgba(147, 51, 234, 0.35);
  border-radius: 4px;
}
</style>
