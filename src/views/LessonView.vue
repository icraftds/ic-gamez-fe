<template>
  <div class="lesson-workspace">
    <SimpleBackground />

    <WorkspaceTopbar
      :path-title="path?.title ?? ''"
      :chapter-title="currentChapter?.title ?? ''"
      :lesson-title="currentLesson?.title ?? ''"
      :previous-lesson-title="isChallengeMode ? '' : previousLessonTitle"
      :active-step="activeStep"
      :lesson="currentLesson"
      :is-challenge="isChallengeMode"
      @back="isChallengeMode ? router.push('/challenges') : router.push({ path: `/learning/${path?.slug || pathId}`, query: { chapter: currentChapter?.slug || currentChapter?.id } })"
      @prev-lesson="goToPrevLesson"
    />

    <div class="workspace-body">
      <WorkspaceSidebar
        v-if="!isChallengeMode"
        v-model:is-collapsed="sidebarCollapsed"
        :path-title="path?.title ?? ''"
        :path-icon="path?.icon ?? ''"
        :chapters="path?.chapters ?? []"
        :active-chapter-id="chapterId"
        :active-lesson-id="lessonId"
        :active-step="activeStep"
        :is-first-lesson="isFirstLesson"
        @lesson-select="onSidebarLessonSelect"
        @prev-lesson="goToPrevLesson"
      />

      <main class="workspace-main">
        <transition name="fade-slide" mode="out-in">
          <!-- Loading State (tahan render panel jika detail explanation/quizzes sedang dimuat) -->
          <div
            key="loading"
            v-if="isChallengeMode ? (!currentLesson || (isLoading && currentLesson.practice === undefined)) : (!path?.chapters || (isLoading && (!currentLesson || currentLesson.explanation === null || currentLesson.quizzes === undefined)))"
            class="loading-state"
          >
            <TerminalLoader size="lg" :label="isChallengeMode ? 'tantangan' : 'materi belajar'" />
          </div>

          <!-- Step 1: Materi -->
          <TheoryPanel
            key="theory"
            v-else-if="!isChallengeMode && activeStep === STEP.THEORY && currentLesson"
            :lesson="currentLesson"
            :is-first-lesson="isFirstLesson"
            @prev="goToPrevLesson"
            @next="onRequestNextFromTheory"
          />

          <!-- Step 2: Tes / Kuis -->
          <QuizPanel
            key="quiz"
            v-else-if="!isChallengeMode && activeStep === STEP.QUIZ && currentLesson"
            :lesson="currentLesson"
            :quiz="currentLesson.quizzes"
            :selected-answer="quiz.selectedAnswer.value"
            :selected-answers="quiz.selectedAnswers.value"
            :current-quiz-index="quiz.currentQuizIndex.value"
            :quiz-results="quiz.quizResults.value"
            :is-submitted="quiz.isSubmitted.value"
            :is-correct="quiz.isCorrect.value"
            :is-checking="quiz.isChecking.value"
            :error-message="quiz.errorMessage.value"
            @update:selected-answer="quiz.selectedAnswer.value = $event"
            @update:selected-answers="quiz.setAnswer($event.quizId, $event.optionIndex)"
            @update:current-quiz-index="quiz.goToQuiz($event)"
            @submit="onQuizSubmit"
            @retry="quiz.retry()"
            @back="activeStep = STEP.THEORY"
            @next="onRequestNextFromQuiz"
          />

          <!-- Step 3: Praktik -->
          <PracticePanel
            key="practice"
            :run-status="runner.status.value"
            v-else-if="activeStep === STEP.PRACTICE && currentLesson"
            :lesson="currentLesson"
            :language="lessonLanguage"
            :code="runner.code.value"
            :output="runner.output.value"
            :is-last-lesson="isLastLesson"
            :is-challenge="isChallengeMode"
            @update:code="runner.code.value = $event; runner.status.value = 'idle'"
            @run="onPracticeRun"
            @reset="onResetPractice"
            @clear-output="runner.clearOutput()"
            @back="isChallengeMode ? router.push('/challenges') : (activeStep = STEP.QUIZ)"
            @finish="onPracticeFinish"
          />

          <!-- Fallback: lesson tidak ditemukan -->
          <div key="notfound" v-else class="not-found">
            <i class="fa-solid fa-circle-exclamation"></i>
            <p>Materi tidak ditemukan atau sudah dihapus. Pastikan URL Anda benar.</p>
            <button class="btn-primary" @click="router.push('/learning')" style="margin-top: 15px; padding: 10px 20px; border-radius: 8px;">
              Kembali ke Modul Belajar
            </button>
          </div>
        </transition>
      </main>
    </div>

    <!-- Modal Login/Register saat user belum auth -->
    <AuthRequiredModal
      :isOpen="showAuthModal"
      :nextStepLabel="pendingStepLabel"
      @close="showAuthModal = false"
    />

    <!-- Modal Premium -->
    <PremiumModal
      v-model="showPremiumModal"
      :path="route.query.mode === 'challenge' ? null : path"
      @unlocked="fetchPathDetails(pathId)"
    />

    <!-- XP Toast Notification -->
    <XpToast
      :amount="toast.xp.value"
      :label="toast.label.value"
      :type="toast.type.value"
    />

    <!-- Dedicated iCoinZ Toast Notification -->
    <CoinzToast
      :amount="toast.coinz.value"
      label="Bonus iCoinZ!"
    />

    
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useLearningPaths } from '../composables/useLearningPaths'
import { useLessonNavigation } from '../composables/useLessonNavigation'
import { useQuiz } from '../composables/useQuiz'
import { useCodeRunner } from '../composables/useCodeRunner'
import { useUserAccount } from '../composables/useUserAccount'
import { useScoring } from '../composables/useScoring'
import { useChallengesStats } from '../composables/useChallengesStats'
import api from '../services/api'
import { checkOutputMatch } from '../utils/codeChecker'

