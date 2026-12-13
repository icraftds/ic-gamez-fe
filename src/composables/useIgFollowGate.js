import { computed } from 'vue'
import { useUserAccount } from './useUserAccount'

export const IG_ACCOUNTS = [
  {
    key: 'icraftds',
    handle: 'icraftds.id',
    label: '@icraftds.id',
    url: 'https://www.instagram.com/icraftds.id/',
    role: 'Official Studio'
  },
  {
    key: 'icgamez',
    handle: 'icgamez_',
    label: '@icgamez_',
    url: 'https://www.instagram.com/icgamez_/',
    role: 'Official iC GameZ'
  }
]

export const isIgFollowGateEnabled = import.meta.env.VITE_ENABLE_IG_FOLLOW_GATE !== 'false'

export function needsIgFollowGate(profile) {
  if (!isIgFollowGateEnabled) return false
  if (!profile || !profile.id) return false
  const status = profile.ig_verification_status || 'unverified'
  return status !== 'pending' && status !== 'verified'
}

export function useIgFollowGate() {
  const { userProfile } = useUserAccount()
  const requiresVerification = computed(() => needsIgFollowGate(userProfile.value))
  return {
    isIgFollowGateEnabled,
    requiresVerification,
    needsIgFollowGate
  }
}
