<template>
  <div class="challenge-daily">
    <div class="daily-header">
      <h2>Tantangan Harian <span class="gradient-text">Speedrun</span></h2>
      <p>
        Selesaikan tantangan kode harian secepat mungkin untuk mengumpulkan akumulasi peringkat di Top Crafterz.
        <router-link to="/faq" style="color: #38bdf8; font-weight: 600; text-decoration: none;">Lihat ketentuan hadiah di FAQ &rarr;</router-link>
      </p>
      
      <div class="countdown">
        <span>{{ isCooldownPhase ? 'Tantangan Berikutnya Dimulai Dalam:' : 'Berakhir Dalam:' }}</span>
        <div class="timer" :class="{ 'is-cooldown': isCooldownPhase }">
          <div class="time-box">{{ hours }}<small>JAM</small></div>
          <div class="time-box">{{ minutes }}<small>MENIT</small></div>
          <div class="time-box">{{ seconds }}<small>DETIK</small></div>
        </div>
      </div>
    </div>

    <div class="daily-content">
      <TerminalLoader v-if="isLoadingEvent" label="tantangan hari ini" />

      <div v-else-if="isCooldownPhase" class="daily-cooldown-card card-glass">
        <div class="cooldown-orb" aria-hidden="true">
          <i class="fa-solid fa-hourglass-half"></i>
        </div>
        <h3>Waktu Tantangan Hari Ini Telah Berakhir</h3>
        <p class="cooldown-subtitle">
          Tantangan harian aktif setiap hari pukul <strong>07:00 – 21:00 WIB</strong>.
          <span v-if="upcomingEvent?.title">
            Bersiap untuk tantangan berikutnya: <strong style="color: #38bdf8;">{{ upcomingEvent.title }}</strong>.
          </span>
          <span v-else>
            Siapkan dirimu, tantangan berikutnya akan dibuka otomatis pada pukul 07:00 WIB.
          </span>
        </p>
        <div class="cooldown-mini-timer">
          <span>{{ hours }}</span> : <span>{{ minutes }}</span> : <span>{{ seconds }}</span>
        </div>
      </div>

      <div v-else class="challenge-info card-glass">
        <h3><i class="fa-solid fa-code"></i> {{ currentEvent?.title }}</h3>
        <div class="tags">
          <span class="tag" v-for="tag in getTags(currentEvent)" :key="tag">{{ tag }}</span>
          <span v-if="getDifficultyLabel(currentEvent)" class="tag" :class="getDifficultyClass(currentEvent)">
            {{ getDifficultyLabel(currentEvent) }}
          </span>
        </div>
        <div class="desc" v-html="currentEvent?.description || currentEvent?.description_html"></div>
        
        <div class="action-box" v-if="currentEvent?.title !== 'Tantangan Belum Tersedia'">
          <button class="btn-start" :class="{ 'btn-disabled': isAlreadyPlayedToday }" @click="startChallenge">
            <i class="fa-solid fa-play" v-if="!isAlreadyPlayedToday"></i> 
            <i class="fa-solid fa-lock" v-else></i>
            {{ isAlreadyPlayedToday ? 'Selesai / Kesempatan Habis' : 'Mulai Speedrun Sekarang' }}
          </button>
          <p class="note" v-if="!isAlreadyPlayedToday"><i class="fa-solid fa-circle-info"></i> Waktu akan dihitung mundur segera setelah Anda menekan tombol mulai.</p>
          <p class="note" style="color: #ef4444;" v-else><i class="fa-solid fa-circle-info"></i> Anda sudah menyelesaikan atau kehabisan kesempatan hari ini. Silakan coba lagi besok!</p>
        </div>
        
        <div class="action-box" v-else>
          <button class="btn-start btn-disabled" disabled style="background: var(--bg-alt); color: var(--text-muted); cursor: not-allowed; border: 1px solid var(--glass-border);">
            <i class="fa-solid fa-hourglass-start"></i> Menunggu Tantangan
          </button>
        </div>
      </div>

      <div class="leaderboard-mini card-glass">
        <h3><i class="fa-solid fa-ranking-star"></i> Peringkat Sementara Hari Ini</h3>
        <ul class="ranking-list" v-if="leaderboard.length > 0">
          <li 
            v-for="(item, index) in leaderboard" 
            :key="item.id"
            class="rank-item"
            :class="{ 'first': index === 0, 'second': index === 1, 'third': index === 2 }"
          >
            <div class="rank-num">{{ index + 1 }}</div>
            <img :src="item.user?.avatar || 'https://ui-avatars.com/api/?name=User&background=random'" class="avatar" alt="Avatar"/>
            <div class="user-info">
              <span class="name">{{ item.user?.name || 'Peserta' }}</span>
              <span class="time">{{ formatTime(item.duration_sec) }}</span>
            </div>
          </li>
        </ul>
        <div v-else class="empty-leaderboard">
          <p>Belum ada yang mengumpulkan hari ini.</p>
        </div>
      </div>
    </div>

    <!-- Speedrun Confirmation Modal -->
    <ConfirmModal
      v-model="showConfirmModal"
      type="speedrun"
      badge="Daily Speedrun"
      title="Siap Memulai Speedrun?"
      message="Timer akan langsung berjalan begitu Anda masuk ke ruang kerja tantangan."
      note="Anda memiliki 5 nyawa percobaan. Menutup atau keluar sebelum selesai akan dianggap gugur."
      confirmText="Mulai Sekarang!"
      @confirm="confirmStart"
      @cancel="cancelStart"
    />

    <IgFollowGateModal
      v-model="showIgGateModal"
      @verified="onIgGateVerified"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { EventService } from '../../../services/eventService';
