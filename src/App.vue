<template>
  <div class="app-layout" :class="{ 'workspace-mode': isWorkspacePage, 'fullpage-locked': route.name === 'notifications' || route.name === 'cheatsheet-reader' }">
    <p v-if="cooldownSeconds" role="status" style="position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:999999;background:#222;color:white;padding:12px;border-radius:8px;">Terlalu banyak permintaan. Tunggu {{ cooldownSeconds }} detik.</p>
    
    <template v-if="!showSessionBootstrapLoader">
      <HomeNavbar v-if="showHomeNavbar" />
      <div v-if="!ssoEnabled || (ssoState.status.value !== 'guest' && ssoState.status.value !== 'unavailable') || !route.meta.requiresAuth" class="app-content">
        <router-view v-slot="{ Component, route }">
          <transition name="page-fade" mode="out-in">
            <div :key="route.meta.stableKey ? route.name : route.path" class="route-wrapper">
              <component :is="Component" />
            </div>
          </transition>
        </router-view>
      </div>
      <div v-else-if="ssoState.status.value === 'unavailable' && route.meta.requiresAuth" class="app-content session-recovery-shell">
        <div class="session-recovery-card" role="status" aria-live="polite">
          <span class="session-recovery-badge">Sinkronisasi Sesi</span>
          <h2>Menghubungkan Kembali Sesi Anda</h2>
          <p>Koneksi ke server sesi sedang sibuk. Silakan coba muat ulang sesi atau kembali ke beranda.</p>
          <div class="session-recovery-actions">
            <button type="button" class="session-recovery-btn primary" @click="bootstrapSession()">
              Coba Lagi
            </button>
            <button type="button" class="session-recovery-btn secondary" @click="router.push('/')">
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
      <div v-else class="app-content session-recovery-shell">
        <div class="session-recovery-card" role="status" aria-live="polite">
          <span class="session-recovery-badge">Sesi Berakhir</span>
          <h2>Sesi Login Anda Telah Habis</h2>
          <p>Untuk melindungi akun Anda, sesi masuk berakhir. Silakan masuk kembali untuk melanjutkan.</p>
          <div class="session-recovery-actions">
            <button type="button" class="session-recovery-btn primary" @click="redirectToSso(route.fullPath || '/dashboard', 'masuk')">
              Masuk Kembali
            </button>
            <button type="button" class="session-recovery-btn secondary" @click="router.push('/')">
              Kembali ke Beranda
            </button>
          </div>
        </div>
      </div>
      <AppFooter
        v-if="!isWorkspacePage && !isAuthPage && !isCheckoutPage && route.name !== 'materials' && route.name !== 'notifications'"
        :class="{ 'footer-compact-top': ['pricing', 'dashboard'].includes(route.name) }"
      />
    </template>
    
    <!-- Global Loading Overlay -->
    <TerminalLoader v-if="isPreparingLesson" variant="overlay" size="lg" label="materi belajar" />

    <!-- Initial App Loader for Session Bootstrap (hanya tampil di rute yang butuh autentikasi atau saat sudah login agar halaman publik langsung tampil) -->
    <TerminalLoader v-if="showSessionBootstrapLoader" variant="overlay" size="lg" label="sesi" />

    <!-- Auth Action / Redirect Loader (Micro-interaction for Masuk/Daftar) -->
    <transition name="auth-loader-fade">
      <TerminalLoader
        v-if="isAuthLoading && !showSessionBootstrapLoader"
        variant="overlay"
        size="lg"
        :label="authLoadingLabel"
        :text="authLoadingText"
      />
    </transition>

    <AppToast />
    
    <!-- Global WIP Modal -->
    <CoffeeModal v-model="showWipModal" />

    <!-- Friends Sidebar -->
    <FriendsSidebar v-if="showFriendsSidebar" />

    <!-- Expired Subscription Renewal Prompt -->
    <SubscriptionExpiredModal />

    <!-- Vercel Analytics -->
    <Analytics />

  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { Analytics } from '@vercel/analytics/vue'
import { rateLimitUntil } from './services/api'
import { useRoute, useRouter } from 'vue-router'
import HomeNavbar from './components/home/HomeNavbar.vue'
import AppFooter from './components/common/AppFooter.vue'
import AppToast from './components/common/AppToast.vue'
const CoffeeModal = defineAsyncComponent(() => import('./components/common/CoffeeModal.vue'))
const FriendsSidebar = defineAsyncComponent(() => import('./components/common/FriendsSidebar.vue'))
const SubscriptionExpiredModal = defineAsyncComponent(() => import('./components/common/SubscriptionExpiredModal.vue'))
import { useUserAccount, clearUserAccount, redirectToSso } from './composables/useUserAccount'
import { ssoEnabled, ssoState, loadSsoSession } from './services/sso'
import { useToast } from './composables/useToast'
import { useLearningPaths } from './composables/useLearningPaths'
import { useWipModal } from './composables/useWipModal'
import { useTheme } from './composables/useTheme'
import { useNotifications } from './composables/useNotifications'

