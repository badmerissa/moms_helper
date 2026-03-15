<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <h1>Settings ⚙️</h1>
      </header>

      <!-- Profile -->
      <section class="section">
        <p class="section-title">Profile</p>
        <div class="card">
          <div class="settings-row">
            <div><div class="settings-row-label">Name</div><div class="settings-row-sub">{{ profile?.name }}</div></div>
            <button class="edit-btn" @click="openEdit('name', profile?.name ?? '')">Edit</button>
          </div>
          <div class="settings-row">
            <div><div class="settings-row-label">Baby's birthday</div><div class="settings-row-sub">{{ formatDate(profile?.babyDob) }}</div></div>
            <button class="edit-btn" @click="openEdit('babyDob', profile?.babyDob ?? '')">Edit</button>
          </div>
          <div class="settings-row">
            <div><div class="settings-row-label">Timezone</div><div class="settings-row-sub">{{ profile?.timezone }}</div></div>
            <button class="edit-btn" @click="openEdit('timezone', profile?.timezone ?? '')">Edit</button>
          </div>
        </div>
      </section>

      <!-- Notifications -->
      <section class="section">
        <p class="section-title">Notifications</p>
        <div class="card">
          <div class="settings-row">
            <div><div class="settings-row-label">Daily check-in time</div><div class="settings-row-sub">{{ profile?.checkinTime }}</div></div>
            <button class="edit-btn" @click="openEdit('checkinTime', profile?.checkinTime ?? '10:00')">Edit</button>
          </div>
          <div class="settings-row">
            <div><div class="settings-row-label">Quiet hours</div><div class="settings-row-sub">{{ profile?.quietStart }} – {{ profile?.quietEnd }}</div></div>
            <button class="edit-btn" @click="editingQuietHours = true">Edit</button>
          </div>
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Notifications</div>
              <div class="settings-row-sub">{{ notifStatus }}</div>
            </div>
            <button v-if="canEnableNotifs" class="edit-btn" @click="enableNotifs">Enable</button>
          </div>
        </div>
      </section>

      <!-- Reminders -->
      <section class="section">
        <p class="section-title">Reminders</p>
        <div class="card" style="padding: 0 16px;">
          <div v-for="r in reminders.reminders" :key="r.id" class="settings-row">
            <div style="flex:1">
              <div class="settings-row-label">{{ reminderIcon(r.type) }} {{ r.label }}</div>
              <div class="settings-row-sub">{{ r.time }}</div>
            </div>
            <label class="switch">
              <input
                type="checkbox"
                :checked="r.active"
                @change="toggleReminder(r.id, ($event.target as HTMLInputElement).checked)"
              />
              <span class="switch-slider" />
            </label>
            <button class="edit-btn" style="margin-left: 8px;" @click="editingReminder = r">✏️</button>
          </div>
        </div>
      </section>

      <!-- Appointments link -->
      <section class="section">
        <p class="section-title">Appointments</p>
        <div class="card" style="padding: 0 16px;">
          <router-link to="/settings/appointments" class="settings-row" style="text-decoration:none;color:inherit;">
            <div class="settings-row-label">Manage appointments</div>
            <span style="color:var(--color-text-muted)">→</span>
          </router-link>
        </div>
      </section>

      <!-- Optional sign-in (v2 placeholder) -->
      <section class="section">
        <p class="section-title">Cloud backup</p>
        <div class="card">
          <p style="font-size: 0.875rem; margin-bottom: 12px;">
            Your data lives on this device. Sign in to back it up and access it across devices — coming soon.
          </p>
          <button class="btn btn-secondary" disabled style="opacity: 0.5; cursor: not-allowed;">
            Sign in (coming soon)
          </button>
        </div>
      </section>

      <!-- Data / privacy -->
      <section class="section">
        <p class="section-title">Data &amp; privacy</p>
        <div class="card" style="padding: 0 16px;">
          <router-link to="/privacy" class="settings-row" style="text-decoration:none;color:inherit;">
            <div class="settings-row-label">Privacy policy</div>
            <span style="color:var(--color-text-muted)">→</span>
          </router-link>
        </div>
        <button class="btn btn-ghost" style="margin-top: 12px; color: var(--color-danger);" @click="showResetConfirm = true">
          Reset all data
        </button>
      </section>
    </div>

    <!-- Edit dialogs -->
    <Teleport to="body">
      <!-- Generic field edit -->
      <div v-if="editingField" class="dialog-overlay" @click.self="editingField = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">{{ editFieldLabel }}</h3>
          <input
            v-model="editValue"
            :type="editFieldType"
            class="input"
            :max="editingField === 'babyDob' ? todayDate : undefined"
          />
          <div style="display:flex;gap:8px;margin-top:12px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveField">Save</button>
            <button class="btn btn-secondary" @click="editingField = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Quiet hours -->
      <div v-if="editingQuietHours" class="dialog-overlay" @click.self="editingQuietHours = false">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Quiet hours</h3>
          <div style="display:flex;gap:12px;margin-bottom:12px;">
            <div class="input-group" style="flex:1"><label class="input-label">From</label><input v-model="quietStart" type="time" class="input" /></div>
            <div class="input-group" style="flex:1"><label class="input-label">To</label><input v-model="quietEnd" type="time" class="input" /></div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveQuietHours">Save</button>
            <button class="btn btn-secondary" @click="editingQuietHours = false">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Reminder edit -->
      <div v-if="editingReminder" class="dialog-overlay" @click.self="editingReminder = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Edit reminder</h3>
          <div class="input-group" style="margin-bottom:12px;">
            <label class="input-label">Label</label>
            <input v-model="reminderLabel" type="text" class="input" />
          </div>
          <div class="input-group" style="margin-bottom:12px;">
            <label class="input-label">Time</label>
            <input v-model="reminderTime" type="time" class="input" />
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveReminder">Save</button>
            <button class="btn btn-secondary" @click="editingReminder = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Reset confirm -->
      <div v-if="showResetConfirm" class="dialog-overlay">
        <div class="dialog">
          <h3 style="margin-bottom: 8px;">Reset all data?</h3>
          <p style="margin-bottom: 20px; font-size: 0.9rem;">
            This permanently deletes all your check-ins, reminders, appointments, and settings from this device. It cannot be undone.
          </p>
          <button class="btn btn-danger" style="margin-bottom: 8px;" :disabled="saving" @click="resetAll">
            <span v-if="saving">Deleting…</span>
            <span v-else>Yes, reset everything</span>
          </button>
          <button class="btn btn-secondary" @click="showResetConfirm = false">Cancel</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useReminderStore } from '@/stores/reminders'
