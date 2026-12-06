<template>
  <div class="reusable-code-editor">
    <Codemirror
      :model-value="modelValue"
      :extensions="editorExtensions"
      @update:model-value="$emit('update:modelValue', $event)"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { sql } from '@codemirror/lang-sql'
import { python } from '@codemirror/lang-python'
import { php } from '@codemirror/lang-php'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { useToast } from '../../composables/useToast'

const props = defineProps({
  modelValue: { type: String, default: '' },
  language: { type: String, default: 'javascript' },
  antiPaste: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])

const { showToast } = useToast()

const customTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#060310 !important',
      height: '100%',
      fontSize: '0.92rem',
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
    },
    '.cm-scroller': {
      overflow: 'auto',
      fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
      lineHeight: '1.6',
    },
    '.cm-gutters': {
      backgroundColor: '#060310 !important',
      color: '#475569',
      borderRight: '1px solid rgba(147, 51, 234, 0.15)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'rgba(147, 51, 234, 0.1) !important',
      color: '#c084fc',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(147, 51, 234, 0.06) !important',
    },
    '&.cm-focused .cm-cursor': {
      borderLeftColor: '#c084fc !important',
    },
    '&.cm-focused .cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(124, 58, 237, 0.3) !important',
    },
    '&.cm-focused': {
      outline: 'none',
    },
  },
  { dark: true }
)

const antiPasteExtension = EditorView.domEventHandlers({
  paste(event) {
    event.preventDefault()
    showToast('Paste tidak diizinkan pada Mode Tantangan. Ketik kode Anda secara langsung!', 'warning')
    return true
  },
  drop(event) {
    event.preventDefault()
    showToast('Drag & drop kode tidak diizinkan pada Mode Tantangan.', 'warning')
    return true
  },
})

const editorExtensions = computed(() => {
  const lang = (props.language || 'javascript').toLowerCase()
  let langExtension = javascript()
  if (lang === 'html' || lang === 'css') langExtension = html()
  else if (lang === 'sql') langExtension = sql()
  else if (lang === 'python' || lang === 'py') langExtension = python()
  else if (lang === 'php') langExtension = php()

  const extensions = [
    basicSetup,
    langExtension,
    oneDark,
    customTheme,
    EditorView.lineWrapping,
  ]

  if (props.antiPaste) {
    extensions.push(antiPasteExtension)
  }

  return extensions
})
</script>

<style scoped>
.reusable-code-editor {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #060310;
  overflow: hidden;
}

.reusable-code-editor :deep(.cm-editor) {
  height: 100%;
  width: 100%;
}
</style>