const now = ref(Date.now())
const cooldownSeconds = computed(() => Math.max(0, Math.ceil((rateLimitUntil.value - now.value) / 1000)))
let cooldownTimer
onMounted(() => { cooldownTimer = setInterval(() => { now.value = Date.now() }, 1000) })
onUnmounted(() => clearInterval(cooldownTimer))
const route = useRoute()
const router = useRouter()
const { showToast } = useToast()
const isWorkspacePage = computed(() => ['lesson', 'workspace', 'cheatsheet-reader'].includes(route.name))
const isAuthPage = computed(() => ['login', 'register', 'developer', 'auto-login'].includes(route.name))
const isCheckoutPage = computed(() => ['checkout', 'payment-success'].includes(route.name))
const isSupportPage = computed(() => ['faq', 'guide', 'contact', 'about', 'privacy', 'terms'].includes(route.name))
const showHomeNavbar = computed(() => {
  const hiddenRoutes = [
    'lesson', 'workspace', 'login', 'register', 'developer', 'auto-login', 'not-found',
    'materials', 'profile-edit', 'checkout', 'payment-success', 'cheatsheet-reader',
    'faq', 'guide', 'contact', 'about', 'privacy', 'terms'
  ]
  return !hiddenRoutes.includes(route.name)
})
const showFriendsSidebar = computed(() => {
  return isLoggedIn.value && ![
    'lesson', 'materials', 'checkout', 'payment-success', 'cheatsheet-reader',
    'faq', 'guide', 'contact', 'about', 'privacy', 'terms'
  ].includes(route.name)
})

const { bootstrapSession, fetchUser, isLoggedIn, isBootstrapping, isAuthLoading, authLoadingLabel, authLoadingText } = useUserAccount()
const showSessionBootstrapLoader = computed(() => isBootstrapping.value && (Boolean(route.meta?.requiresAuth) || isLoggedIn.value))
const { isPreparingLesson } = useLearningPaths()
const { showWipModal } = useWipModal()
const { isLightMode, toggleTheme } = useTheme()
const { startPolling, stopPolling } = useNotifications()

watch(isLoggedIn, (logged) => {
  if (logged) {
    startPolling()
  } else {
    stopPolling(true)
  }
}, { immediate: true })

onMounted(() => {

  // Fetch user session when app loads
  bootstrapSession()

  // Anti-Cheat Basic: Cegah Klik Kanan (Dinonaktifkan sementara)
  // window.addEventListener('contextmenu', function (e) {
  //   // Kecualikan input text dan textarea agar user tetap bisa klik kanan untuk paste (jika dibutuhkan)
  //   if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
  //     e.preventDefault()
  //   }
  // }, false)

  // Anti-Cheat Basic: Cegah shortcut DevTools (F12, Ctrl+Shift+I/J, Ctrl+U)
  // window.addEventListener('keydown', function(e) {
  //   if (
  //     e.key === 'F12' || 
  //     (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j')) || 
  //     (e.ctrlKey && (e.key === 'U' || e.key === 'u'))
  //   ) {
  //     e.preventDefault()
  //   }
  // })
})

let sessionTimer
const clearAccount = (event) => {
  const wasLoggedIn = isLoggedIn.value
  const reason = event?.detail?.reason || 'expired'
  clearUserAccount()
  if (reason === 'expired' && wasLoggedIn) {
    showToast('Sesi login Anda telah habis. Silakan masuk kembali.', 'warning')
  }
}
const checkSession = async () => {
  if (!ssoEnabled || !isLoggedIn.value || document.visibilityState !== 'visible') return
  try { if (await loadSsoSession()) await fetchUser(true) } catch { /* Retain unavailable state. */ }
}
onMounted(() => {
  if (!ssoEnabled) return
  localStorage.removeItem('auth_token'); localStorage.removeItem('sso_token')
  window.addEventListener('gamez-session-cleared', clearAccount)
  window.addEventListener('focus', checkSession)
  document.addEventListener('visibilitychange', checkSession)
  sessionTimer = setInterval(checkSession, 30000)
})
onUnmounted(() => {
  clearInterval(sessionTimer)
  window.removeEventListener('gamez-session-cleared', clearAccount)
  window.removeEventListener('focus', checkSession)
  document.removeEventListener('visibilitychange', checkSession)
})
</script>

<style src="./assets/css/App.css"></style>
<style scoped>
.theme-toggle-btn {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: var(--glass-bg, rgba(30, 20, 50, 0.9));
  border: 1px solid var(--primary);
  color: var(--primary);
  font-size: 1.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 9999;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
}
.theme-toggle-btn:hover {
  transform: scale(1.1) rotate(15deg);
  background: var(--primary);
  color: #fff;
  box-shadow: 0 6px 20px rgba(14, 165, 233, 0.4);
}

/* Page Transitions */
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.page-fade-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* Auth Loader Fade Transition */
.auth-loader-fade-enter-active,
.auth-loader-fade-leave-active {
  transition: opacity 0.25s ease;
}

.auth-loader-fade-enter-from,
.auth-loader-fade-leave-to {
  opacity: 0;
}

.route-wrapper {
  width: 100%;
  min-height: 100%;
  display: flex;
  flex-direction: column;
}

.session-recovery-shell {
  min-height: 70vh;
  display: grid;
  place-items: center;
  padding: 24px;
}

.session-recovery-card {
  width: 100%;
  max-width: 460px;
  background: var(--bg-card, #131824);
  border: 1px solid var(--border, rgba(148, 163, 184, 0.16));
  border-radius: 18px;
  padding: 28px 24px;
  text-align: center;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
}

.session-recovery-badge {
  display: inline-block;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  color: #7dd3fc;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.25);
  margin-bottom: 12px;
}

.session-recovery-card h2 {
  margin: 0 0 8px;
  font-size: 1.3rem;
  color: var(--text-light, #f8fafc);
}

.session-recovery-card p {
  margin: 0 0 20px;
  font-size: 0.92rem;
  line-height: 1.55;
  color: var(--text-muted, #94a3b8);
}

.session-recovery-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: center;
}

.session-recovery-btn {
  padding: 10px 18px;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.session-recovery-btn:hover {
  transform: translateY(-1px);
}

.session-recovery-btn.primary {
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  color: #fff;
}

.session-recovery-btn.secondary {
  background: rgba(255, 255, 255, 0.05);
  color: var(--text-light, #f8fafc);
  border-color: var(--border, rgba(148, 163, 184, 0.2));
}
</style>