import type { Reminder } from '@/types'
import {
  getNotificationPermission,
  requestNotificationPermission,
  scheduleReminders,
  scheduleCheckinReminder,
} from '@/notifications'

const router = useRouter()
const user = useUserStore()
const reminders = useReminderStore()

const profile = computed(() => user.profile)
const saving = ref(false)
const showResetConfirm = ref(false)

// Field edit
const editingField = ref<string | null>(null)
const editValue = ref('')
const editingQuietHours = ref(false)
const quietStart = ref('')
const quietEnd = ref('')

const editFieldLabel = computed(() => ({
  name: 'Edit name', babyDob: 'Edit baby\'s birthday',
  checkinTime: 'Daily check-in time', timezone: 'Timezone',
}[editingField.value ?? ''] ?? 'Edit'))

const editFieldType = computed(() => ({
  babyDob: 'date', checkinTime: 'time',
}[editingField.value ?? ''] ?? 'text'))

const todayDate = computed(() => new Date().toISOString().split('T')[0])

// Reminder edit
const editingReminder = ref<Reminder | null>(null)
const reminderLabel = ref('')
const reminderTime = ref('')

watch(editingReminder, (r) => { if (r) { reminderLabel.value = r.label; reminderTime.value = r.time } })

const notifStatus = computed(() => {
  const p = getNotificationPermission()
  return p === 'granted' ? 'Enabled' : p === 'denied' ? 'Blocked in browser settings' : 'Not enabled'
})
const canEnableNotifs = computed(() => getNotificationPermission() !== 'granted')

function formatDate(d?: string) {
  if (!d) return ''
  return new Date(d + 'T00:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}
function reminderIcon(type: string) {
  return type === 'water' ? '💧' : type === 'medication' ? '💊' : type === 'food' ? '🍽️' : '🌸'
}

function openEdit(field: string, current: string) {
  editingField.value = field
  editValue.value = current
}

async function saveField() {
  if (!editingField.value) return
  saving.value = true
  try {
    await user.save({ [editingField.value === 'babyDob' ? 'babyDob' : editingField.value]: editValue.value })
    editingField.value = null
    if (profile.value) scheduleReminders(reminders.reminders, profile.value)
  } finally {
    saving.value = false
  }
}

async function saveQuietHours() {
  saving.value = true
  try {
    await user.save({ quietStart: quietStart.value, quietEnd: quietEnd.value })
    editingQuietHours.value = false
    if (profile.value) scheduleReminders(reminders.reminders, profile.value)
  } finally {
    saving.value = false
  }
}

async function toggleReminder(id: string, active: boolean) {
  await reminders.update(id, { active })
  if (profile.value) scheduleReminders(reminders.reminders, profile.value)
}

async function saveReminder() {
  if (!editingReminder.value) return
  saving.value = true
  try {
    await reminders.update(editingReminder.value.id, { label: reminderLabel.value, time: reminderTime.value })
    editingReminder.value = null
    if (profile.value) scheduleReminders(reminders.reminders, profile.value)
  } finally {
    saving.value = false
  }
}

async function enableNotifs() {
  await requestNotificationPermission()
  if (profile.value) {
    scheduleReminders(reminders.reminders, profile.value)
    scheduleCheckinReminder(profile.value)
  }
}

async function resetAll() {
  saving.value = true
  try {
    await user.clearAll()
    router.replace('/onboarding')
  } finally {
    saving.value = false
    showResetConfirm.value = false
  }
}

onMounted(async () => {
  await reminders.load()
  if (profile.value) {
    quietStart.value = profile.value.quietStart
    quietEnd.value = profile.value.quietEnd
  }
})

watch(profile, (p) => {
  if (p) { quietStart.value = p.quietStart; quietEnd.value = p.quietEnd }
})
</script>

<style scoped>
.edit-btn {
  background: none;
  border: none;
  color: var(--color-primary);
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  flex-shrink: 0;
}
.edit-btn:hover { background: var(--color-primary-light); }
</style>
