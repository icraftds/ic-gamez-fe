<template>
  <div class="panel-editor">
    <div class="editor-topbar">
      <div class="editor-tabs">
        <span class="editor-tab">
          <i :class="langIcon"></i> {{ editorFileName }}
        </span>
      </div>

      <div class="editor-topbar-actions">
        <span class="lang-pill">{{ langLabel }}</span>
        <button
          type="button"
          class="reset-code-btn"
          @click="store.resetCode()"
          title="Kembalikan editor ke kode template awal"
        >
          <i class="fa-solid fa-rotate-left"></i>
          <span>Reset Kode</span>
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

// Sementara dimatikan selama masa testing; ubah ke true saat siap mengaktifkan proteksi paste
const ENABLE_CHALLENGE_ANTI_PASTE = false

const store = useChallengeStore()

const isTimedChallenge = computed(() => store.mode === 'speedrun' || store.mode === 'weekly')

const editorFileName = computed(() => {
  const lang = (store.language || 'javascript').toLowerCase()
  if (lang === 'python') return 'solution.py'
  if (lang === 'sql') return 'query.sql'
  if (lang === 'php') return 'solution.php'
  return 'solution.js'
})

const langLabel = computed(() => {
  const lang = (store.language || 'javascript').toLowerCase()
  if (lang === 'python') return 'Python'
  if (lang === 'sql') return 'SQL'
  if (lang === 'php') return 'PHP'
  return 'JavaScript'
})

const langIcon = computed(() => {
  const lang = (store.language || 'javascript').toLowerCase()
  if (lang === 'python') return 'fa-brands fa-python'
  if (lang === 'sql') return 'fa-solid fa-database'
  if (lang === 'php') return 'fa-brands fa-php'
  return 'fa-brands fa-js'
})
</script>

<style scoped>
.panel-editor {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  background: #060310;
  border-radius: 12px;
  border: 1px solid rgba(147, 51, 234, 0.2);
  overflow: hidden;
}

.editor-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 14px;
  background: rgba(15, 23, 42, 0.85);
  border-bottom: 1px solid rgba(147, 51, 234, 0.18);
  flex-shrink: 0;
}

.editor-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.editor-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  border-radius: 8px;
  background: rgba(124, 58, 237, 0.16);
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

.lang-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.25);
  color: #7dd3fc;
  font-size: 0.74rem;
  font-weight: 600;
}

.reset-code-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #cbd5e1;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.reset-code-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
}

.editor-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
}
</style>
