<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="auth-logo">🌸</div>
      <h1 class="auth-title">Moms Helper</h1>
      <p class="auth-subtitle">The one place that checks in on <em>you</em>.</p>

      <transition name="fade" mode="out-in">
        <div v-if="!sent" key="form" class="auth-form">
          <div class="input-group">
            <label class="input-label" for="email">Your email address</label>
            <input
              id="email"
              v-model="email"
              type="email"
              class="input"
              placeholder="you@example.com"
              autocomplete="email"
              inputmode="email"
              @keyup.enter="submit"
            />
          </div>
          <button
            class="btn btn-primary"
            :disabled="loading || !email.trim()"
            @click="submit"
          >
            <span v-if="loading">Sending…</span>
            <span v-else>Send my sign-in link</span>
          </button>
          <p v-if="error" class="auth-error">{{ error }}</p>
        </div>

        <div v-else key="sent" class="auth-sent">
          <div class="auth-sent-icon">📬</div>
          <h2>Check your inbox</h2>
          <p>We've sent a sign-in link to <strong>{{ email }}</strong>. It expires in 15 minutes.</p>
          <button class="btn btn-ghost" @click="sent = false">Use a different email</button>
        </div>
      </transition>

      <a href="/privacy" class="auth-privacy">Privacy policy</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { ApiError } from '@/api'

const auth = useAuthStore()
const email = ref('')
const loading = ref(false)
const sent = ref(false)
const error = ref('')

async function submit() {
  if (!email.value.trim()) return
  loading.value = true
  error.value = ''
  try {
    await auth.requestMagicLink(email.value.trim().toLowerCase())
    sent.value = true
  } catch (err) {
    if (err instanceof ApiError) {
      error.value = err.message
    } else {
      error.value = 'Something went wrong. Please try again.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(160deg, #faf5ff 0%, #ede9fe 100%);
  padding: 24px 16px;
}

.auth-container {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0;
}

.auth-logo { font-size: 3rem; margin-bottom: 12px; }
.auth-title { font-size: 1.75rem; color: var(--color-primary); margin-bottom: 8px; text-align: center; }
.auth-subtitle { color: var(--color-text-muted); margin-bottom: 32px; text-align: center; font-size: 1rem; }

.auth-form, .auth-sent {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.auth-sent { align-items: center; text-align: center; }
.auth-sent-icon { font-size: 3rem; }
.auth-sent h2 { color: var(--color-text); }
.auth-sent p { color: var(--color-text-muted); }

.auth-error { color: var(--color-danger); font-size: 0.875rem; text-align: center; }

.auth-privacy {
  margin-top: 32px;
  font-size: 0.75rem;
  color: var(--color-text-muted);
  text-decoration: underline;
}
</style>