import SimpleBackground from '../components/common/SimpleBackground.vue'
import WorkspaceTopbar from '../components/workspace/WorkspaceTopbar.vue'
import WorkspaceSidebar from '../components/workspace/WorkspaceSidebar.vue'
const TheoryPanel = defineAsyncComponent(() => import('../components/workspace/TheoryPanel.vue'))
const QuizPanel = defineAsyncComponent(() => import('../components/workspace/QuizPanel.vue'))
const PracticePanel = defineAsyncComponent(() => import('../components/workspace/PracticePanel/PracticePanel.vue'))
const AuthRequiredModal = defineAsyncComponent(() => import('../components/common/AuthRequiredModal.vue'))
const PremiumModal = defineAsyncComponent(() => import('../components/common/PremiumModal.vue'))
import XpToast from '../components/common/XpToast.vue'
import CoinzToast from '../components/common/CoinzToast.vue'

// ── Enums ─────────────────────────────────────────────────────────
const STEP = Object.freeze({ THEORY: 1, QUIZ: 2, PRACTICE: 3 })

const STEP_LABEL = {
  [STEP.QUIZ]: 'Tes Pertanyaan',
  [STEP.PRACTICE]: 'Praktik Kode'
}

// ── Route & Data ──────────────────────────────────────────────────
const route = useRoute()
const router = useRouter()
const { getPathById, getLessonById, getChapterById, fetchPathDetails, fetchSingleLesson, isLoading, isPreparingLesson } = useLearningPaths()
const { isLoggedIn, isBootstrapping, isPremiumUser, hasModuleAccess } = useUserAccount()
const { fetchChallengeStats } = useChallengesStats()

const pathId = computed(() => route.params.pathId)
const chapterId = computed(() => route.params.chapterId)
const lessonId = computed(() => route.params.lessonId)

const path = computed(() => getPathById(pathId.value))
const isChallengeMode = computed(() =>
  route.query.mode === 'challenge' ||
  pathId.value === 'global-challenges' ||
  path.value?.slug === 'global-challenges'
)
const canAccessCurrentPath = computed(() =>
  isChallengeMode.value
    ? (pathId.value === 'global-challenges' || path.value?.slug === 'global-challenges' || isPremiumUser.value)
    : hasModuleAccess(path.value)
)
const currentLesson = computed(() => getLessonById(pathId.value, chapterId.value, lessonId.value))
const currentChapter = computed(() => getChapterById(pathId.value, chapterId.value))

