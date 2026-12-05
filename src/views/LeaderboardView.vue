<template>
  <div class="leaderboard-view">
    <SimpleBackground />
    
    <div class="leaderboard-container">
      <h1 class="page-heading">Leaderboard Coder</h1>
      <LeaderboardTable :is-full-view="true" />
    </div>
  </div>
</template>

<script setup>
import SimpleBackground from '../components/common/SimpleBackground.vue'
import LeaderboardTable from '../components/home/LeaderboardTable.vue'
</script>

<style scoped>
.page-heading { font-size: 1.5rem; margin: 0 0 16px; text-align: center; }
</style>

<style scoped src="../assets/css/views/LeaderboardView.css"></style>
