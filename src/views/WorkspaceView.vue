<template>
  <div class="workspace-view">
    <SimpleBackground />
    <TopBar />

    <div class="ws-split-layout">
      <ProblemPanel @submit="handleSubmit" @back="handleBack" />

      <section class="ws-editor-column">
        <EditorPanel @run="handleRun" @submit="handleSubmit" />
        <ConsolePanel />
      </section>
    </div>

    <ResultModal />
    
    <!-- Early Exit Warning Modal -->
    <ConfirmModal
      v-model="showExitWarning"
      type="danger"
      title="Peringatan Keluar!"
      message="Kamu tidak bisa mengikuti kuis daily kembali dan akan dinyatakan gugur. Kamu bisa mencoba lagi quiz yang lain besok."
      confirmText="Tetap Keluar (Gugur)"
      @confirm="forceLeave"
      @cancel="cancelLeave"
    />

    <IgFollowGateModal
      v-model="showIgGateModal"
      @verified="onWorkspaceIgVerified"
      @cancel="onWorkspaceIgCancel"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useChallengeStore } from '../stores/challengeStore'

import SimpleBackground from '../components/common/SimpleBackground.vue'
import TopBar from '../components/TopBar.vue'
import ResultModal from '../components/ResultModal.vue'
import ProblemPanel from '../components/workspace/ProblemPanel.vue'
import EditorPanel from '../components/workspace/EditorPanel.vue'
import ConsolePanel from '../components/workspace/ConsolePanel.vue'
import ConfirmModal from '../components/common/ConfirmModal.vue'
import IgFollowGateModal from '../components/challenges/IgFollowGateModal.vue'
import { useUserAccount } from '../composables/useUserAccount'
import { needsIgFollowGate } from '../composables/useIgFollowGate'

const route = useRoute()
const router = useRouter()
const store = useChallengeStore()
const { userProfile } = useUserAccount()

const showExitWarning = ref(false)
const showIgGateModal = ref(false)
let pendingTarget = null
let isConfirmed = false

onMounted(async () => {
  const mode = route.query.mode
  if ((mode === 'speedrun' || mode === 'weekly') && needsIgFollowGate(userProfile.value)) {
    showIgGateModal.value = true
    return
  }
  await store.initChallenge(route.query)
})

const onWorkspaceIgVerified = async () => {
  await store.initChallenge(route.query)
}

const onWorkspaceIgCancel = () => {
  isConfirmed = true
  handleBack()
}

const handleRun = () => {
  store.runCode(router)
}

const handleSubmit = () => {
  store.submitCode(router)
}

const handleBack = () => {
  if (store.mode === 'weekly') {
    router.push('/challenges?tab=mingguan')
  } else if (store.mode === 'speedrun') {
    router.push('/challenges?tab=harian')
  } else {
    router.push('/challenges')
  }
}

onBeforeRouteLeave((to, from) => {
  if (store.mode === 'speedrun' && !store.isSuccess && !isConfirmed) {
    showExitWarning.value = true
    pendingTarget = to
    return false
  }
  return true
})

const forceLeave = async () => {
  showExitWarning.value = false
  await store.failDailyChallenge()
  isConfirmed = true
  if (pendingTarget) {
    router.push(pendingTarget)
  } else {
    router.back()
  }
}

const cancelLeave = () => {
  showExitWarning.value = false
  pendingTarget = null
}
</script>

<style scoped>
.workspace-view {
  height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #060310;
  position: relative;
}

.ws-split-layout {
  flex: 1;
  display: flex;
  min-height: 0;
  overflow: hidden;
  position: relative;
  z-index: 2;
}

.ws-editor-column {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #060310;
  overflow: hidden;
}

@media (max-width: 960px) {
  .workspace-view {
    height: auto;
    min-height: 100vh;
    overflow: auto;
  }
  .ws-split-layout {
    flex-direction: column;
    overflow: visible;
  }
  .ws-editor-column {
    min-height: 520px;
  }
}
</style>