const isReady = ref(false)

const isCurrentLessonIncomplete = () => {
  const l = currentLesson.value
  if (!l) return true
  if (isChallengeMode.value) {
    if (l.practice === undefined) return true
    if (l.can_access === false && canAccessCurrentPath.value) return true
    return false
  }
  if (l.explanation === null) return true
  if (l.quizzes === undefined) return true
  if (l.can_access === false && canAccessCurrentPath.value) return true
  return false
}

onMounted(async () => {
  try {
    if (isChallengeMode.value) {
      // Fast path: muat 1 soal tantangan saja tanpa seluruh chapter/lesson/quizzes
      if (isCurrentLessonIncomplete()) {
        await fetchSingleLesson(pathId.value, chapterId.value, lessonId.value, 'challenge')
      }
    } else {
      // Pastikan detail (termasuk quizzes & konten lesson) dimuat. Endpoint index tidak me-load quizzes/explanation.
      const hasQuizzesLoaded = path.value?.chapters?.[0]?.lessons?.[0]?.quizzes !== undefined;

      if (!path.value || !path.value.chapters || !hasQuizzesLoaded || isCurrentLessonIncomplete() || path.value._challengeModeOnly) {
        await fetchPathDetails(pathId.value, false, null)
      }
    }
  } finally {
    isPreparingLesson.value = false
    isReady.value = true
  }

  // Proses pending outbox dari sesi sebelumnya (jika ada)
  scoring.processPendingFromPreviousSession()
})

watch(canAccessCurrentPath, async (canAccess) => {
  if (canAccess && isReady.value && isCurrentLessonIncomplete()) {
    if (isChallengeMode.value) {
      await fetchSingleLesson(pathId.value, chapterId.value, lessonId.value, 'challenge', true)
    } else {
      await fetchPathDetails(pathId.value, true, null)
    }
  }
})

onBeforeUnmount(() => {
  scoring.flushOutboxNow().catch(() => {})
})


// ── Composables ───────────────────────────────────────────────────
const { allLessons, currentIndex, isFirstLesson, isLastLesson, goToPrevLesson, goToNextLesson, goToLesson, getNextLesson } =
  useLessonNavigation(path, lessonId, pathId)

const previousLessonTitle = computed(() => {
  if (currentIndex.value > 0) {
    return allLessons.value[currentIndex.value - 1].title;
  }
  return '';
})

const quiz = useQuiz()
const runner = useCodeRunner()
const scoring = useScoring()

const lessonLanguage = computed(() => {
  if (currentLesson.value?.language) {
    return currentLesson.value.language;
  }

  // Fallback for older lessons that don't have language property
  const pSlug = (path.value?.slug || pathId.value || '').toLowerCase();
  const cSlug = (currentChapter.value?.slug || chapterId.value || '').toLowerCase();
  
  if (pSlug.includes('database') || pSlug.includes('sql')) return 'sql';
  if (pSlug.includes('python')) return 'python';
  if (pSlug.includes('php') || pSlug.includes('laravel')) return 'php';
  
  if (pSlug.includes('frontend') || pSlug.includes('web')) {
    if (cSlug.includes('javascript') || cSlug.includes('js') || ['fe4', 'fe5', 'fe6'].includes(cSlug)) return 'javascript';
    if (cSlug.includes('css') || cSlug === 'fe3') return 'css';
    return 'html';
  }
  
  return 'javascript';
})

// ── Toast State ───────────────────────────────────────────────────
const toast = {
  xp: ref(0),
  coinz: ref(0),
  label: ref(''),
  type: ref('quiz'),
}

/** Tampilkan toast XP. Setiap panggilan me-reset amount agar watcher trigger ulang. */
const showRewardToast = (xp, label, type = 'quiz', coinz = 0) => {
  toast.xp.value = 0
  toast.coinz.value = 0
  setTimeout(() => {
    toast.xp.value = xp
    toast.coinz.value = coinz
    toast.label.value = label
    toast.type.value = type
  }, 50)
}

