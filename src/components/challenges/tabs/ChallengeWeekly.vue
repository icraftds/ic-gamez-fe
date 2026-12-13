<template>
  <div class="challenge-weekly">
    <TerminalLoader v-if="isLoading" label="event mingguan" />

    <div v-else-if="currentEvent && !isEventUpcoming" class="weekly-active-container">
      <div class="weekly-header">
        <h2>Tantangan <span class="gradient-text">Mingguan</span></h2>
        <div class="weekly-header-desc">
          <div
            class="weekly-desc-html"
            v-html="currentEvent.description || '<p>Tantangan mingguan berhadiah Akun Pro Gratis untuk Juara 1 tercepat dan penentu posisi Top 3 Bulanan Top Crafterz.</p>'"
          ></div>
          <router-link to="/faq" class="weekly-faq-link">Lihat ketentuan hadiah di FAQ &rarr;</router-link>
        </div>

        <!-- VISUAL REWARD SHOWCASE -->
        <div class="reward-showcase-weekly">
          <div class="reward-glow"></div>
          <div class="reward-content">
            <div class="reward-icon-wrapper">
              <i class="fa-solid fa-sack-dollar reward-icon"></i>
            </div>
            <div class="reward-details">
              <span class="reward-subtitle"><i class="fa-solid fa-star"></i> WEEKLY GRAND PRIZE</span>
              <h3 class="reward-title">{{ formattedPrize }}</h3>
              <p class="reward-desc">Jadilah Juara 1 tercepat dari akumulasi 2 Weekly untuk meraih <strong>Akun Pro Gratis</strong> sekaligus kejar hadiah Top 3 Bulanan Top Crafterz (50.000 / 35.000 / 20.000 iCoinZ)!</p>
            </div>
          </div>
        </div>
        
        <div class="progress-bar-container">
          <div class="pb-label">
            <span>Progres Anda</span>
            <span>{{ completedCount }} / {{ totalChallenges }} Selesai</span>
          </div>
          <div class="pb-bg">
            <div class="pb-fill" :style="{ width: progressPercentage + '%' }"></div>
          </div>
          <p class="deadline">
            <i class="fa-regular fa-calendar-xmark"></i> 
            Berakhir: {{ new Date(currentEvent.end_date).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }} WIB
          </p>
        </div>
        
        <div v-if="progressPercentage === 100" class="claim-section" :class="{ 'is-claimed': userStatus?.is_participated }">
          <div class="claim-card-left">
            <div class="claim-icon-badge">
              <i :class="userStatus?.is_participated ? 'fa-solid fa-circle-check' : 'fa-solid fa-trophy'"></i>
            </div>
            <div class="claim-card-text">
              <h4>{{ userStatus?.is_participated ? 'Partisipasi Mingguan Tercatat!' : 'Semua Stage Mingguan Selesai!' }}</h4>
              <p>
                {{
                  userStatus?.is_participated
                    ? 'Skor dan waktu penyelesaian Anda sudah masuk rekap Top Crafterz.'
                    : 'Klaim partisipasi sekarang untuk mengunci skor & waktu Anda di leaderboard Top Crafterz.'
                }}
              </p>
              <span v-if="formattedRecordedDuration" class="claim-duration-pill">
                <i class="fa-solid fa-stopwatch"></i> Total Waktu Tercatat: {{ formattedRecordedDuration }}
              </span>
            </div>
          </div>

          <button
            type="button"
            class="btn-submit-weekly"
            @click="claimWeeklyReward"
            :disabled="isSubmitting || userStatus?.is_participated"
            :class="{ 'btn-disabled': userStatus?.is_participated }"
          >
            <i :class="userStatus?.is_participated ? 'fa-solid fa-check-double' : (isSubmitting ? 'fa-solid fa-circle-notch fa-spin' : 'fa-solid fa-gift')"></i>
            <span>{{ userStatus?.is_participated ? 'Telah Diklaim' : (isSubmitting ? 'Memproses...' : 'Klaim Partisipasi Mingguan') }}</span>
          </button>
        </div>
      </div>

      <div class="weekly-content">
        <div class="sub-challenges">
          <h3>Daftar Soal Minggu Ini</h3>
          <div class="list-cards" v-if="challenges.length > 0">
            <div 
              v-for="(task, index) in challenges" 
              :key="task.id"
              class="q-card"
              :class="{
                'completed': task.status === 'completed',
                'active': task.status === 'active',
                'locked': task.status === 'locked'
              }"
            >
              <div class="q-status" :class="{ 'pending': task.status === 'active', 'locked-st': task.status === 'locked' }">
                <i :class="task.status === 'completed' ? 'fa-solid fa-circle-check' : (task.status === 'active' ? 'fa-solid fa-lock-open' : 'fa-solid fa-lock')"></i> 
                {{ task.status === 'completed' ? 'Selesai' : (task.status === 'active' ? 'Aktif' : 'Terkunci') }}
              </div>
              <h4>{{ index + 1 }}. {{ task.title }}</h4>
              <div class="q-desc" v-html="task.description"></div>
              <div class="q-footer">
                <span class="diff" :class="task.difficulty === 'hard' ? 'hard' : 'medium'">
                  {{ task.difficulty === 'hard' ? 'Sulit' : 'Sedang' }}
                </span>
                <button 
                  class="btn-sm" 
                  :class="task.status === 'active' ? 'primary' : 'outline'" 
                  :disabled="task.status !== 'active'"
                  @click="openTask(task)"
                >
                  {{ task.status === 'completed' ? 'Telah Dikerjakan' : (task.status === 'locked' ? 'Selesaikan soal sebelumnya' : 'Kerjakan') }}
                </button>
              </div>
            </div>
          </div>
          <div v-else class="empty-state">
            <p>Belum ada soal mingguan yang aktif.</p>
          </div>
        </div>

        <!-- Leaderboard Akumulasi 2 Weekly (Top 1 = Akun Pro Gratis) -->
        <div class="weekly-leaderboard-card">
          <div class="wl-header">
            <div>
              <h3><i class="fa-solid fa-ranking-star"></i> Leaderboard Akumulasi Weekly (2 Wave)</h3>
              <p>Pemenang <strong>Akun Pro Gratis</strong> diambil dari <strong>Top 1</strong> akumulasi 2 pengerjaan Weekly Challenge (lolos terbanyak lalu total waktu tercepat).</p>
            </div>
            <span class="wl-badge"><i class="fa-solid fa-crown"></i> Top 1 = Akun Pro</span>
          </div>

          <div v-if="weeklyLeaderboard.length > 0" class="wl-list">
            <div
              v-for="row in weeklyLeaderboard"
              :key="row.user.id"
              class="wl-row"
              :class="{ 'is-top1': row.rank === 1 }"
            >
              <div class="wl-rank">
                <i v-if="row.rank === 1" class="fa-solid fa-crown"></i>
                <span v-else>#{{ row.rank }}</span>
              </div>
              <img
                :src="row.user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(row.user.name || 'U')}&background=random`"
                class="wl-avatar"
                :alt="row.user.name"
              />
              <div class="wl-user">
                <div class="wl-name">
                  {{ row.user.name }}
                  <span v-if="row.rank === 1" class="wl-pro-pill">Kandidat Akun Pro</span>
                </div>
                <div class="wl-meta">
                  <span><i class="fa-solid fa-layer-group"></i> {{ row.weekly_completed }}/2 Weekly Lolos</span>
                  <span><i class="fa-solid fa-stopwatch"></i> {{ formatDuration(row.total_duration_sec) }}</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="wl-empty">
            <p>Belum ada peserta yang menyelesaikan Weekly Challenge periode ini. Jadilah yang tercepat untuk mengunci Top 1 Akun Pro!</p>
          </div>
        </div>
      </div>
    </div>
    
    <div v-else-if="currentEvent && isEventUpcoming" class="upcoming-event-state card-glass" style="text-align: center; padding: 50px 20px; margin-top: 20px; background: var(--glass-bg-card-0_8); border: 1px solid var(--glass-border); border-radius: 16px; position: relative; overflow: hidden;">
      <div class="upcoming-glow" style="position: absolute; top: -50px; left: 50%; transform: translateX(-50%); width: 200px; height: 200px; background: radial-gradient(circle, rgba(14,165,233,0.3) 0%, rgba(0,0,0,0) 70%); border-radius: 50%; pointer-events: none;"></div>
      
      <div class="upcoming-header" style="position: relative; z-index: 2;">
        <i class="fa-solid fa-rocket" style="font-size: 3rem; color: #38bdf8; margin-bottom: 15px; animation: float 3s ease-in-out infinite;"></i>
        <h3 style="color: var(--text-main-hex); font-size: 1.8rem; margin-bottom: 8px;">Tantangan Segera Hadir!</h3>
        <p style="color: var(--text-sub-hex); font-size: 1.1rem; margin-bottom: 30px;">Bersiaplah untuk Tantangan Mingguan: <strong style="color: #38bdf8;">{{ currentEvent.title }}</strong></p>
      </div>
      
      <div class="countdown-container" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-bottom: 40px; position: relative; z-index: 2;">
        <div class="countdown-box" style="background: var(--glass-bg-modal-0_95); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 12px; padding: 12px 14px; min-width: 68px; flex: 0 1 auto; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
          <div class="countdown-value" style="font-size: clamp(1.6rem, 5vw, 2.5rem); font-weight: 800; color: var(--text-main-hex); font-family: 'Courier New', monospace; line-height: 1;">{{ countdown.days }}</div>
          <div class="countdown-label" style="font-size: 0.75rem; color: var(--text-sub-hex); text-transform: uppercase; margin-top: 5px; font-weight: 600; letter-spacing: 1px;">Hari</div>
        </div>
        <div class="countdown-separator" style="font-size: clamp(1.5rem, 4vw, 2.5rem); font-weight: bold; color: var(--text-muted); align-self: center; margin-top: -16px;">:</div>
        <div class="countdown-box" style="background: var(--glass-bg-modal-0_95); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 12px; padding: 12px 14px; min-width: 68px; flex: 0 1 auto; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
          <div class="countdown-value" style="font-size: clamp(1.6rem, 5vw, 2.5rem); font-weight: 800; color: var(--text-main-hex); font-family: 'Courier New', monospace; line-height: 1;">{{ String(countdown.hours).padStart(2, '0') }}</div>
          <div class="countdown-label" style="font-size: 0.75rem; color: var(--text-sub-hex); text-transform: uppercase; margin-top: 5px; font-weight: 600; letter-spacing: 1px;">Jam</div>
        </div>
        <div class="countdown-separator" style="font-size: clamp(1.5rem, 4vw, 2.5rem); font-weight: bold; color: var(--text-muted); align-self: center; margin-top: -16px;">:</div>
        <div class="countdown-box" style="background: var(--glass-bg-modal-0_95); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 12px; padding: 12px 14px; min-width: 68px; flex: 0 1 auto; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
          <div class="countdown-value" style="font-size: clamp(1.6rem, 5vw, 2.5rem); font-weight: 800; color: var(--text-main-hex); font-family: 'Courier New', monospace; line-height: 1;">{{ String(countdown.minutes).padStart(2, '0') }}</div>
          <div class="countdown-label" style="font-size: 0.75rem; color: var(--text-sub-hex); text-transform: uppercase; margin-top: 5px; font-weight: 600; letter-spacing: 1px;">Menit</div>
        </div>
        <div class="countdown-separator" style="font-size: clamp(1.5rem, 4vw, 2.5rem); font-weight: bold; color: var(--text-muted); align-self: center; margin-top: -16px;">:</div>
        <div class="countdown-box" style="background: var(--glass-bg-modal-0_95); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 12px; padding: 12px 14px; min-width: 68px; flex: 0 1 auto; box-shadow: 0 10px 25px rgba(0,0,0,0.1);">
          <div class="countdown-value" style="font-size: clamp(1.6rem, 5vw, 2.5rem); font-weight: 800; color: #0284c7; font-family: 'Courier New', monospace; line-height: 1;">{{ String(countdown.seconds).padStart(2, '0') }}</div>
          <div class="countdown-label" style="font-size: 0.75rem; color: var(--text-sub-hex); text-transform: uppercase; margin-top: 5px; font-weight: 600; letter-spacing: 1px;">Detik</div>
        </div>
      </div>
      
      <div class="upcoming-footer" style="display: inline-block; background: rgba(56, 189, 248, 0.1); border: 1px solid rgba(56, 189, 248, 0.2); padding: 10px 25px; border-radius: 20px; position: relative; z-index: 2;">
        <p style="color: var(--text-sub-hex); font-size: 0.9rem; margin: 0;">
          Total Hadiah: <span style="color: #fbbf24; font-weight: bold; font-size: 1.1rem; margin-left: 5px;"><i class="fa-solid fa-trophy"></i> {{ formattedPrize }}</span>
        </p>
      </div>
    </div>
    
    <div v-else-if="!isLoading && !currentEvent" class="empty-event-state card-glass" style="text-align: center; padding: 60px 20px; margin-top: 20px;">
      <i class="fa-solid fa-calendar-xmark" style="font-size: 4rem; color: var(--text-muted); margin-bottom: 20px;"></i>
      <h3 style="color: var(--text-main-hex); font-size: 1.5rem; margin-bottom: 10px;">Belum Ada Event Mingguan</h3>
      <p style="color: var(--text-sub-hex); max-width: 500px; margin: 0 auto;">Saat ini belum ada event mingguan yang aktif. Silakan kembali lagi nanti untuk mengikuti tantangan terbaru!</p>
    </div>
    
    <PremiumModal v-model="showPremiumModal" />
    <IgFollowGateModal v-model="showIgGateModal" @verified="onIgGateVerified" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { EventService } from '../../../services/eventService';
