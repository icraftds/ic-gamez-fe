<template>
  <Teleport to="body">
    <div v-if="modelValue" class="ig-gate-overlay" @click.self="handleClose">
      <div class="ig-gate-modal" role="dialog" aria-modal="true" aria-labelledby="ig-gate-title">
        <button type="button" class="ig-gate-close" @click="handleClose" aria-label="Tutup">
          <i class="fa-solid fa-xmark"></i>
        </button>

        <div class="ig-gate-badge">
          <i class="fa-brands fa-instagram"></i>
          <span>Verifikasi Follow Instagram</span>
        </div>

        <h3 id="ig-gate-title" class="ig-gate-title">
          Follow 2 Akun Resmi untuk Ikut Tantangan
        </h3>
        <p class="ig-gate-desc">
          Cukup isi sekali saja — setelah tersimpan, kamu tidak akan ditanya lagi di tantangan berikutnya.
        </p>

        <div v-if="isRejected" class="ig-gate-rejected">
          <i class="fa-solid fa-triangle-exclamation"></i>
          <div>
            <strong>Verifikasi sebelumnya ditolak admin.</strong>
            <p v-if="userProfile.ig_rejection_reason">{{ userProfile.ig_rejection_reason }}</p>
            <p v-else>Pastikan kamu sudah mem-follow kedua akun lalu kirim ulang username Instagram yang benar.</p>
          </div>
        </div>

        <div class="ig-gate-steps">
          <div class="ig-step-label">1. Klik &amp; Follow Kedua Akun Instagram</div>
          <div class="ig-accounts-grid">
            <a
              v-for="acc in IG_ACCOUNTS"
              :key="acc.key"
              :href="acc.url"
              target="_blank"
              rel="noopener noreferrer"
              class="ig-account-btn"
              :class="{ clicked: clickedMap[acc.key] }"
              @click="markClicked(acc.key)"
            >
              <div class="ig-acc-left">
                <i class="fa-brands fa-instagram"></i>
                <div>
                  <div class="ig-acc-handle">{{ acc.label }}</div>
                  <div class="ig-acc-role">{{ acc.role }}</div>
                </div>
              </div>
              <span class="ig-acc-status">
                <i :class="clickedMap[acc.key] ? 'fa-solid fa-circle-check' : 'fa-solid fa-arrow-up-right-from-square'"></i>
                {{ clickedMap[acc.key] ? 'Dikunjungi' : 'Follow' }}
              </span>
            </a>
          </div>
        </div>

        <form class="ig-gate-form" @submit.prevent="handleSubmit">
          <label for="ig-username-input" class="ig-step-label">
            2. Masukkan Username Instagram Kamu
          </label>
          <div class="ig-input-wrap">
            <span class="ig-input-prefix">@</span>
            <input
              id="ig-username-input"
              v-model.trim="igUsername"
              type="text"
              placeholder="contoh: username_kamu"
              autocomplete="off"
              maxlength="64"
              :disabled="isSubmitting"
            />
          </div>
          <p v-if="errorMsg" class="ig-error-msg">{{ errorMsg }}</p>

          <div class="ig-gate-actions">
            <button type="button" class="ig-btn-cancel" @click="handleClose" :disabled="isSubmitting">
              Batal
            </button>
            <button type="submit" class="ig-btn-submit" :disabled="isSubmitting || !canSubmit">
              <i :class="isSubmitting ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-check'"></i>
              <span>{{ isSubmitting ? 'Menyimpan...' : 'Simpan & Mulai Tantangan' }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import api from '../../services/api'
import { applyUserData, useUserAccount } from '../../composables/useUserAccount'
import { IG_ACCOUNTS } from '../../composables/useIgFollowGate'
import { useToast } from '../../composables/useToast'

const props = defineProps({
  modelValue: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'verified', 'cancel'])

const { userProfile, fetchUser } = useUserAccount()
const { showToast } = useToast()

const igUsername = ref('')
const errorMsg = ref('')
const isSubmitting = ref(false)
const clickedMap = reactive({
  icraftds: false,
  icgamez: false
})

const isRejected = computed(() => userProfile.value?.ig_verification_status === 'rejected')
const bothClicked = computed(() => clickedMap.icraftds && clickedMap.icgamez)
const canSubmit = computed(() => bothClicked.value && igUsername.value.replace(/^@+/, '').trim().length > 0)

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      errorMsg.value = ''
      igUsername.value = userProfile.value?.ig_username || ''
    }
  }
)

const markClicked = (key) => {
  clickedMap[key] = true
  errorMsg.value = ''
}

const handleClose = () => {
  if (isSubmitting.value) return
  emit('update:modelValue', false)
  emit('cancel')
}