// ── Local State ───────────────────────────────────────────────────
const activeStep = ref(isChallengeMode.value ? STEP.PRACTICE : STEP.THEORY)
const sidebarCollapsed = ref(false)
const showAuthModal = ref(false)
const showPremiumModal = ref(false)
const pendingStepLabel = ref('Tes Pertanyaan')

// ── Initialise step from query param (preview navigation) ─────────
const initStepFromQuery = () => {
  const stepParam = route.query.step
  const lesson = currentLesson.value
  const isDirectPracticeLesson = isChallengeMode.value || lesson?.type === 'code' || (Array.isArray(lesson?.quizzes) && lesson.quizzes.length === 0)

  // Mode Tantangan: langsung ke Praktik, tanpa langkah Materi / Tes
  if (isChallengeMode.value) {
    if (!isLoggedIn.value && !isBootstrapping.value) {
      requireAuth(STEP.PRACTICE)
    }
    activeStep.value = STEP.PRACTICE
    return
  }

  if (stepParam === 'quiz') {
    if (!isLoggedIn.value && !isBootstrapping.value) {
      activeStep.value = STEP.THEORY
      requireAuth(STEP.QUIZ)
      return
    }
    if (lesson && !lesson.isCompleted && !isChallengeMode.value) {
      activeStep.value = STEP.THEORY
      return
    }
    activeStep.value = STEP.QUIZ
  } else if (stepParam === 'practice' || isChallengeMode.value) {
    if (!isLoggedIn.value && !isBootstrapping.value) {
      activeStep.value = STEP.THEORY
      requireAuth(STEP.PRACTICE)
      return
    }
    if (!isDirectPracticeLesson && lesson && !lesson.quizPassed) {
      activeStep.value = lesson.isCompleted ? STEP.QUIZ : STEP.THEORY
      return
    }
    activeStep.value = STEP.PRACTICE
  } else {
    activeStep.value = STEP.THEORY
  }
}

// ── Auth Guard ────────────────────────────────────────────────────
/**
 * Cek apakah user sudah login. Jika belum, tampilkan modal.
 * Kembalikan true jika boleh lanjut, false jika ditahan.
 */
const requireAuth = (targetStep) => {
  if (isLoggedIn.value) return true
  pendingStepLabel.value = STEP_LABEL[targetStep] ?? 'langkah selanjutnya'
  showAuthModal.value = true
  return false
}

// ── Handlers ─────────────────────────────────────────────────────
const onSidebarLessonSelect = ({ chapterId: cId, lesson, step }) => {
  const firstChapter = path.value?.chapters?.[0]
  const firstLesson = firstChapter?.lessons?.[0]
  
  const isClickedFirstLesson = firstChapter && firstLesson &&
    (String(cId) === String(firstChapter.id) || String(cId) === String(firstChapter.slug)) &&
    (String(lesson.id) === String(firstLesson.id) || String(lesson.slug) === String(firstLesson.slug))

  if (lesson.is_premium && !canAccessCurrentPath.value && !isClickedFirstLesson) {
    showPremiumModal.value = true
    return
  }

  const isSameChapter =
    String(cId) === String(chapterId.value) ||
    String(cId) === String(currentChapter.value?.id) ||
    String(cId) === String(currentChapter.value?.slug)
  const isSameLesson =
    String(lesson.id) === String(lessonId.value) ||
    String(lesson.slug) === String(lessonId.value)

  // Jika masih di lesson yang sama, cukup ubah step-nya saja
  if (isSameChapter && isSameLesson) {
    if (step === 'quiz') {
      if (!isLoggedIn.value) {
        requireAuth(STEP.QUIZ)
        return
      }
      if (!lesson.isCompleted) return // Ignore click if locked
      activeStep.value = STEP.QUIZ
    } else if (step === 'practice') {
      if (!isLoggedIn.value) {
        requireAuth(STEP.PRACTICE)
        return
      }
      if (!lesson.quizPassed) return // Ignore click if locked
      runner.loadFromStorage(lesson, lesson.practice, lesson.slug, lessonLanguage.value)
      activeStep.value = STEP.PRACTICE
    } else {
      activeStep.value = STEP.THEORY
    }
    // Update URL agar jika direfresh step-nya tetap
    router.replace({ query: { ...route.query, step } })
  } else {
    // Navigasi ke lesson yang berbeda, bawa step-nya
    const targetPathSlug = path.value.slug || path.value.id
    const targetLessonSlug = lesson.slug || lesson.id
    router.push({
      path: `/learning/${targetPathSlug}/lesson/${cId}/${targetLessonSlug}`,
      query: { step: step || 'theory', preview: '1' }
    })
  }
}