import { useToast } from '../../../composables/useToast';
import { useUserAccount } from '../../../composables/useUserAccount';
import { needsIgFollowGate } from '../../../composables/useIgFollowGate';
import PremiumModal from '../../common/PremiumModal.vue';
import IgFollowGateModal from '../IgFollowGateModal.vue';
import { useEventCountdown } from '../../../composables/useEventCountdown';

const router = useRouter();
const { showToast } = useToast();
const { isPremiumUser, userProfile } = useUserAccount();

const currentEvent = ref(null);
const challenges = ref([]);
const weeklyLeaderboard = ref([]);
const isSubmitting = ref(false);
const showPremiumModal = ref(false);
const showIgGateModal = ref(false);
const pendingTask = ref(null);
const userStatus = ref(null);
const isLoading = ref(true);

const formattedPrize = computed(() => {
  if (!currentEvent.value || !currentEvent.value.prize_pool) return 'Menarik';
  const prize = currentEvent.value.prize_pool;
  if (!isNaN(prize)) {
    return 'Rp ' + Number(prize).toLocaleString('id-ID');
  }
  return prize;
});

const { isEventUpcoming, countdown } = useEventCountdown(currentEvent);

const completedCount = computed(() => challenges.value.filter(c => c.status === 'completed').length);
const totalChallenges = computed(() => challenges.value.length || 1);
const progressPercentage = computed(() => Math.floor((completedCount.value / totalChallenges.value) * 100));

