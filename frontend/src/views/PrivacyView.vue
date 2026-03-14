<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <h1>Privacy Policy</h1>
      </header>
      <div class="card">
        <p style="margin-bottom: 16px;">
          This page will contain the full privacy policy before public launch.
        </p>
        <p style="margin-bottom: 16px;">
          <strong>Key points:</strong>
        </p>
        <ul style="padding-left: 20px; color: var(--color-text-muted); line-height: 2;">
          <li>Your mood history and notes are stored securely and never shared or sold.</li>
          <li>We do not use third-party analytics or tracking.</li>
          <li>You can delete all your data at any time from Settings.</li>
          <li>This app complies with the Australian Privacy Act.</li>
        </ul>
        <router-link v-if="isLoggedIn" to="/" class="btn btn-secondary" style="margin-top: 24px;">
          Back to app
        </router-link>
        <router-link v-else to="/login" class="btn btn-secondary" style="margin-top: 24px;">
          Sign in
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const isLoggedIn = computed(() => auth.isLoggedIn)
</script>
