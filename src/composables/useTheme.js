import { ref } from 'vue'

const globalIsLightMode = ref(false)
const hasInitialized = ref(false)

export function useTheme() {
  if (!hasInitialized.value) {
    // Temporarily disabled: force dark mode as the sole active theme
    globalIsLightMode.value = false
    if (typeof document !== 'undefined') {
      document.body.classList.remove('light-mode')
    }
    try {
      localStorage.setItem('theme', 'dark')
    } catch { /* Ignore storage restrictions */ }
    hasInitialized.value = true
  }

  const toggleTheme = () => {
    // Temporarily disabled
    globalIsLightMode.value = false
    if (typeof document !== 'undefined') {
      document.body.classList.remove('light-mode')
    }
  }

  return {
    isLightMode: globalIsLightMode,
    toggleTheme
  }
}
