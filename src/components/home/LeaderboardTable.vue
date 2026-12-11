<template>
  <section
    :class="{ reveal: !isFullView }"
    id="leaderboard"
    class="ic-leaderboard-section"
    style="scroll-margin-top: 100px; padding: 20px 0; width: 100%"
  >
    <div
      class="dash-leaderboard"
      :class="{ 'preview-mode': !isFullView }"
      style="max-width: 1200px; margin: 0 auto; padding: 0 20px"
    >
      <!-- Cyberpunk Header -->
      <div class="lb-header-section" style="margin-bottom: 50px">
        <div class="cyber-glitch-bg"></div>
        <component :is="isFullView ? 'h1' : 'h2'" class="title-main" data-text="Top CoderZ">
          Top <span class="gradient-text">CoderZ</span>
        </component>
        <p class="subtitle">
          Arena Kompetisi iC GameZ - Buktikan Siapa Yang Paling Kuat!
        </p>
        
        <!-- Tab Selector -->
        <div class="cyber-tabs" v-if="isFullView">
          <button class="cyber-tab" :class="{ active: activeTab === 'monthly' }" @click="activeTab = 'monthly'">
            <i class="fa-solid fa-calendar-alt"></i> Bulan Ini
          </button>
          <button class="cyber-tab" :class="{ active: activeTab === 'all-time' }" @click="activeTab = 'all-time'">
            <i class="fa-solid fa-globe"></i> Sepanjang Masa
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <TerminalLoader v-if="isLoading" label="peringkat" />

      <template v-else>
        <!-- The Cyber Podium -->
        <div class="cyber-podium-container" v-if="isFullView && currentRanking.length > 0">
          <div class="cyber-podium">
            <!-- 2nd Place -->
            <div class="podium-card-cyber p-second">
              <div class="podium-crown-cyber">
                <CyberCrown :rank="2" :size="95" />
              </div>
              <div class="podium-avatar-wrapper plan-badge-wrapper">
                <CyberBorder 
                  class="cyber-border-leaderboard"
                  :tierId="getUserBorderId(topUsers[1])"
                  :accountBadge="getUserBadgeStatus(topUsers[1])"
                  :avatarUrl="topUsers[1].avatar_url || 'https://ui-avatars.com/api/?name=' + topUsers[1].name + '&background=random'"
                  :imageUrl="topUsers[1].active_border_url"
                />
              </div>
              <div class="cyber-podium-info">
                <h4>{{ topUsers[1].username ? topUsers[1].username + '#' + topUsers[1].tag_id : topUsers[1].name }}</h4>
                <div style="display: flex; gap: 8px; justify-content: center; align-items: center; margin-bottom: 8px;">
                  <div class="xp-glitch" style="margin: 0;">{{ topUsers[1].xp.toLocaleString() }} XP</div>
                  <span v-if="!topUsers[1].isPlaceholder && topUsers[1].level" class="ct-badge-level" :class="getLevelBadgeClass(topUsers[1])">Lvl {{ topUsers[1].level }}</span>
                </div>
                <button v-if="topUsers[1].slug" @click="$router.push('/coderz/' + topUsers[1].slug)" class="visit-btn" style="display: block; width: fit-content; margin: 0 auto;">Visit</button>
              </div>
            </div>

            <!-- 1st Place -->
            <div class="podium-card-cyber p-first">
              <div class="podium-crown-cyber rank-1">
                <CyberCrown :rank="1" :size="125" />
              </div>
              <div class="podium-avatar-wrapper big-avatar plan-badge-wrapper">
                <CyberBorder 
                  class="cyber-border-leaderboard"
                  :tierId="getUserBorderId(topUsers[0])"
                  :accountBadge="getUserBadgeStatus(topUsers[0])"
                  :avatarUrl="topUsers[0].avatar_url || 'https://ui-avatars.com/api/?name=' + topUsers[0].name + '&background=random'"
                  :imageUrl="topUsers[0].active_border_url"
                />
              </div>
              <div class="cyber-podium-info">
                <h4>{{ topUsers[0].username ? topUsers[0].username + '#' + topUsers[0].tag_id : topUsers[0].name }}</h4>
                <div style="display: flex; gap: 8px; justify-content: center; align-items: center; margin-bottom: 8px;">
                  <div class="xp-glitch gold-text" style="margin: 0;">{{ topUsers[0].xp.toLocaleString() }} XP</div>
                  <span v-if="!topUsers[0].isPlaceholder && topUsers[0].level" class="ct-badge-level" :class="getLevelBadgeClass(topUsers[0])">Lvl {{ topUsers[0].level }}</span>
                </div>
                <button v-if="topUsers[0].slug" @click="$router.push('/coderz/' + topUsers[0].slug)" class="visit-btn" style="display: block; width: fit-content; margin: 0 auto;">Visit</button>
              </div>
            </div>

            <!-- 3rd Place -->
            <div class="podium-card-cyber p-third">
              <div class="podium-crown-cyber">
                <CyberCrown :rank="3" :size="95" />
              </div>
              <div class="podium-avatar-wrapper plan-badge-wrapper">
                <CyberBorder 
                  class="cyber-border-leaderboard"
                  :tierId="getUserBorderId(topUsers[2])"
                  :accountBadge="getUserBadgeStatus(topUsers[2])"
                  :avatarUrl="topUsers[2].avatar_url || 'https://ui-avatars.com/api/?name=' + topUsers[2].name + '&background=random'"
                  :imageUrl="topUsers[2].active_border_url"
                />
              </div>
              <div class="cyber-podium-info">
                <h4>{{ topUsers[2].username ? topUsers[2].username + '#' + topUsers[2].tag_id : topUsers[2].name }}</h4>
                <div style="display: flex; gap: 8px; justify-content: center; align-items: center; margin-bottom: 8px;">
                  <div class="xp-glitch" style="margin: 0;">{{ topUsers[2].xp.toLocaleString() }} XP</div>
                  <span v-if="!topUsers[2].isPlaceholder && topUsers[2].level" class="ct-badge-level" :class="getLevelBadgeClass(topUsers[2])">Lvl {{ topUsers[2].level }}</span>
                </div>
                <button v-if="topUsers[2].slug" @click="$router.push('/coderz/' + topUsers[2].slug)" class="visit-btn" style="display: block; width: fit-content; margin: 0 auto;">Visit</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Your Rank HUD -->
        <div class="your-rank-hud" v-if="isFullView && isLoggedIn">
          <div class="hud-side">
            <span class="hud-label">XP ANDA SAAT INI</span>
            <span class="hud-value"><CyberEnergy :pkgId="1" :isAnimated="false" /> {{ Number(activeTab === 'monthly' ? myXpMonthly : myXpGlobal).toLocaleString('id-ID') }} XP</span>
          </div>
          <div class="hud-center">
            STATUS PERINGKAT <br />
            <span class="hud-highlight">{{ activeTab === 'monthly' ? 'BULAN INI' : 'GLOBAL' }}</span>
          </div>
          <div class="hud-side right">
            <span class="hud-label">POSISI SAAT INI</span>
            <span class="hud-value text-pink">#{{ activeTab === 'monthly' ? myRankMonthly : myRankGlobal }}</span>
          </div>
        </div>

        <!-- Cyber Table List -->
        <div class="cyber-table-container">
          <div class="cyber-table-header">
            <div class="ct-col ct-rank">#</div>
            <div class="ct-col ct-user">CODERZ</div>
            <div class="ct-col ct-stats" style="flex: 1; justify-content: flex-end;">STATISTIK & AKSI</div>
          </div>
          <div class="cyber-table-body">
            <div
              v-for="user in tableUsers"
              :key="user.id || user.rank"
              class="cyber-table-row"
              :class="{ 'top-3-row': user.rank <= 3 && isFullView }"
            >
              <div class="ct-col ct-rank">
                <span class="cyber-rank-num" :class="'r-' + user.rank">{{ user.rank }}</span>
              </div>
              <div class="ct-col ct-user">
                <div class="ct-avatar plan-badge-wrapper">
                  <CyberBorder 
                    class="cyber-border-leaderboard"
                    :tierId="getUserBorderId(user)"
                    :accountBadge="getUserBadgeStatus(user)"
                    :avatarUrl="user.avatar_url || 'https://ui-avatars.com/api/?name=' + user.name + '&background=random'"
                    :imageUrl="user.active_border_url"
                  />
                </div>
                <span class="ct-name">{{ user.username ? user.username + '#' + user.tag_id : user.name }}</span>
              </div>
              <div class="ct-col ct-stats" style="flex: 1; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; justify-content: center;">
                <div style="display: flex; gap: 10px; align-items: center;">
                  <span class="xp-text">{{ user.xp.toLocaleString() }} XP</span>
                  <span class="ct-badge-level" :class="getLevelBadgeClass(user)">Lvl {{ user.level }}</span>
                </div>
                <button v-if="user.slug" @click="$router.push('/coderz/' + user.slug)" class="visit-btn-small">Kunjungi Profil</button>
              </div>
            </div>
          </div>
        </div>

      </template>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useUserAccount } from "../../composables/useUserAccount";