const recordedWeeklyDurationSec = computed(() => {
  if (!currentEvent.value?.id) return null;
  try {
    const durMap = JSON.parse(localStorage.getItem(`weekly_stage_durations_${currentEvent.value.id}`) || '{}');
    const values = Object.values(durMap).map(Number).filter(v => Number.isFinite(v) && v > 0);
    if (values.length > 0) {
      return values.reduce((sum, v) => sum + v, 0);
    }
  } catch {}
  return null;
});

const formattedRecordedDuration = computed(() => {
  const totalSec = recordedWeeklyDurationSec.value;
  if (!totalSec) return '';
  const m = Math.floor(totalSec / 60).toString().padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}m ${s}d (${totalSec} detik)`;
});

const fetchWeeklyData = async () => {
  isLoading.value = true;
  try {
    const res = await EventService.getActiveWeekly();
    if (res.data && res.data.event) {
      currentEvent.value = res.data.event;
      userStatus.value = res.data.user_status;
      
      const backendChallenges = currentEvent.value.challenges || [];
      const backendCompletedIds = (res.data.user_status?.completed_challenges || []).map(String);
      const localCompletedIds = JSON.parse(localStorage.getItem(`weekly_tasks_${currentEvent.value.id}`) || '[]').map(String);
      
      let foundActive = false;
      
      challenges.value = backendChallenges.map((ch, index) => {
        let status = 'locked';
        const hasLessonProgress = Boolean(ch.lesson_id);
        const isCompleted = hasLessonProgress
          ? backendCompletedIds.includes(String(ch.id))
          : localCompletedIds.includes(String(ch.id)) || backendCompletedIds.includes(String(ch.id));
        
        if (isCompleted) {
          status = 'completed';
        } else if (!foundActive) {
          status = 'active';
          foundActive = true;
        }
        
        return {
          id: ch.id,
          title: ch.lesson?.title || ch.custom_task || `Tantangan ${index + 1}`,
          description: ch.custom_task || ch.lesson?.explanation || 'Selesaikan tantangan ini.',
          difficulty: ch.lesson?.difficulty || 'medium',
          status: status
        };
      });
    } else {
      currentEvent.value = null;
      challenges.value = [];
    }
  } catch (error) {
    if (error?.response?.status !== 404) {
      console.error('Failed to load active weekly event', error);
    }
    currentEvent.value = null;
    challenges.value = [];
  } finally {
    isLoading.value = false;
  }
};

const openTask = (task) => {
  if (!isPremiumUser.value) {
    showPremiumModal.value = true;
    return;
  }
  
  if (task.status === 'active') {
    if (needsIgFollowGate(userProfile.value)) {
      pendingTask.value = task;
      showIgGateModal.value = true;
      return;
    }
    navigateToTask(task);
  }
};

const navigateToTask = (task) => {
  showToast('Membuka materi soal...', 'info');
  router.push({
    path: '/workspace',
    query: {
      mode: 'weekly',
      eventId: currentEvent.value.id,
      taskId: task.id,
      stage: task.id // Pass task id as stage for workspace mockup
    }
  });
};

const onIgGateVerified = () => {
  const task = pendingTask.value;
  pendingTask.value = null;
  if (task && task.status === 'active') {
    navigateToTask(task);
  }
};

const fetchWeeklyLeaderboard = async () => {
  try {
    const res = await EventService.getWeeklyLeaderboard();
    weeklyLeaderboard.value = res.data?.data?.leaderboard || [];
  } catch {
    weeklyLeaderboard.value = [];
  }
};

const formatDuration = (sec) => {
  const s = Number(sec || 0);
  if (!s) return '—';
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${String(rem).padStart(2, '0')}d` : `${rem} detik`;
};