const onQuizSubmit = async () => {
  if (!isLoggedIn.value) {
    requireAuth(STEP.PRACTICE)
    return
  }
  quiz.isChecking.value = true
  quiz.errorMessage.value = ''
  
  // Siapkan payload yang mendukung single-quiz dan multi-quiz
  const payload = quiz.getPayload(currentLesson.value?.quizzes || [])

  // Quiz TETAP sinkron ke server karena perlu validasi jawaban
  const result = await scoring.awardXp('quiz', currentLesson.value.id, payload)
  
  quiz.isChecking.value = false
  quiz.isSubmitted.value = true
  
  // Simpan hasil evaluasi per soal jika tersedia dari backend
  if (result.results) {
    quiz.setResults(result.results)
  }

  // GUNAKAN RESULT.SUCCESS SEBAGAI PENENTU KEBENARAN
  if (result.success) {
    // Semua Jawaban Benar (Backend mengembalikan 200 OK)
    quiz.isCorrect.value = true
    if (currentLesson.value) currentLesson.value.quizPassed = true
    if (result.explanation && currentLesson.value.quizzes?.[0]) {
      currentLesson.value.quizzes[0].explanation = result.explanation
    }
    if (result.awarded) {
      const rewardLabel = (currentLesson.value.quizzes?.length > 1) ? 'Semua Kuis Benar!' : 'Quiz Benar!'
      showRewardToast(result.xp, rewardLabel, 'quiz', 0)
    }
  } else {
    // Jawaban Salah / Belum Lengkap (Backend mengembalikan 400 Error)
    quiz.isCorrect.value = false
    if (result.error) {
      quiz.errorMessage.value = result.error
    }
  }
}


const onRequestNextFromTheory = async () => {
  if (!isLoggedIn.value) {
    requireAuth(STEP.QUIZ)
    return
  }
  
  if (currentLesson.value) {
    currentLesson.value.isCompleted = true
    localStorage.setItem(`theory_completed_${currentLesson.value.id}`, 'true')
    // Simpan progres materi selesai ke backend (tanpa penambahan reward XP)
    api.post('/progress/complete', { lesson_id: currentLesson.value.id }).catch(console.error)
  }
  activeStep.value = STEP.QUIZ
}

const onRequestNextFromQuiz = async () => {
  if (!isLoggedIn.value) {
    requireAuth(STEP.PRACTICE)
    return
  }
  // Simulate progress unlocking
  if (currentLesson.value) {
    currentLesson.value.quizPassed = true
  }

  runner.loadFromStorage(currentLesson.value, currentLesson.value?.practice, currentLesson.value?.slug, lessonLanguage.value)
  activeStep.value = STEP.PRACTICE
}

const onResetPractice = () => {
  runner.resetCode(currentLesson.value?.practice)
}