import CyberBorder from '../ui/CyberBorder.vue';
import CyberCrown from '../ui/CyberCrown.vue';
import api from '../../services/api';

const getUserBadgeStatus = (user) => {
  if (user?.current_plan === 'lifetime') return 'LIFETIME';
  if (user?.current_plan === 'expert') return 'EXPERT';
  if (user?.current_plan === 'pro' || user?.is_premium) return 'PRO';
  return 'FREE';
};

const getLevelBadgeClass = (user) => {
  const status = getUserBadgeStatus(user);
  if (status === 'EXPERT' || status === 'LIFETIME') return 'badge-expert';
  if (status === 'PRO') return 'badge-pro';
  return '';
};

const getUserBorderId = (user) => {
  if (user?.active_border_id) return user.active_border_id;
  if (user?.current_plan === 'expert' || user?.current_plan === 'lifetime') return 'D_EXPERT';
  if (user?.current_plan === 'pro' || user?.is_premium) return 'D_PRO';
  return 'D_FREE';
};

const props = defineProps({
  isFullView: {
    type: Boolean,
    default: false,
  },
});

const { isLoggedIn } = useUserAccount();

const LB_CACHE_KEY = 'ic_leaderboard_cache_v1';
function readCachedLeaderboard() {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(LB_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const initialLbCache = readCachedLeaderboard();
const monthlyRanking = ref(initialLbCache?.monthly || []);
const allTimeRanking = ref(initialLbCache?.allTime || []);
const myRankMonthly = ref(initialLbCache?.myRankMonthly || "—");
const myRankGlobal = ref(initialLbCache?.myRankGlobal || "—");
const myXpMonthly = ref(Number(initialLbCache?.myXpMonthly ?? 0));
const myXpGlobal = ref(Number(initialLbCache?.myXpGlobal ?? 0));
const isLoading = ref(!initialLbCache);
const activeTab = ref('monthly');

const currentRanking = computed(() => {
  return activeTab.value === 'monthly' ? monthlyRanking.value : allTimeRanking.value;
});

const topUsers = computed(() => {
  const users = currentRanking.value.filter(u => Number(u.xp) > 0).slice(0, 3);
  while (users.length < 3) {
    users.push({ name: "Belum Ada Progress", xp: 0, avatar_url: null, level: 0, isPlaceholder: true });
  }
  return users;
});

const tableUsers = computed(() => {
  const validUsers = currentRanking.value.filter(u => Number(u.xp) > 0);
  if (props.isFullView) {
    return validUsers.slice(3, 13).map((user, index) => ({
      ...user,
      rank: index + 4
    }));
  }
  return allTimeRanking.value.filter(u => Number(u.xp) > 0).slice(0, 5).map((user, index) => ({
    ...user,
    rank: index + 1
  }));
});

const fetchLeaderboard = async () => {
  try {
    if (monthlyRanking.value.length === 0 && allTimeRanking.value.length === 0) {
      isLoading.value = true;
    }

    const myRankPromise = isLoggedIn.value
      ? api.get("/leaderboard/my-rank").catch(() => null)
      : Promise.resolve(null);

    const [monthlyRes, allTimeRes, myRankRes] = await Promise.all([
      api.get("/leaderboard/monthly"),
      api.get("/leaderboard/all-time"),
      myRankPromise,
    ]);

    monthlyRanking.value = (
      Array.isArray(monthlyRes.data.data) ? monthlyRes.data.data : []
    )
      .map((u) => ({ ...u, xp: Number(u.monthly_xp ?? u.xp ?? 0) }))
      .filter((u) => u.xp > 0);
    allTimeRanking.value = (
      Array.isArray(allTimeRes.data.data) ? allTimeRes.data.data : []
    )
      .map((u) => ({ ...u, xp: Number(u.xp || 0) }))
      .filter((u) => u.xp > 0);

    if (myRankRes?.data?.data) {
      const rankData = myRankRes.data.data;
      myRankMonthly.value = rankData.monthly_rank || "—";
      myRankGlobal.value = rankData.all_time_rank || "—";
      myXpMonthly.value = Number(rankData.monthly_xp ?? 0);
      myXpGlobal.value = Number(rankData.all_time_xp ?? rankData.xp ?? 0);
    }

    try {
      sessionStorage.setItem(LB_CACHE_KEY, JSON.stringify({
        monthly: monthlyRanking.value,
        allTime: allTimeRanking.value,
        myRankMonthly: myRankMonthly.value,
        myRankGlobal: myRankGlobal.value,
        myXpMonthly: myXpMonthly.value,
        myXpGlobal: myXpGlobal.value,
      }));
    } catch {}
  } catch (error) {
    console.error("Failed to load leaderboard", error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchLeaderboard();
});

const getRankClass = (index) => {
  if (index === 0) return "row-gold";
  if (index === 1) return "row-silver";
  if (index === 2) return "row-bronze";
  return "row-normal";
};
</script>

<style src="../../assets/css/components/LeaderboardTable.css" scoped></style>