const claimWeeklyReward = async () => {
  if (progressPercentage.value < 100) return;
  isSubmitting.value = true;
  try {
    if (currentEvent.value && currentEvent.value.id) {
      const durationSec = recordedWeeklyDurationSec.value;
      const attempts = Math.max(1, parseInt(localStorage.getItem(`weekly_attempts_${currentEvent.value.id}`) || '1', 10) || 1);
      await EventService.submitWeekly(currentEvent.value.id, durationSec, attempts);
      showToast('Selamat! Partisipasi & waktu penyelesaian Anda telah tercatat di Leaderboard Weekly & Top Crafterz.', 'success');
      if (userStatus.value) userStatus.value.is_participated = true;
      fetchWeeklyLeaderboard();
    }
  } catch (error) {
    // TANGKAP ERROR DARI BACKEND
    if (error.response && error.response.status === 403) {
      showToast(error.response.data.message || 'Fitur ini khusus pengguna PRO.', 'error');
    } else {
      showToast('Gagal mengklaim hadiah. Silakan coba lagi.', 'error');
    }
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(() => {
  fetchWeeklyData();
  fetchWeeklyLeaderboard();
});
</script>

<style scoped src="../../../assets/css/components/challenges/ChallengeWeekly.css"></style>

<style scoped src="../../../assets/css/components/challenges/tabs/ChallengeWeekly.css"></style>