import api from '../../../services/api';
import { useToast } from '../../../composables/useToast';
import { useUserAccount } from '../../../composables/useUserAccount';
import { needsIgFollowGate } from '../../../composables/useIgFollowGate';
import ConfirmModal from '../../common/ConfirmModal.vue';
import IgFollowGateModal from '../IgFollowGateModal.vue';

const router = useRouter();
const { showToast } = useToast();
const { isLoggedIn, userProfile } = useUserAccount();

const hours = ref('00');
const minutes = ref('00');
const seconds = ref('00');
let timerInterval = null;

// API States
const leaderboard = ref([]);
const currentEvent = ref(null);
const upcomingEvent = ref(null);
const isLoadingEvent = ref(true);
const isCooldownPhase = ref(false);

// Computed properties untuk tags dan difficulty
const getTags = (event) => {
  if (!event) return ['JavaScript', 'Algoritma'];
  // Placeholder tags, in a real app these might come from the lesson's tags/category
  return ['JavaScript', 'Algoritma'];
};

const getDifficultyLabel = (event) => {
  if (!event) return '';
  if (event.difficulty) return event.difficulty; // Fallback untuk mock data
  
  if (event.challenges && event.challenges.length > 0 && event.challenges[0].lesson) {
    const diff = event.challenges[0].lesson.difficulty;
    if (diff === 'easy') return 'Mudah';
    if (diff === 'medium') return 'Sedang';
    if (diff === 'hard') return 'Sulit';
    return diff;
  }
  return 'Menengah'; // Default
};

const getDifficultyClass = (event) => {
  const diff = getDifficultyLabel(event);
  if (diff === 'Mudah' || diff === 'easy') return 'diff-mudah';
  if (diff === 'Sedang' || diff === 'medium') return 'diff-sedang';
  return 'diff-sulit';
};

const isAlreadyPlayedToday = computed(() => {
  if (!currentEvent.value) return false;
  if (!isLoggedIn.value) return false; // Not logged in? Can't have played.
  
  // Gunakan status dari backend sebagai sumber kebenaran utama agar localStorage stale tidak mengunci user
  if (userStatus.value !== null && userStatus.value !== undefined) {
    if (userStatus.value.is_played_today && userStatus.value.status === 'approved') return true;
    if (userStatus.value.attempts >= 5) return true; // Kehabisan kesempatan
    return false;
  }
  
  // Fallback lokal hanya jika backend belum mengembalikan userStatus
  const userId = userProfile.value?.id || 'guest';
  const completedDate = localStorage.getItem(`ic_daily_completed_${userId}_${currentEvent.value.id}`);
  if (completedDate === new Date().toDateString()) {
    return true;
  }
  return false;
});

const userStatus = ref(null);

const setUnavailableDailyFallback = () => {
  currentEvent.value = {
    id: 1,
    title: 'Tantangan Belum Tersedia',
    difficulty: 'Sedang',
    description_html: '<p>Tantangan harian belum diatur oleh admin.</p>'
  };
};

const fetchActiveChallenge = async () => {
  isLoadingEvent.value = true;
  try {
    const res = await api.get('/events/daily/active');
    if (res.data && res.data.event) {
      currentEvent.value = res.data.event;
      upcomingEvent.value = null;
      userStatus.value = res.data.user_status;
      isCooldownPhase.value = false;
    } else {
      currentEvent.value = null;
      upcomingEvent.value = res.data?.upcoming_event || null;
      isCooldownPhase.value = true;
      setUnavailableDailyFallback();
    }
  } catch (error) {
    if (error?.response?.status !== 404) {
      console.error('Failed to load active challenge', error);
    }
    isCooldownPhase.value = true;
    setUnavailableDailyFallback();
  } finally {
    isLoadingEvent.value = false;
    updateTimer();
  }
};

