<template>
  <div class="top-crafterz">
    <div class="tc-header">
      <h2>Leaderboard <span class="gradient-text">Top Crafterz</span></h2>
      <p>
        Peringkat akumulasi seluruh tantangan berdasarkan konsistensi jumlah tantangan lolos dan total waktu tercepat.
        Hadiah Bulanan: <strong>#1 50.000 iCoinZ</strong> &middot; <strong>#2 35.000 iCoinZ</strong> &middot; <strong>#3 20.000 iCoinZ</strong>.
        <span class="tc-weight-note">Bobot Poin: <strong>1x Weekly = 3x Daily</strong> (300 pts vs 100 pts).</span>
        <router-link to="/faq" class="tc-faq-link">Lihat aturan hadiah di FAQ &rarr;</router-link>
      </p>

      <div class="tc-period-tabs" role="tablist" aria-label="Filter periode Top Crafterz">
        <button
          v-for="opt in PERIOD_OPTIONS"
          :key="opt.id"
          type="button"
          role="tab"
          :aria-selected="period === opt.id"
          class="tc-period-btn"
          :class="{ active: period === opt.id }"
          @click="changePeriod(opt.id)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <div v-if="isLoading" class="tc-loading">
      <i class="fa-solid fa-circle-notch fa-spin"></i> Memuat akumulasi Top Crafterz...
    </div>

    <template v-else>
      <!-- Posisi Kamu -->
      <div v-if="myRank" class="tc-my-rank card-glass">
        <div class="tc-my-left">
          <span class="tc-my-label">Posisi Kamu Saat Ini</span>
          <strong>#{{ myRank.rank }} &middot; {{ myRank.user?.name }}</strong>
        </div>
        <div class="tc-my-metrics">
          <span><strong>{{ myRank.total_completed }}</strong> Tantangan</span>
          <span><strong>{{ formatDuration(myRank.total_duration_sec) }}</strong></span>
          <span class="tc-points-pill">{{ formatNumber(myRank.crafterz_points) }} pts</span>
        </div>
      </div>

      <!-- Top 3 Podium -->
      <div v-if="podiumList.length > 0" class="tc-podium-grid">
        <div
          v-for="item in podiumList"
          :key="item.user.id"
          class="tc-podium-card card-glass"
          :class="`rank-${item.rank}`"
        >
          <div class="tc-podium-rank">#{{ item.rank }}</div>
          <img
            :src="item.user.avatar || fallbackAvatar(item.user.name)"
            :alt="item.user.name"
            class="tc-podium-avatar"
          />
          <h3 class="tc-podium-name">{{ item.user.name }}</h3>
          <div class="tc-podium-stats">
            <span class="tc-stat-main">{{ item.total_completed }} Tantangan Lolos</span>
            <span class="tc-stat-sub">
              Daily {{ item.daily_completed }} &middot; Weekly {{ item.weekly_completed }} &middot; <strong>{{ formatNumber(item.crafterz_points) }} pts</strong>
            </span>
            <span class="tc-stat-time">
              <i class="fa-regular fa-clock"></i> {{ formatDuration(item.total_duration_sec) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Tabel Lengkap -->
      <div v-if="leaderboard.length > 0" class="tc-table-card card-glass">
        <div class="tc-table-scroll">
          <table class="tc-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Crafter</th>
                <th>Daily</th>
                <th>Weekly</th>
                <th>Total Lolos</th>
                <th>Poin (1W=3D)</th>
                <th>Total Waktu</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in leaderboard"
                :key="item.user.id"
                :class="{ 'is-me': myRank && myRank.user?.id === item.user.id }"
              >
                <td class="tc-col-rank">#{{ item.rank }}</td>
                <td>
                  <div class="tc-user-cell">
                    <img
                      :src="item.user.avatar || fallbackAvatar(item.user.name)"
                      :alt="item.user.name"
                      class="tc-row-avatar"
                    />
                    <span class="tc-row-name">{{ item.user.name }}</span>
                    <span v-if="item.user.is_premium" class="tc-pro-tag">PRO</span>
                  </div>
                </td>
                <td>{{ item.daily_completed }}</td>
                <td>{{ item.weekly_completed }}</td>
                <td><strong>{{ item.total_completed }}</strong></td>
                <td><span class="tc-points-pill">{{ formatNumber(item.crafterz_points) }} pts</span></td>
                <td class="tc-col-time">{{ formatDuration(item.total_duration_sec) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else class="tc-empty card-glass">
        <i class="fa-solid fa-trophy"></i>
        <h3>Belum Ada Akumulasi Pemenang</h3>
        <p>Selesaikan Tantangan Harian atau Mingguan untuk masuk ke daftar Top Crafterz!</p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { EventService } from '../../../services/eventService'

const PERIOD_OPTIONS = [
  { id: 'all', label: 'Semua Waktu' },
  { id: 'monthly', label: 'Bulan Ini' },
  { id: 'weekly', label: 'Minggu Ini' },
]

const period = ref('all')
const isLoading = ref(true)
const leaderboard = ref([])
const myRank = ref(null)

const podiumList = computed(() => leaderboard.value.slice(0, 3))

function fallbackAvatar(name) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=0f172a&color=38bdf8`
}

function formatNumber(val) {
  return Number(val || 0).toLocaleString('id-ID')
}

function formatDuration(sec) {
  const total = Number(sec || 0)
  if (total <= 0) return '-'
  const m = Math.floor(total / 60)
  const s = total % 60
  return m > 0 ? `${m}m ${s}d` : `${s} detik`
}

async function fetchLeaderboard() {
  isLoading.value = true
  try {
    const res = await EventService.getTopCrafterz(period.value)
    const data = res.data?.data || {}
    leaderboard.value = Array.isArray(data.leaderboard) ? data.leaderboard : []
    myRank.value = data.my_rank || null
  } catch (err) {
    console.error('Failed to load Top Crafterz leaderboard', err)
    leaderboard.value = []
    myRank.value = null
  } finally {
    isLoading.value = false
  }
}

function changePeriod(nextPeriod) {
  if (period.value === nextPeriod) return
  period.value = nextPeriod
  fetchLeaderboard()
}

onMounted(fetchLeaderboard)
</script>

<style scoped>
.top-crafterz {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.tc-header {
  text-align: center;
  max-width: 780px;
  margin: 0 auto;
}

.tc-faq-link {
  color: #38bdf8;
  font-weight: 600;
  text-decoration: none;
  margin-left: 4px;
  white-space: nowrap;
}

.tc-faq-link:hover {
  text-decoration: underline;
}

.tc-header h2 {
  font-size: 2rem;
  margin: 0 0 10px;
}

.tc-header p {
  color: #94a3b8;
  line-height: 1.6;
  margin: 0 0 16px;
}

.tc-rules-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-bottom: 18px;
}

.tc-rule-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.75);
  border: 1px solid rgba(56, 189, 248, 0.25);
  color: #cbd5e1;
}

.tc-period-tabs {
  display: inline-flex;
  gap: 6px;
  padding: 4px;
  border-radius: 12px;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.18);
}

.tc-period-btn {
  padding: 7px 14px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.tc-period-btn.active {
  background: linear-gradient(135deg, #0284c7, #2563eb);
  color: #ffffff;
}

.tc-loading {
  text-align: center;
  padding: 40px 16px;
  color: #94a3b8;
}

.tc-my-rank {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 14px;
  border: 1px solid rgba(56, 189, 248, 0.4);
  background: rgba(14, 165, 233, 0.1);
}

.tc-my-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.tc-my-label {
  font-size: 0.74rem;
  color: #38bdf8;
  font-weight: 700;
  text-transform: uppercase;
}

.tc-my-metrics {
  display: flex;
  align-items: center;
  gap: 14px;
  font-size: 0.88rem;
  color: #e2e8f0;
}

.tc-points-pill {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.16);
  border: 1px solid rgba(16, 185, 129, 0.35);
  color: #34d399;
  font-weight: 700;
}

.tc-podium-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.tc-podium-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 20px 16px;
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.18);
  background: rgba(15, 23, 42, 0.78);
}

.tc-podium-card.rank-1 {
  border-color: rgba(250, 204, 21, 0.5);
  box-shadow: 0 12px 32px rgba(250, 204, 21, 0.12);
}

.tc-podium-card.rank-2 {
  border-color: rgba(148, 163, 184, 0.45);
}

.tc-podium-card.rank-3 {
  border-color: rgba(251, 146, 60, 0.45);
}

.tc-podium-rank {
  position: absolute;
  top: 12px;
  left: 14px;
  font-weight: 800;
  font-size: 0.9rem;
  color: #fde047;
}

.tc-podium-avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid rgba(56, 189, 248, 0.45);
  margin-bottom: 10px;
}

.tc-podium-name {
  margin: 0 0 6px;
  font-size: 1rem;
  color: #f8fafc;
}

.tc-podium-stats {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.8rem;
  color: #94a3b8;
}

.tc-stat-main {
  color: #34d399;
  font-weight: 700;
  font-size: 0.88rem;
}

.tc-table-card {
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(15, 23, 42, 0.72);
  overflow: hidden;
}

.tc-table-scroll {
  overflow-x: auto;
}

.tc-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.88rem;
}

.tc-table th {
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.95);
  color: #94a3b8;
  font-weight: 700;
  font-size: 0.76rem;
  text-transform: uppercase;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.tc-table td {
  padding: 12px 16px;
  color: #e2e8f0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08);
}

.tc-table tr.is-me {
  background: rgba(56, 189, 248, 0.1);
}

.tc-col-rank {
  font-weight: 800;
  color: #38bdf8;
}

.tc-user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.tc-row-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
}

.tc-row-name {
  font-weight: 600;
}

.tc-pro-tag {
  font-size: 0.66rem;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(250, 204, 21, 0.14);
  color: #fde047;
  border: 1px solid rgba(250, 204, 21, 0.35);
}

.tc-col-time {
  color: #94a3b8;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.tc-empty {
  text-align: center;
  padding: 44px 20px;
  border-radius: 16px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  color: #94a3b8;
}

.tc-empty i {
  font-size: 2.2rem;
  color: #fde047;
  margin-bottom: 10px;
}

@media (max-width: 768px) {
  .tc-podium-grid {
    grid-template-columns: 1fr;
  }
}
</style>
