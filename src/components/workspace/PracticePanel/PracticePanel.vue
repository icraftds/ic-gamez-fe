<template>
  <div class="practice-panel">
    <!-- Left: Instruction -->
    <section class="instruction-column" :class="{ 'is-challenge-protected': isChallenge }" @copy="onInstructionCopy">
      <div class="instruction-content" :class="{ 'has-schema-view': activeInstructionTab === 'schema' && isSqlMode }">
        <header class="instruction-header">
          <div class="header-badges">
            <span class="type-badge code">
              <i class="fa-solid fa-laptop-code"></i> Tantangan Koding
            </span>
            <span class="lang-badge" v-if="language">
              <i :class="getLangIcon(language)"></i> {{ formatLanguage(language) }}
            </span>
            <span class="difficulty-badge" :class="lesson.difficulty" v-if="lesson.difficulty">
              {{ formatDifficulty(lesson.difficulty) }}
            </span>
          </div>
          <h2 class="lesson-title">{{ practiceSections?.title || lesson.title }}</h2>

          <!-- Tab Switcher Khusus Latihan SQL: Soal vs Atribut Database -->
          <div v-if="isSqlMode" class="sql-segmented-tabs">
            <button 
              type="button"
              class="sql-tab-btn" 
              :class="{ active: activeInstructionTab === 'task' }"
              @click="activeInstructionTab = 'task'"
            >
              <i class="fa-solid fa-list-check"></i>
              <span>Instruksi Soal</span>
            </button>
            <button 
              type="button"
              class="sql-tab-btn" 
              :class="{ active: activeInstructionTab === 'schema' }"
              @click="activeInstructionTab = 'schema'"
            >
              <i class="fa-solid fa-database"></i>
              <span>Atribut Database</span>
              <span class="sql-tab-counter">8 Tabel</span>
            </button>
          </div>
        </header>

        <!-- View 1: Atribut Database (Schema & Data Preview) -->
        <div v-if="activeInstructionTab === 'schema' && isSqlMode" class="schema-view-wrapper">
          <DatabaseSchemaViewer :customSetupSql="lesson.setup_code || null" />
        </div>

        <!-- View 2: Instruksi Soal (Default) -->
        <div v-else class="instruction-body">
          <div class="practice-cards" v-if="practiceSections">
            
            <!-- Useful Context Note if not generic filler -->
            <div class="p-card context-card" v-if="practiceSections.info && !isGenericInfo(practiceSections.info)">
              <div class="context-icon"><i class="fa-solid fa-circle-info"></i></div>
              <div class="context-text" v-html="renderInlineMarkdown(practiceSections.info)"></div>
            </div>

            <!-- Main Task Card with parsed rich Markdown -->
            <div class="p-card task-card" v-if="practiceSections.task">
              <div class="card-header">
                <i class="fa-solid fa-list-check"></i>
                <h4>Instruksi Tugas</h4>
              </div>
              <div class="task-markdown markdown-body" v-html="parsedTaskData.html"></div>
            </div>

            <!-- Guideline / Tips Card -->
            <div class="p-card guideline-card" v-if="parsedTaskData.guideline">
              <div class="guideline-badge">
                <i class="fa-solid fa-lightbulb"></i> Tips & Ketentuan
              </div>
              <p class="guideline-text" v-html="renderInlineMarkdown(parsedTaskData.guideline)"></p>
            </div>

            <!-- Example / Input Format -->
            <div class="p-card example-card" v-if="practiceSections.example">
              <div class="card-header">
                <i class="fa-solid fa-arrow-right-to-bracket"></i>
                <h4>Contoh Format / Input</h4>
              </div>
              <pre class="code-preview"><code>{{ practiceSections.example }}</code></pre>
            </div>

            <!-- Expected Output: Visual Table Preview for SQL vs DOM CHECK for HTML vs STDOUT for others -->
            <div class="terminal-preview-card" :class="{ 'is-sql-table': isSqlMode && parsedExpectedSqlTable }" v-if="practiceSections.output">
              <div class="terminal-bar">
                <div class="terminal-dots">
                  <span class="dot red"></span>
                  <span class="dot yellow"></span>
                  <span class="dot green"></span>
                </div>
                <div class="terminal-label">
                  <i :class="isSqlMode && parsedExpectedSqlTable ? 'fa-solid fa-table-list text-cyan' : (isDomCheckMode ? 'fa-solid fa-code text-cyan' : 'fa-solid fa-terminal')"></i>
                  {{ isSqlMode && parsedExpectedSqlTable ? 'HASIL TABEL YANG DIHARAPKAN' : (isDomCheckMode ? 'ELEMEN DOM YANG DIHARAPKAN' : 'OUTPUT YANG DIHARAPKAN') }}
                </div>
                <div class="terminal-badge" :class="{ 'sql-badge': (isSqlMode && parsedExpectedSqlTable) || isDomCheckMode }">
                  {{ isSqlMode && parsedExpectedSqlTable ? 'SQL RESULT' : (isDomCheckMode ? 'DOM CHECK' : 'STDOUT') }}
                </div>
              </div>
              <div class="terminal-body">
                <!-- If SQL Table: Visual Preview -->
                <div v-if="isSqlMode && parsedExpectedSqlTable" class="expected-sql-table-container">
                  <div class="expected-sql-scroll">
                    <table class="expected-sql-table">
                      <thead>
                        <tr>
                          <th class="th-num">#</th>
                          <th v-for="col in parsedExpectedSqlTable.columns" :key="col">{{ col }}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(row, idx) in parsedExpectedSqlTable.rows" :key="idx">
                          <td class="td-num">{{ idx + 1 }}</td>
                          <td v-for="col in parsedExpectedSqlTable.columns" :key="col">{{ row[col] }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <div class="expected-sql-meta">
                    <i class="fa-solid fa-circle-info"></i>
                    <span>Harapan: <strong>{{ parsedExpectedSqlTable.columns.length }} kolom</strong> (<code>{{ parsedExpectedSqlTable.columns.join(', ') }}</code>) &bull; <strong>{{ parsedExpectedSqlTable.rows.length }} baris</strong></span>
                  </div>
                </div>

                <!-- Fallback: Standard line text preview -->
                <div v-else class="terminal-line">
                  <span class="terminal-prompt">&gt;_</span>
                  <span class="terminal-text">{{ practiceSections.output }}</span>
                </div>
              </div>
            </div>

          </div>
          <div class="markdown-body" v-html="parsedInstruction" v-else></div>
        </div>
      </div>

      <footer class="instruction-footer">
        <div class="footer-left">
          <button class="nav-btn prev-btn" @click="$emit('back')">
            <i class="fa-solid fa-arrow-left"></i> Kembali
          </button>
          
          <HintButton 
            v-if="!hintText && runStatus !== 'success' && practiceSections.has_hints" 
            :isLoading="isHintLoading"
            @click="openHint" 
          />
        </div>

        <button class="nav-btn finish-btn" @click="handleFinishClick">
          <i class="fa-solid fa-check"></i>
          {{ isChallenge ? 'Selesaikan Tantangan' : (isLastLesson ? 'Selesai' : 'Lanjut Materi') }}
        </button>
      </footer>
      
      <!-- Hint Display Section -->
      <div v-if="hintText" class="hint-display">
        <h4><i class="fa-solid fa-lightbulb"></i> Hint:</h4>
        <div class="hint-content" v-html="hintText"></div>
      </div>
    </section>

    <!-- Right: Code Editor + Console -->
    <section class="editor-column">
      <div class="editor-topbar">
        <div class="editor-tabs">
          <span class="editor-tab">{{ editorTabName }}</span>
        </div>

        <div class="editor-topbar-actions">
          <button 
            type="button"
            class="reset-code-btn"
            @click="$emit('reset')"
            title="Kembalikan editor ke kode template awal"
          >
            <i class="fa-solid fa-rotate-left"></i>
            <span>Reset Kode</span>
          </button>

          <button 
            v-if="isSqlMode"
            type="button"
            class="sql-schema-toggle-btn"
            :class="{ active: activeInstructionTab === 'schema' }"
            @click="activeInstructionTab = activeInstructionTab === 'schema' ? 'task' : 'schema'"
            :title="activeInstructionTab === 'schema' ? 'Kembali ke instruksi soal' : 'Buka kamus atribut database'"
          >
            <i class="fa-solid fa-table-list"></i>
            <span>{{ activeInstructionTab === 'schema' ? 'Lihat Soal' : 'Atribut Database' }}</span>
          </button>

          <button class="run-btn" @click="$emit('run')">
            <i class="fa-solid fa-play"></i> Jalankan
          </button>
        </div>
      </div>

      <div class="editor-body">
        <Codemirror
          :model-value="code"
          :extensions="editorExtensions"
          @update:model-value="$emit('update:code', $event)"
        />
      </div>

      <div class="console-section" :class="{ 'is-resizing': isResizing }" :style="{ height: consoleHeight + 'px', minHeight: consoleHeight + 'px' }">
        <!-- Overlay transparan saat drag agar mouse tidak tertangkap/stuck di dalam iframe preview -->
        <div v-if="isResizing" class="resize-overlay"></div>

        <div class="console-header" @mousedown="startResize" @dblclick="resetConsoleHeight">
          <div class="output-tabs">
            <button
              class="output-tab-btn"
              :class="{ active: activeOutputTab === 'console' }"
              @click.stop="activeOutputTab = 'console'"
            >
              <i class="fa-solid fa-terminal"></i> Console Output
            </button>
            <button
              v-if="isHtmlMode"
              class="output-tab-btn"
              :class="{ active: activeOutputTab === 'preview' }"
              @click.stop="activeOutputTab = 'preview'"
            >
              <i class="fa-solid fa-eye"></i> Preview
            </button>
          </div>
          
          <div class="drag-indicator" title="Tarik ke atas/bawah untuk mengatur tinggi (Klik 2x untuk reset)">
            <i class="fa-solid fa-grip-lines"></i> <span>Geser</span>
          </div>
          
          <button class="clear-btn" @click.stop="$emit('clear-output')">
            <i class="fa-solid fa-trash"></i> Clear
          </button>
        </div>

        <div v-if="runStatus === 'success'" class="feedback-banner success">
          <i class="fa-solid fa-circle-check"></i> Kode berhasil dijalankan! Hasil telah divalidasi.
        </div>
        
        <div v-else-if="runStatus === 'warning'" class="feedback-banner warning">
          <div class="feedback-banner-header">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>Kode berjalan tanpa error, tapi output belum sesuai dengan yang diharapkan.</span>
          </div>
          <div v-if="sqlValidationHint" class="feedback-sql-hint">
            <i class="fa-solid fa-lightbulb"></i>
            <span>{{ sqlValidationHint }}</span>
          </div>
        </div>
        <div v-else-if="runStatus === 'error'" class="feedback-banner error">
          <i class="fa-solid fa-circle-xmark"></i> Terdapat error saat menjalankan kode. Perbaiki dan coba lagi!
        </div>

        <div v-if="activeOutputTab === 'console'" class="console-output" role="log" aria-live="polite">
          <p v-if="output.length === 0" class="console-empty">
            Tekan <strong>Jalankan</strong> untuk melihat output…
          </p>
          <div
            v-for="(entry, index) in output"
            :key="index"
            class="console-entry"
            :class="entry.type"
          >
            <template v-if="entry.type === 'table'">
              <div class="sql-table-wrapper" v-if="entry.data && entry.data.length > 0">
                <table class="sql-result-table">
                  <thead>
                    <tr>
                      <th v-for="(val, key) in entry.data[0]" :key="key">{{ key }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in entry.data" :key="idx">
                      <td v-for="(val, key) in row" :key="key">{{ val }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
            <template v-else>
              <span class="console-prefix" aria-hidden="true">
                {{ entry.type === 'error' ? '✖' : '›' }}
              </span>
              {{ entry.text }}
            </template>
          </div>
        </div>

        <div v-if="activeOutputTab === 'preview' && isHtmlMode" class="preview-output">
          <iframe
            :srcdoc="code"
            class="html-preview-iframe"
            :style="{ pointerEvents: isResizing ? 'none' : 'auto' }"
            sandbox="allow-scripts"
          ></iframe>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { marked } from 'marked'
import { Codemirror } from 'vue-codemirror'
import { javascript } from '@codemirror/lang-javascript'
import { html } from '@codemirror/lang-html'
import { sql } from '@codemirror/lang-sql'
import { python } from '@codemirror/lang-python'
import { php } from '@codemirror/lang-php'
import { oneDark } from '@codemirror/theme-one-dark'
import { EditorView } from '@codemirror/view'
import { basicSetup } from 'codemirror'
import { useUserAccount } from '../../../composables/useUserAccount'
import { useToast } from '../../../composables/useToast'
import api from '../../../services/api'
import HintButton from '../HintButton.vue'
import DatabaseSchemaViewer from '../DatabaseSchemaViewer.vue'

const { showToast } = useToast()

const props = defineProps({
  lesson: { type: Object, required: true },
  language: { type: String, default: 'javascript' },
  code: { type: String, required: true },
  output: { type: Array, default: () => [] },
  isLastLesson: { type: Boolean, default: false },
  runStatus: { type: String, default: 'idle' },
  isChallenge: { type: Boolean, default: false },
})

const emit = defineEmits(['back', 'finish', 'run', 'clear-output', 'update:code', 'reset'])

const activeOutputTab = ref('console')
const activeInstructionTab = ref('task') // 'task' | 'schema'
const isHtmlMode = computed(() => props.language === 'html' || props.language === 'css')
const isDomCheckMode = computed(() => isHtmlMode.value || props.lesson?.validation_type === 'dom_check')
const isSqlMode = computed(() => {
  const lang = (props.language || props.lesson?.language || '').toLowerCase()
  return lang === 'sql' || lang.includes('sql') || lang.includes('database')
})

const renderInlineMarkdown = (str) => {
  if (!str) return ''
  try {
    return typeof marked.parseInline === 'function' ? marked.parseInline(String(str)) : marked.parse(String(str))
  } catch {
    return String(str)
  }
}

watch(() => props.lesson?.id, () => {
  activeInstructionTab.value = 'task'
})

const consoleHeight = ref(170)
const isResizing = ref(false)
let startY = 0
let startHeight = 0

const startResize = (e) => {
  if (e.button !== 0) return
  isResizing.value = true
  startY = e.clientY
  startHeight = consoleHeight.value
  document.addEventListener('mousemove', doResize)
  document.addEventListener('mouseup', stopResize)
  document.body.style.userSelect = 'none'
}

const doResize = (e) => {
  if (!isResizing.value) return
  // Tarik ke atas (clientY lebih kecil dari startY) = perbesar console
  // Tarik ke bawah (clientY lebih besar dari startY) = perkecil console
  const deltaY = startY - e.clientY
  const newHeight = startHeight + deltaY
  const minH = 120
  const maxH = typeof window !== 'undefined' ? Math.max(minH, window.innerHeight - 150) : 750
  consoleHeight.value = Math.max(minH, Math.min(newHeight, maxH))
}

const stopResize = () => {
  isResizing.value = false
  document.removeEventListener('mousemove', doResize)
  document.removeEventListener('mouseup', stopResize)
  document.body.style.userSelect = ''
}

const resetConsoleHeight = () => {
  consoleHeight.value = 200
}

const handleFinishClick = () => {
  if (props.runStatus !== 'success') {
    showToast('Kerjakan soal terlebih dahulu!', 'warning')
    return
  }
  emit('finish')
}

const hintText = ref(null)
const isHintLoading = ref(false)
const { credits } = useUserAccount()

const openHint = async () => {
  if (!props.lesson || !props.lesson.id) return
  isHintLoading.value = true
  try {
    const res = await api.post(`/hints/lesson/${props.lesson.id}`, {
      mode: props.isChallenge ? 'challenge' : undefined
    })
    
    // Perbaikan struktur dari res.data.data.hint_text menjadi res.data.hint
    if (res.data && res.data.hint) {
      hintText.value = marked.parse(res.data.hint || 'Tidak ada hint tersedia.')
      if (res.data.remaining_credits !== undefined) {
        credits.value = res.data.remaining_credits
      }
    } else {
      hintText.value = marked.parse('Tidak ada hint tersedia.')
    }
  } catch (error) {
    if (error.response?.status === 403) {
      showToast(error.response?.data?.message || 'Energi Anda habis. Silakan top-up atau upgrade ke PRO.', 'warning')
    } else if (error.response?.status === 400) {
      showToast(error.response?.data?.message || 'Gagal membuka hint.', 'error')
    } else {
      showToast('Gagal mengambil hint.', 'error')
    }
  } finally {
    isHintLoading.value = false
  }
}

watch(() => props.output, (newOutput) => {
  // Pindah ke tab preview secara otomatis jika HTML dirender sukses
  if (isHtmlMode.value && newOutput.length > 0 && newOutput[0].text.includes('Render HTML berhasil')) {
    activeOutputTab.value = 'preview'
  } else {
    activeOutputTab.value = 'console'
  }
})

const editorTabName = computed(() => {
  if (props.language === 'html') return 'index.html'
  if (props.language === 'css') return 'style.css'
  if (props.language === 'sql') return 'query.sql'
  if (props.language === 'python') return 'script.py'
  if (props.language === 'php') return 'index.php'
  return 'solution.js'
})

const practiceSections = computed(() => {
  const text = props.lesson.practice
  
  if (!text) {
    const langLabel = formatLanguage(props.language) || 'pemrograman'
    return {
      title: 'Latihan Bebas',
      info: 'Tidak ada tugas spesifik untuk materi ini. Silakan bereksperimen menggunakan editor di samping!',
      task: `Tulis dan jalankan kode ${langLabel} apa saja untuk menguji pemahaman Anda.`,
      example: '',
      output: ''
    }
  }

  try {
    const json = JSON.parse(text)
    if (json.title || json.instruction || json.task_description) {
      return {
        title: json.title || 'Tantangan Praktik',
        info: json.instruction || '',
        task: json.task_description || '',
        example: '',
        output: (json.test_cases && json.test_cases.length > 0)
          ? String(json.test_cases[0].expected_output || '').replace(/\\n/g, '\n')
          : '',
        has_hints: Boolean(json.has_hints || (json.hints && json.hints.length > 0))
      }
    }
  } catch (e) {
    // Lanjutkan ke format lama jika bukan JSON
  }

  const lines = text.split('\n')
  let commentLines = []
  
  for (let line of lines) {
    let t = line.trim()
    // Match //, <!--, /*, or #
    if (t.startsWith('//') || t.startsWith('<' + '!--') || t.startsWith('/*') || t.startsWith('#')) {
      let cleaned = t.replace(/^(?:\/\/|<\!--|\/\*|#)\s*/, '')
                     .replace(/(?:--\>|\*\/)\s*$/, '')
      commentLines.push(cleaned.trim())
    } else if (t !== '') {
      break
    }
  }

  let result = {
    title: 'Tantangan Praktik',
    info: '',
    task: '',
    example: '',
    output: ''
  }

  let currentSection = 'info'

  for (let line of commentLines) {
    if (line.includes('🎯 TANTANGAN:')) {
      result.title = line.replace('🎯 TANTANGAN:', '').trim()
      continue
    }

    let lowerLine = line.toLowerCase()
    
    if (lowerLine.startsWith('tugas:')) {
      currentSection = 'task'
      result.task += line.substring(6).trim() + ' '
      continue
    } else if (lowerLine.startsWith('contoh:') || lowerLine.startsWith('contoh format:')) {
      currentSection = 'example'
      result.example += line.replace(/contoh(?: format)?:/i, '').trim() + '\n'
      continue
    } else if (lowerLine.startsWith('harapan:') || lowerLine.startsWith('output:')) {
      currentSection = 'output'
      result.output += line.replace(/(?:harapan|output):/i, '').trim() + ' '
      continue
    }

    if (line.trim() !== '') {
      if (currentSection === 'example') {
         result[currentSection] += line + '\n'
      } else {
         result[currentSection] += line + ' '
      }
    }
  }

  return result
})

const parsedExpectedSqlTable = computed(() => {
  if (!isSqlMode.value) return null
  const rawOutput = practiceSections.value?.output || ''
  if (!rawOutput) return null
  
  try {
    const parsed = JSON.parse(rawOutput.trim())
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      const columns = Object.keys(parsed[0])
      return {
        columns,
        rows: parsed
      }
    }
  } catch (e) {
    // bukan format JSON array of objects
  }
  return null
})

const sqlValidationHint = computed(() => {
  if (!isSqlMode.value || props.runStatus !== 'warning') return null
  
  const tableEntry = props.output.find(e => e.type === 'table')
  if (!tableEntry || !tableEntry.data || tableEntry.data.length === 0) return null
  
  const actualCols = Object.keys(tableEntry.data[0] || {})
  
  if (parsedExpectedSqlTable.value) {
    const expCols = parsedExpectedSqlTable.value.columns
    const actualColStr = actualCols.join(', ')
    const expColStr = expCols.join(', ')
    
    if (actualCols.length > expCols.length) {
      return `Hasil query Anda memiliki ${actualCols.length} kolom (${actualColStr}), sedangkan yang diharapkan hanya ${expCols.length} kolom (${expColStr}). Coba ganti 'SELECT *' menjadi 'SELECT ${expColStr}'.`
    }
    
    if (actualCols.length < expCols.length) {
      return `Hasil query Anda memiliki ${actualCols.length} kolom (${actualColStr}), sedangkan yang diharapkan ${expCols.length} kolom (${expColStr}).`
    }

    const missingCols = expCols.filter(ec => !actualCols.some(ac => ac.toLowerCase() === ec.toLowerCase()))
    if (missingCols.length > 0) {
      return `Kolom '${missingCols.join(', ')}' belum terpilih. Kolom yang diharapkan: [${expColStr}].`
    }

    const expRowCount = parsedExpectedSqlTable.value.rows.length
    const actRowCount = tableEntry.data.length
    if (actRowCount !== expRowCount) {
      return `Jumlah baris yang dihasilkan (${actRowCount}) berbeda dengan yang diharapkan (${expRowCount} baris). Periksa filter WHERE atau klausa LIMIT Anda.`
    }
  }

  return null
})

const parsedInstruction = computed(() => {
  const text = props.lesson.explanation || ''
  return marked.parse(text)
})

const isGenericInfo = (info) => {
  if (!info) return true
  const lower = info.toLowerCase().trim()
  return (
    lower.includes('rancang langkahnya') || 
    lower.includes('jalankan program anda') ||
    lower.includes('jalankan program python anda') ||
    (lower.includes('terapkan konsep') && lower.includes('untuk menyelesaikan kasus'))
  )
}

const formatLanguage = (lang) => {
  if (!lang) return ''
  const map = {
    python: 'Python',
    javascript: 'JavaScript',
    js: 'JavaScript',
    html: 'HTML',
    css: 'CSS',
    sql: 'SQL',
    php: 'PHP'
  }
  return map[lang.toLowerCase()] || lang.toUpperCase()
}

const getLangIcon = (lang) => {
  if (!lang) return 'fa-solid fa-code'
  const map = {
    python: 'fa-brands fa-python',
    javascript: 'fa-brands fa-js',
    js: 'fa-brands fa-js',
    html: 'fa-brands fa-html5',
    css: 'fa-brands fa-css3-alt',
    sql: 'fa-solid fa-database',
    php: 'fa-brands fa-php'
  }
  return map[lang.toLowerCase()] || 'fa-solid fa-code'
}

const formatDifficulty = (diff) => {
  if (!diff) return ''
  const map = {
    easy: 'Mudah',
    medium: 'Menengah',
    hard: 'Sulit'
  }
  return map[diff.toLowerCase()] || diff
}

const parsedTaskData = computed(() => {
  const rawTask = practiceSections.value?.task || ''
  
  if (!rawTask) {
    return {
      html: '',
      guideline: ''
    }
  }

  let text = rawTask.trim()
  let guideline = ''

  // 1. Ekstrak petunjuk / aturan jika ada
  const rulePatterns = [
    /(?:Tulis langkah pengolahan[^\n\r]*|Gunakan operasi sesuai topik[^:\n\r]*|Pertahankan struktur dan teks[^\n\r]*)/i
  ]
  for (const pattern of rulePatterns) {
    const match = text.match(pattern)
    if (match) {
      guideline = match[0].trim().replace(/^[;,\s]+|[;,\s]+$/g, '')
      text = text.replace(match[0], '').trim()
    }
  }

  // 2. Bersihkan kalimat duplikat output seperti:
  // "lalu tampilkan hasil tepat seperti berikut (perhatikan kapitalisasi, spasi, dan baris baru):\n```text\nTrue\n```"
  text = text.replace(/(?:,\s*)?(?:lalu|dan)?\s*tampilkan (?:hasil|keluaran) tepat seperti berikut[^\n:`]*:?\s*```(?:text)?\s*[\s\S]*?```/gi, '.')
  
  // 3. Bersihkan sisa template ": \n```text ... ```"
  text = text.replace(/:\s*```(?:text)?\s*[\s\S]*?```/gi, '.')

  // 4. Perbaiki tanda baca yang dobel
  text = text.replace(/\s*\.\s*\./g, '.')
             .replace(/,\s*\./g, '.')
             .trim()

  // 5. Render markdown
  let html = ''
  try {
    html = marked.parse(text)
  } catch (e) {
    html = `<p>${text}</p>`
  }

  return {
    html,
    guideline
  }
})

const customTheme = EditorView.theme({
  "&": {
    backgroundColor: "#060310 !important"
  },
  ".cm-gutters": {
    backgroundColor: "#060310 !important",
    color: "#475569",
    borderRight: "1px solid rgba(147, 51, 234, 0.15)"
  },
  ".cm-activeLineGutter": {
    backgroundColor: "rgba(147, 51, 234, 0.1) !important",
    color: "#c084fc"
  },
  ".cm-activeLine": {
    backgroundColor: "rgba(147, 51, 234, 0.05) !important"
  },
  "&.cm-focused .cm-cursor": {
    borderLeftColor: "#c084fc !important"
  },
  "&.cm-focused .cm-selectionBackground, ::selection": {
    backgroundColor: "rgba(124, 58, 237, 0.3) !important"
  }
}, { dark: true })

const onInstructionCopy = (event) => {
  if (!props.isChallenge) return
  event.preventDefault()
  showToast('Salin teks soal dinonaktifkan pada Mode Tantangan.', 'warning')
}

const challengeAntiPasteExtension = EditorView.domEventHandlers({
  paste(event) {
    event.preventDefault()
    showToast('Paste tidak diizinkan pada Mode Tantangan. Ketik kode Anda secara langsung!', 'warning')
    return true
  },
  drop(event) {
    event.preventDefault()
    showToast('Drag & drop kode tidak diizinkan pada Mode Tantangan.', 'warning')
    return true
  }
})

const editorExtensions = computed(() => {
  let langExtension = javascript()
  if (props.language === 'html') langExtension = html()
  else if (props.language === 'css') langExtension = html()
  else if (props.language === 'sql') langExtension = sql()
  else if (props.language === 'python') langExtension = python()
  else if (props.language === 'php') langExtension = php()

  const extensions = [
    basicSetup,
    langExtension,
    oneDark,
    customTheme,
    EditorView.lineWrapping
  ]

  if (props.isChallenge) {
    extensions.push(challengeAntiPasteExtension)
  }

  return extensions
})
</script>

<style scoped src="../../../assets/css/components/workspace/PracticePanel/PracticePanel.css"></style>