const fetchLeaderboard = async () => {
  try {
    const res = await EventService.getDailyLeaderboard();
    if (res.data && res.data.data && res.data.data.leaderboard) {
      leaderboard.value = res.data.data.leaderboard;
    } else {
      leaderboard.value = res.data.data || res.data || [];
    }
  } catch (error) {
    console.warn('Backend API error saat mengambil leaderboard', error);
    leaderboard.value = [];
  }
};

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}.00`;
};

const emit = defineEmits(['require-auth']);

const showConfirmModal = ref(false);
const showIgGateModal = ref(false);

const startChallenge = () => {
  if (!isLoggedIn.value) {
      showToast('Silakan Masuk atau Daftar untuk mengikuti Speedrun Harian!', 'warning');
      emit('require-auth');
      return;
  }
  if (isAlreadyPlayedToday.value) {
      showToast('Anda sudah berpartisipasi hari ini. Coba lagi besok!', 'error');
      return;
  }
  if (needsIgFollowGate(userProfile.value)) {
      showIgGateModal.value = true;
      return;
  }
  showConfirmModal.value = true;
};

const onIgGateVerified = () => {
  showConfirmModal.value = true;
};

const confirmStart = () => {
  showConfirmModal.value = false;
  
  if (!currentEvent.value) return;
  
  // Hapus timer lama agar selalu mulai dari 00:00 saat memulai tantangan baru
  localStorage.removeItem(`speedrun_start_${currentEvent.value.id}`);
  
  // Bersihkan token & submission agar benar-benar dari 0 untuk percobaan hari ini
  const userId = userProfile.value?.id || 'guest';
  localStorage.removeItem(`ic_tokens_${userId}_stage_${currentEvent.value.id}`);
  localStorage.removeItem(`ic_submissions_${userId}_stage_${currentEvent.value.id}`);
  
  showToast('Mempersiapkan Workspace Speedrun...', 'info');
  router.push({
    path: '/workspace',
    query: {
      mode: 'speedrun',
      eventId: currentEvent.value.id,
      stage: currentEvent.value.id
    }
  });
};

const cancelStart = () => {
  showConfirmModal.value = false;
};

const getNextSevenAm = (fromDate) => {
  const next = new Date(fromDate);
  if (next.getHours() >= 7) {
    next.setDate(next.getDate() + 1);
  }
  next.setHours(7, 0, 0, 0);
  return next;
};

const updateTimer = () => {
  const now = new Date();
  let target = null;

  if (!isCooldownPhase.value && currentEvent.value?.end_date) {
    const endDt = new Date(currentEvent.value.end_date);
    if (endDt > now) {
      target = endDt;
    } else {
      isCooldownPhase.value = true;
    }
  }

  if (isCooldownPhase.value || !target) {
    if (upcomingEvent.value?.start_date) {
      const startDt = new Date(upcomingEvent.value.start_date);
      target = startDt > now ? startDt : getNextSevenAm(now);
    } else {
      target = getNextSevenAm(now);
    }
  }

  const diff = Math.max(0, target - now);
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff / 1000 / 60) % 60);
  const s = Math.floor((diff / 1000) % 60);

  hours.value = totalHours.toString().padStart(2, '0');
  minutes.value = m.toString().padStart(2, '0');
  seconds.value = s.toString().padStart(2, '0');
};

onMounted(() => {
  updateTimer();
  timerInterval = setInterval(updateTimer, 1000);
  fetchActiveChallenge();
  fetchLeaderboard();
});

onUnmounted(() => {
  if (timerInterval) clearInterval(timerInterval);
});
</script>

<style scoped src="../../../assets/css/components/challenges/ChallengeDaily.css"></style>
<style scoped>
.daily-cooldown-card {
  text-align: center;
  padding: 40px 24px;
  border-radius: 16px;
  border: 1px solid rgba(56, 189, 248, 0.28);
  background: rgba(15, 23, 42, 0.78);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.cooldown-orb {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(56, 189, 248, 0.14);
  border: 1px solid rgba(56, 189, 248, 0.4);
  color: #38bdf8;
  font-size: 1.6rem;
  animation: cooldown-pulse 2s ease-in-out infinite;
}

.daily-cooldown-card h3 {
  margin: 0;
  font-size: 1.3rem;
  color: #f8fafc;
}

.cooldown-subtitle {
  margin: 0;
  max-width: 520px;
  color: #94a3b8;
  line-height: 1.6;
  font-size: 0.92rem;
}

.cooldown-mini-timer {
  margin-top: 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 1.5rem;
  font-weight: 800;
  color: #38bdf8;
  letter-spacing: 0.06em;
  padding: 8px 18px;
  border-radius: 12px;
  background: rgba(2, 6, 23, 0.65);
  border: 1px solid rgba(56, 189, 248, 0.25);
}

@keyframes cooldown-pulse {
  0%, 100% {
    transform: translateY(0) scale(1);
    box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.25);
  }
  50% {
    transform: translateY(-4px) scale(1.04);
    box-shadow: 0 0 24px 4px rgba(56, 189, 248, 0.22);
  }
}
</style>

<style scoped src="../../../assets/css/components/challenges/tabs/ChallengeDaily.css"></style>
