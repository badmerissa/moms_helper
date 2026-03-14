<template>
  <div class="page">
    <div class="container">
      <!-- Already done today -->
      <div v-if="checkin.hasCheckedInToday && !justCompleted" class="checkin-done">
        <div class="done-icon">💜</div>
        <h2>You've already checked in today</h2>
        <p>{{ affirmation }}</p>
        <router-link to="/" class="btn btn-secondary" style="margin-top: 16px;">Back home</router-link>
      </div>

      <!-- Just completed -->
      <div v-else-if="justCompleted" class="checkin-done">
        <div class="done-icon">🌸</div>
        <h2>Thank you for checking in</h2>
        <p>{{ affirmation }}</p>
        <router-link to="/" class="btn btn-primary" style="margin-top: 16px;">Back home</router-link>
      </div>

      <!-- Check-in flow -->
      <div v-else>
        <header class="page-header">
          <h1>Daily check-in</h1>
        </header>

        <!-- Step indicator -->
        <div class="step-indicator">
          <div v-for="i in 3" :key="i" class="step-dot" :class="{ active: step === i, done: step > i }" />
        </div>

        <transition name="slide-up" mode="out-in">
          <!-- Step 1: Mood -->
          <div v-if="step === 1" key="mood" class="step-content">
            <h2>How are you feeling today, {{ firstName }}?</h2>
            <div class="mood-grid" style="margin-top: 20px;">
              <button
                v-for="option in moodOptions"
                :key="option.value"
                class="mood-btn"
                :class="{ selected: mood === option.value }"
                @click="mood = option.value"
              >
                <span class="mood-emoji">{{ option.emoji }}</span>
                <span class="mood-label">{{ option.label }}</span>
              </button>
            </div>
            <button
              class="btn btn-primary"
              style="margin-top: 20px;"
              :disabled="!mood"
              @click="step = 2"
            >
              Continue →
            </button>
          </div>

          <!-- Step 2: Physical nudges -->
          <div v-else-if="step === 2" key="nudges" class="step-content">
            <h2>A few quick things…</h2>
            <p style="margin-bottom: 16px; font-size: 0.9rem;">Gentle yes/no — no pressure either way.</p>

            <div v-if="reminders.hasWaterReminder" class="nudge-card">
              <p class="nudge-question">Had some water today? 💧</p>
              <div class="nudge-actions">
                <button class="nudge-btn yes" :class="{ 'selected-yes': nudgeWater === true }" @click="setNudge('water', true)">Yes ✓</button>
                <button class="nudge-btn no" :class="{ 'selected-no': nudgeWater === false }" @click="setNudge('water', false)">Not yet</button>
              </div>
              <div v-if="nudgeWater === false" class="nudge-response">Go grab a glass — you deserve it 💧</div>
            </div>

            <div v-if="reminders.hasFoodReminder" class="nudge-card">
              <p class="nudge-question">Eaten something? 🍽️</p>
              <div class="nudge-actions">
                <button class="nudge-btn yes" :class="{ 'selected-yes': nudgeFood === true }" @click="setNudge('food', true)">Yes ✓</button>
                <button class="nudge-btn no" :class="{ 'selected-no': nudgeFood === false }" @click="setNudge('food', false)">Not yet</button>
              </div>
              <div v-if="nudgeFood === false" class="nudge-response">Even a biscuit counts. You've got this 🍽️</div>
            </div>

            <div v-if="reminders.hasMedicationReminder" class="nudge-card">
              <p class="nudge-question">Taken {{ medicationLabel }}? 💊</p>
              <div class="nudge-actions">
                <button class="nudge-btn yes" :class="{ 'selected-yes': nudgeMed === true }" @click="setNudge('med', true)">Yes ✓</button>
                <button class="nudge-btn no" :class="{ 'selected-no': nudgeMed === false }" @click="setNudge('med', false)">Not yet</button>
              </div>
              <div v-if="nudgeMed === false" class="nudge-response">No worries — just a reminder 💊</div>
            </div>

            <button class="btn btn-primary" style="margin-top: 16px;" @click="step = 3">
              Continue →
            </button>
          </div>

          <!-- Step 3: Note -->
          <div v-else-if="step === 3" key="note" class="step-content">
            <h2>Anything you want to get off your chest?</h2>
            <p style="margin-bottom: 16px; font-size: 0.875rem;">Completely optional — this is just for you.</p>
            <textarea
              v-model="note"
              class="input"
              placeholder="Today I felt…"
              rows="4"
            />
            <button
              class="btn btn-primary"
              :disabled="checkin.submitting"
              @click="submitCheckIn"
            >
              <span v-if="checkin.submitting">Saving…</span>
              <span v-else>Done 💜</span>
            </button>
            <button class="btn btn-ghost" :disabled="checkin.submitting" @click="submitCheckIn">
              Skip, I'm done
            </button>
          </div>
        </transition>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useCheckInStore } from '@/stores/checkin'
import { useReminderStore } from '@/stores/reminders'

const auth = useAuthStore()
const checkin = useCheckInStore()
const reminders = useReminderStore()

const step = ref(1)
const mood = ref<number | null>(null)
const note = ref('')
const nudgeWater = ref<boolean | null>(null)
const nudgeFood = ref<boolean | null>(null)
const nudgeMed = ref<boolean | null>(null)
const justCompleted = ref(false)

const firstName = computed(() => auth.user?.name?.split(' ')[0] ?? '')

const moodOptions = [
  { value: 1, emoji: '😔', label: 'Struggling' },
  { value: 2, emoji: '😕', label: 'Low' },
  { value: 3, emoji: '😐', label: 'Okay' },
  { value: 4, emoji: '🙂', label: 'Good' },
  { value: 5, emoji: '😊', label: 'Really good' },
]

const affirmations = [
  'You\'re doing a brilliant job.',
  'Every day you show up is enough.',
  'Your baby is lucky to have you.',
  'You\'re stronger than you know.',
  'Taking a moment for yourself matters.',
]
const affirmation = computed(() => affirmations[new Date().getDate() % affirmations.length])

const medicationLabel = computed(() => {
  const med = reminders.reminders.find((r) => r.type === 'medication' && r.active)
  return med?.label ?? 'your medication'
})

function setNudge(type: 'water' | 'food' | 'med', value: boolean) {
  if (type === 'water') nudgeWater.value = value
  else if (type === 'food') nudgeFood.value = value
  else nudgeMed.value = value
}

async function submitCheckIn() {
  if (!mood.value) return
  await checkin.submit(mood.value, note.value.trim() || undefined)
  justCompleted.value = true
}

onMounted(async () => {
  await Promise.all([checkin.load(), reminders.load()])
})
</script>

<style scoped>
.step-content {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.step-content h2 { margin-bottom: 4px; }

.checkin-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 40px 0;
  gap: 12px;
}
.done-icon { font-size: 3.5rem; }
.checkin-done h2 { color: var(--color-text); }
.checkin-done p { font-style: italic; color: var(--color-primary); }
</style>
