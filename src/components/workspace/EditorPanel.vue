<template>
  <div class="panel-editor">
    <div class="editor-topbar">
      <div class="editor-tabs">
        <span class="editor-tab">{{ editorFileName }}</span>
      </div>

      <div class="editor-topbar-actions">
        <button
          type="button"
          class="reset-code-btn"
          @click="store.resetCode()"
          title="Kembalikan editor ke kode template awal"
        >
          <i class="fa-solid fa-rotate-left"></i>
          <span>Reset Kode</span>
        </button>

        <button
          type="button"
          class="run-btn"
          :disabled="store.isRunning"
          @click="$emit('run')"
        >
          <i :class="store.isRunning ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-play'"></i>
          <span>{{ store.isRunning ? 'Menjalankan...' : 'Jalankan' }}</span>
        </button>

        <button
          type="button"
          class="submit-cloud-btn"
          :disabled="store.isSubmitting"
          @click="$emit('submit')"
        >
          <i :class="store.isSubmitting ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-cloud-arrow-up'"></i>
          <span>{{ store.isSubmitting ? 'Mengirim...' : 'Submit' }}</span>
        </button>
      </div>
    </div>

    <div class="editor-body">
      <CodeEditor
        v-model="store.codeContent"
        :language="store.language"
        :anti-paste="ENABLE_CHALLENGE_ANTI_PASTE && isTimedChallenge"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useChallengeStore } from '../../stores/challengeStore'
import CodeEditor from '../common/CodeEditor.vue'

defineEmits(['run', 'submit'])

// Sementara dimatikan selama masa testing; ubah ke true saat siap mengaktifkan proteksi paste
const ENABLE_CHALLENGE_ANTI_PASTE = false

const store = useChallengeStore()

const isTimedChallenge = computed(() => store.mode === 'speedrun' || store.mode === 'weekly')

const editorFileName = computed(() => {
  const lang = (store.language || 'javascript').toLowerCase()
  if (lang === 'python') return 'script.py'
  if (lang === 'sql') return 'query.sql'
  if (lang === 'php') return 'index.php'
  return 'solution.js'
})
</script>

<style scoped>
.panel-editor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  background: #060310;
  overflow: hidden;
}

.editor-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: rgba(12, 8, 28, 0.95);
  border-bottom: 1px solid rgba(147, 51, 234, 0.18);
  flex-shrink: 0;
}

.editor-tabs {
  display: flex;
  align-items: center;
}

.editor-tab {
  padding: 5px 14px;
  border-radius: 8px;
  background: rgba(124, 58, 237, 0.22);
  border: 1px solid rgba(168, 85, 247, 0.35);
  color: #e9d5ff;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.8rem;
  font-weight: 600;
}

.editor-topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.reset-code-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #fca5a5;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.reset-code-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ffffff;
}

.run-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 16px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #10b981, #059669);
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35);
  transition: all 0.2s ease;
}

.run-btn:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
}

.run-btn:disabled,
.submit-cloud-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.submit-cloud-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 16px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(14, 165, 233, 0.38);
  transition: all 0.2s ease;
}

.submit-cloud-btn:hover:not(:disabled) {
  filter: brightness(1.08);
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(14, 165, 233, 0.5);
}

.editor-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
}
</style>