/** Jalankan kode practice dan beri XP jika berhasil tanpa error. */
const onPracticeRun = async () => {
  runner.status.value = 'idle'
  await runner.run(lessonLanguage.value, currentLesson.value)

  const hasError = runner.output.value.some(e => e.type === 'error')
  
  if (hasError) {
    runner.status.value = 'error'
  } else {
    // Validasi kesesuaian output (mode ketat untuk Challenge)
    const isMatch = await checkOutputMatch(
      lessonLanguage.value,
      currentLesson.value?.practice,
      runner.output.value,
      runner.code.value,
      currentLesson.value,
      { strict: isChallengeMode.value }
    );
    
    if (isMatch) {
      runner.status.value = 'success'
      if (currentLesson.value) {
        // Cegah double-award secara lokal
        if (scoring.hasBeenScored('practice', currentLesson.value.id)) return

        // Hanya tandai practiceDone jika BUKAN mode challenge agar alur belajar tidak terpengaruh
        if (!isChallengeMode.value) {
          currentLesson.value.practiceDone = true
        }

        // Hitung nilai XP secara lokal untuk informasi chapter/difficulty
        const chapterOrder = currentLesson.value.chapter?.sort_order
          ?? currentLesson.value.chapterOrder
          ?? 1
        const difficulty = currentLesson.value.difficulty || ''

        // ① OPTIMISTIC: Update UI instan tanpa menunggu API
        const { xp, coinz } = scoring.awardXpOptimistic('practice', currentLesson.value.id, {
          difficulty,
          chapterOrder,
          awardCoinz: true
        })

        // ② Tampilkan TOAST segera (XP & iCoinZ langsung muncul instan di Toast, 0 delay, no blocking popup!)
        showRewardToast(xp, isChallengeMode.value ? 'Tantangan Selesai!' : 'Praktik Berhasil!', 'practice', coinz)

        // ③ BACKGROUND SYNC: Kirim ke server dengan delay 3 detik
        const extraData = {
          saved_code: runner.code.value,
          code: runner.code.value
        }
        if (isChallengeMode.value) extraData.mode = 'challenge'
        else if (route.query.mode) extraData.mode = route.query.mode

        scoring.enqueueSyncToServer('practice', currentLesson.value.id, extraData, xp, coinz)
      }
    } else {
      runner.status.value = 'warning'
    }
  }
}


/** Selesai & Lanjut dari practice. */
const onPracticeFinish = async () => {
  if (isChallengeMode.value) {
    // 1. Catat tantangan selesai ke localStorage agar langsung terupdate di sisi client
    try {
      const completed = JSON.parse(localStorage.getItem('completed_challenges') || '[]')
      const idNum = Number(currentLesson.value?.id)
      const idStr = String(currentLesson.value?.id || '')
      if (idStr && !completed.map(String).includes(idStr)) {
        completed.push(Number.isFinite(idNum) ? idNum : idStr)
        localStorage.setItem('completed_challenges', JSON.stringify(completed))
      }
      sessionStorage.removeItem('ic_challenges_page1_cache_v1')
    } catch (e) {}

    // 2. Segera flush outbox dan pastikan status challenge_completed tersimpan di backend
    await scoring.flushOutboxNow().catch(() => {})
    if (currentLesson.value?.id) {
      await api.post('/progress/practice-complete', {
        lesson_id: currentLesson.value.id,
        mode: 'challenge',
        code: runner.code.value,
        saved_code: runner.code.value
      }).catch(() => {})
    }
    await fetchChallengeStats(true).catch(() => {})

    // 3. Kembali ke halaman tantangan
    router.push('/challenges')
    return
  }

  if (currentLesson.value) {
    currentLesson.value.practiceDone = true
  }

  // Segera kirim outbox yang tertunda saat user lanjut tanpa menunggu 3 detik
  scoring.flushOutboxNow().catch(() => {})

  const next = getNextLesson()
  if (next && next.is_premium && !canAccessCurrentPath.value) {
    showPremiumModal.value = true
    return
  }

  goToNextLesson()
}

// Lesson berubah → reset semua state
watch([currentLesson, isReady], ([newLesson, ready]) => {
  if (ready && newLesson && newLesson.is_premium && !canAccessCurrentPath.value && !isFirstLesson.value) {
    showPremiumModal.value = true
    router.replace(`/learning/${pathId.value}`)
    return
  }
  initStepFromQuery()
  if (newLesson && newLesson.id) {
    quiz.loadFromStorage(newLesson, newLesson.quizzes || [])
  } else {
    quiz.reset()
  }
  if (newLesson && newLesson.id) {
    runner.loadFromStorage(newLesson, newLesson?.practice, newLesson?.slug, lessonLanguage.value)
    if (quiz.isCorrect.value) {
      newLesson.quizPassed = true
    }
    if (runner.status.value === 'success' && route.query.mode !== 'challenge') {
      newLesson.practiceDone = true
    }
  } else {
    runner.resetCode(newLesson?.practice)
  }
}, { immediate: true })

// Inisialisasi pertama kali
// (tidak perlu initStepFromQuery() di sini lagi karena sudah via watch { immediate: true })
</script>


<style scoped src="../assets/css/views/LessonView.css"></style>

