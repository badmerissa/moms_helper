<template>
  <div class="onboarding-page">
    <div class="onboarding-container">
      <!-- Step indicator -->
      <div class="step-indicator">
        <div v-for="i in 3" :key="i" class="step-dot" :class="{ active: step === i, done: step > i }" />
      </div>

      <transition name="slide-up" mode="out-in">
        <!-- Step 1: Name -->
        <div v-if="step === 1" key="step1" class="step-content">
          <p class="step-emoji">👋</p>
          <h2>What's your name?</h2>
          <p class="step-desc">Just your first name is fine.</p>
          <input
            v-model="name"
            type="text"
            class="input"
            placeholder="Sarah"
            autocomplete="given-name"
            @keyup.enter="name.trim() && nextStep()"
          />
          <button class="btn btn-primary" :disabled="!name.trim()" @click="nextStep">
            Continue →
          </button>
        </div>

        <!-- Step 2: Baby DOB -->
        <div v-else-if="step === 2" key="step2" class="step-content">
          <p class="step-emoji">🍼</p>
          <h2>When was your baby born?</h2>
          <p class="step-desc">This helps us calculate your postpartum week.</p>
          <input
            v-model="babyDob"
            type="date"
            class="input"
            :max="todayDate"
          />
          <button class="btn btn-primary" :disabled="!babyDob" @click="nextStep">
            Continue →
          </button>
        </div>

        <!-- Step 3: Check-in time -->
        <div v-else-if="step === 3" key="step3" class="step-content">
          <p class="step-emoji">🌅</p>
          <h2>When's a good time for your daily check-in?</h2>
          <p class="step-desc">We'll send you a gentle reminder at this time every day.</p>
          <input
            v-model="checkinTime"
            type="time"
            class="input"
          />
          <button class="btn btn-primary" :disabled="loading" @click="completeOnboarding">
            <span v-if="loading">Setting up…</span>
            <span v-else>Let's go 💜</span>
          </button>
          <button class="btn btn-ghost" @click="completeOnboarding">
            Skip, use 10am
          </button>
        </div>
      </transition>

      <p v-if="error" class="onboard-error">{{ error }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/api'
import { registerPushSubscription } from '@/push'

const auth = useAuthStore()
const router = useRouter()

const step = ref(1)
const name = ref('')
const babyDob = ref('')
const checkinTime = ref('10:00')
const loading = ref(false)
const error = ref('')

const todayDate = computed(() => new Date().toISOString().split('T')[0])

function nextStep() {
  if (step.value < 3) step.value++
}

async function completeOnboarding() {
  loading.value = true
  error.value = ''
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const user = await api.users.onboard({
      name: name.value.trim(),
      baby_dob: babyDob.value,
      timezone,
      checkin_time: checkinTime.value || '10:00',
    })
    auth.setUser(user)

    // Request push permission after explaining why
    await registerPushSubscription()

    router.replace('/')
  } catch (err) {
    error.value = 'Something went wrong. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.onboarding-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(160deg, #faf5ff 0%, #ede9fe 100%);
  padding: 24px 16px;
}

.onboarding-container {
  width: 100%;
  max-width: 360px;
}

.step-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  text-align: center;
}

.step-emoji { font-size: 3rem; }
.step-content h2 { font-size: 1.4rem; }
.step-desc { color: var(--color-text-muted); margin: -4px 0 4px; }

.onboard-error { color: var(--color-danger); font-size: 0.875rem; text-align: center; margin-top: 8px; }
</style>