const handleSubmit = async () => {
  errorMsg.value = ''
  if (!bothClicked.value) {
    errorMsg.value = 'Silakan klik dan follow kedua akun Instagram terlebih dahulu.'
    return
  }

  const normalized = igUsername.value.replace(/^@+/, '').trim().toLowerCase()
  if (!/^[a-z0-9._]{1,30}$/.test(normalized)) {
    errorMsg.value = 'Username Instagram hanya boleh huruf, angka, titik (.), atau underscore (_).'
    return
  }

  isSubmitting.value = true
  try {
    const res = await api.post('/social-verification/instagram', {
      ig_username: normalized,
      followed_icraftds: true,
      followed_icgamez: true
    })
    if (res.data?.user) {
      applyUserData(res.data.user)
    } else {
      await fetchUser(true)
    }
    showToast('Instagram tersimpan! Selamat mengerjakan tantangan.', 'success')
    emit('update:modelValue', false)
    emit('verified')
  } catch (err) {
    errorMsg.value = err?.response?.data?.message || 'Gagal menyimpan verifikasi Instagram. Coba lagi.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.ig-gate-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(2, 6, 23, 0.78);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.ig-gate-modal {
  position: relative;
  width: 100%;
  max-width: 480px;
  border-radius: 20px;
  padding: 26px 24px 24px;
  background: #0f172a;
  border: 1px solid rgba(148, 163, 184, 0.2);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  color: #f8fafc;
}

:global(body.light-mode) .ig-gate-modal {
  background: #ffffff;
  color: #0f172a;
  border-color: rgba(15, 23, 42, 0.12);
}

.ig-gate-close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: rgba(148, 163, 184, 0.15);
  color: inherit;
  cursor: pointer;
  display: grid;
  place-items: center;
}

.ig-gate-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  background: linear-gradient(135deg, rgba(236, 72, 153, 0.18), rgba(168, 85, 247, 0.18));
  color: #f472b6;
  border: 1px solid rgba(236, 72, 153, 0.35);
  margin-bottom: 12px;
}

.ig-gate-title {
  margin: 0 0 6px;
  font-size: 1.2rem;
  font-weight: 700;
}

.ig-gate-desc {
  margin: 0 0 16px;
  font-size: 0.88rem;
  line-height: 1.5;
  color: #94a3b8;
}

.ig-gate-rejected {
  display: flex;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: #fca5a5;
  font-size: 0.82rem;
  margin-bottom: 14px;
}

.ig-gate-rejected p {
  margin: 2px 0 0;
}

.ig-step-label {
  display: block;
  font-size: 0.82rem;
  font-weight: 700;
  margin-bottom: 8px;
  color: #cbd5e1;
}

:global(body.light-mode) .ig-step-label {
  color: #334155;
}

.ig-accounts-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}

.ig-account-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 14px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
  background: rgba(30, 41, 59, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.22);
  transition: border-color 0.2s, transform 0.15s;
}

:global(body.light-mode) .ig-account-btn {
  background: #f8fafc;
  border-color: rgba(15, 23, 42, 0.12);
}

.ig-account-btn:hover {
  border-color: #ec4899;
  transform: translateY(-1px);
}

.ig-account-btn.clicked {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.1);
}

.ig-acc-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.ig-acc-left i {
  font-size: 1.35rem;
  color: #f472b6;
}

.ig-acc-handle {
  font-weight: 700;
  font-size: 0.92rem;
}

.ig-acc-role {
  font-size: 0.74rem;
  color: #94a3b8;
}

.ig-acc-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #38bdf8;
}

.ig-account-btn.clicked .ig-acc-status {
  color: #10b981;
}

.ig-input-wrap {
  display: flex;
  align-items: center;
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.28);
  background: rgba(15, 23, 42, 0.75);
  overflow: hidden;
}

:global(body.light-mode) .ig-input-wrap {
  background: #f8fafc;
  border-color: rgba(15, 23, 42, 0.18);
}

.ig-input-prefix {
  padding: 10px 12px;
  font-weight: 700;
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.1);
}

.ig-input-wrap input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  padding: 10px 12px;
  color: inherit;
  font-size: 0.92rem;
}

.ig-error-msg {
  margin: 8px 0 0;
  font-size: 0.8rem;
  color: #f87171;
}

.ig-gate-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
}

.ig-btn-cancel,
.ig-btn-submit {
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 0.86rem;
  font-weight: 700;
  cursor: pointer;
  border: none;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.ig-btn-cancel {
  background: rgba(148, 163, 184, 0.16);
  color: inherit;
}

.ig-btn-submit {
  background: linear-gradient(135deg, #ec4899, #8b5cf6);
  color: #ffffff;
}

.ig-btn-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
