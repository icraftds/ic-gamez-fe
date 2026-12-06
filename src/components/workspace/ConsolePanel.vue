<template>
  <div class="console-section" :style="{ height: consoleHeight + 'px', minHeight: consoleHeight + 'px' }">
    <div class="console-header" @mousedown="startResize" @dblclick="resetConsoleHeight">
      <div class="output-tabs">
        <span class="output-tab-btn active">
          <i class="fa-solid fa-terminal"></i> Console Output
        </span>
      </div>

      <div class="drag-indicator" title="Tarik ke atas/bawah untuk mengatur tinggi (Klik 2x untuk reset)">
        <i class="fa-solid fa-grip-lines"></i> <span>GESER</span>
      </div>

      <button type="button" class="clear-btn" @click.stop="clearOutput">
        <i class="fa-solid fa-trash"></i> Clear
      </button>
    </div>

    <div class="console-output" v-html="store.consoleOutputHtml"></div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useChallengeStore } from '../../stores/challengeStore'

const store = useChallengeStore()

const consoleHeight = ref(200)
let isResizing = false
let startY = 0
let startHeight = 200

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
  const maxH = typeof window !== 'undefined' ? Math.max(160, window.innerHeight - 200) : 520
  consoleHeight.value = Math.max(130, Math.min(startHeight + deltaY, maxH))
}

const stopResize = () => {
  isResizing = false
  document.removeEventListener('mousemove', doResize)
  document.removeEventListener('mouseup', stopResize)
  document.body.style.userSelect = ''
}

const resetConsoleHeight = () => {
  consoleHeight.value = 200
}

const clearOutput = () => {
  store.consoleOutputHtml = '<p style="color:#64748b; text-align:center; margin-top:28px;">Tekan <strong>Jalankan</strong> untuk melihat output…</p>'
}
</script>

<style scoped>
.console-section {
  display: flex;
  flex-direction: column;
  background: #060310;
  border-top: 1px solid rgba(147, 51, 234, 0.22);
  overflow: hidden;
  flex-shrink: 0;
}

.console-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 7px 16px;
  background: rgba(12, 8, 28, 0.95);
  border-bottom: 1px solid rgba(147, 51, 234, 0.16);
  cursor: ns-resize;
  user-select: none;
  flex-shrink: 0;
}

.output-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 7px;
  background: rgba(124, 58, 237, 0.2);
  border: 1px solid rgba(168, 85, 247, 0.35);
  color: #e9d5ff;
  font-size: 0.78rem;
  font-weight: 600;
}

.drag-indicator {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: #64748b;
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #64748b;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s ease;
}

.clear-btn:hover {
  color: #cbd5e1;
}

.console-output {
  flex: 1;
  overflow-y: auto;
  padding: 14px 18px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.84rem;
  color: #e2e8f0;
  line-height: 1.55;
}

.console-output::-webkit-scrollbar { width: 4px; }
.console-output::-webkit-scrollbar-thumb { background: rgba(147, 51, 234, 0.3); border-radius: 2px; }
</style>
