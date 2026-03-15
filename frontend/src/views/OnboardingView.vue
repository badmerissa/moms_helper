<template>
  <div class="onboarding-page">
    <div class="onboarding-container">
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
          <p class="step-desc">This helps us work out your postpartum week.</p>
          <input v-model="babyDob" type="date" class="input" :max="todayDate" />
          <button class="btn btn-primary" :disabled="!babyDob" @click="nextStep">
            Continue →
          </button>
        </div>

        <!-- Step 3: Check-in time -->
        <div v-else-if="step === 3" key="step3" class="step-content">
          <p class="step-emoji">🌅</p>
          <h2>When's a good time for your daily check-in?</h2>
          <p class="step-desc">We'll remind you at this time every day.</p>
          <input v-model="checkinTime" type="time" class="input" />
          <button class="btn btn-primary" :disabled="saving" @click="finish">
            <span v-if="saving">Setting up…</span>
            <span v-else>Let's go 💜</span>
          </button>
          <button class="btn btn-ghost" :disabled="saving" @click="finish">
            Skip, use 10am
          </button>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { requestNotificationPermission, scheduleCheckinReminder } from '@/notifications'

const router = useRouter()
const user = useUserStore()

const step = ref(1)
const name = ref('')
const babyDob = ref('')
const checkinTime = ref('10:00')
const saving = ref(false)

const todayDate = computed(() => new Date().toISOString().split('T')[0])

function nextStep() {
  step.value++
}

async function finish() {
  saving.value = true
  try {
    await user.completeOnboarding({
      name: name.value.trim(),
      babyDob: babyDob.value,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      checkinTime: checkinTime.value || '10:00',
    })

    // Ask for notification permission now that user understands the value
    const granted = await requestNotificationPermission()
    if (granted && user.profile) {
      scheduleCheckinReminder(user.profile)
    }

    router.replace('/')
  } finally {
    saving.value = false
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
</style>
