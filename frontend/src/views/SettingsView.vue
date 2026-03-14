<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <h1>Settings ⚙️</h1>
      </header>

      <!-- Profile section -->
      <section class="section">
        <p class="section-title">Profile</p>
        <div class="card">
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Name</div>
              <div class="settings-row-sub">{{ user?.name }}</div>
            </div>
            <button class="edit-btn" @click="editing = 'name'">Edit</button>
          </div>
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Baby's birthday</div>
              <div class="settings-row-sub">{{ formatDate(user?.baby_dob) }}</div>
            </div>
            <button class="edit-btn" @click="editing = 'babyDob'">Edit</button>
          </div>
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Timezone</div>
              <div class="settings-row-sub">{{ user?.timezone }}</div>
            </div>
            <button class="edit-btn" @click="editing = 'timezone'">Edit</button>
          </div>
        </div>
      </section>

      <!-- Notifications section -->
      <section class="section">
        <p class="section-title">Notifications</p>
        <div class="card">
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Daily check-in time</div>
              <div class="settings-row-sub">{{ user?.checkin_time }}</div>
            </div>
            <button class="edit-btn" @click="editing = 'checkinTime'">Edit</button>
          </div>
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Quiet hours</div>
              <div class="settings-row-sub">{{ user?.quiet_start }} – {{ user?.quiet_end }}</div>
            </div>
            <button class="edit-btn" @click="editing = 'quietHours'">Edit</button>
          </div>
          <div class="settings-row">
            <div>
              <div class="settings-row-label">Push notifications</div>
              <div class="settings-row-sub">{{ notifStatus }}</div>
            </div>
            <button v-if="canEnableNotifs" class="edit-btn" @click="enableNotifs">Enable</button>
          </div>
        </div>
      </section>

      <!-- Reminders section -->
      <section class="section">
        <p class="section-title">Reminders</p>
        <div class="card" style="padding: 0 16px;">
          <div
            v-for="r in reminders.reminders"
            :key="r.id"
            class="settings-row"
          >
            <div style="flex: 1">
              <div class="settings-row-label">
                {{ reminderIcon(r.type) }} {{ r.label }}
              </div>
              <div class="settings-row-sub">{{ r.time }}</div>
            </div>
            <label class="switch">
              <input
                type="checkbox"
                :checked="r.active === 1"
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
          <router-link to="/settings/appointments" class="settings-row" style="text-decoration: none; color: inherit;">
            <div class="settings-row-label">Manage appointments</div>
            <span style="color: var(--color-text-muted)">→</span>
          </router-link>
        </div>
      </section>

      <!-- Account section -->
      <section class="section">
        <p class="section-title">Account</p>
        <div class="card">
          <div class="settings-row">
            <div class="settings-row-label">Email</div>
            <div class="settings-row-sub" style="font-size: 0.85rem; color: var(--color-text-muted);">{{ user?.email }}</div>
          </div>
        </div>
        <button class="btn btn-secondary" style="margin-top: 12px;" @click="confirmLogout">Log out</button>
        <button class="btn btn-ghost" style="margin-top: 8px; color: var(--color-danger);" @click="showDeleteConfirm = true">
          Delete account and all data
        </button>
      </section>
    </div>

    <!-- Edit dialogs -->
    <Teleport to="body">
      <!-- Name edit -->
      <div v-if="editing === 'name'" class="dialog-overlay" @click.self="editing = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Edit name</h3>
          <input v-model="editValue" type="text" class="input" placeholder="Your name" />
          <div style="display:flex; gap:8px; margin-top: 12px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveSetting('name', editValue)">Save</button>
            <button class="btn btn-secondary" @click="editing = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Baby DOB edit -->
      <div v-if="editing === 'babyDob'" class="dialog-overlay" @click.self="editing = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Edit baby's birthday</h3>
          <input v-model="editValue" type="date" class="input" :max="todayDate" />
          <div style="display:flex; gap:8px; margin-top: 12px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveSetting('baby_dob', editValue)">Save</button>
            <button class="btn btn-secondary" @click="editing = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Check-in time -->
      <div v-if="editing === 'checkinTime'" class="dialog-overlay" @click.self="editing = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Daily check-in time</h3>
          <input v-model="editValue" type="time" class="input" />
          <div style="display:flex; gap:8px; margin-top: 12px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveSetting('checkin_time', editValue)">Save</button>
            <button class="btn btn-secondary" @click="editing = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Quiet hours -->
      <div v-if="editing === 'quietHours'" class="dialog-overlay" @click.self="editing = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Quiet hours</h3>
          <div style="display:flex; gap:12px; align-items: center; margin-bottom: 12px;">
            <div class="input-group" style="flex:1">
              <label class="input-label">From</label>
              <input v-model="quietStart" type="time" class="input" />
            </div>
            <div class="input-group" style="flex:1">
              <label class="input-label">To</label>
              <input v-model="quietEnd" type="time" class="input" />
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveQuietHours">Save</button>
            <button class="btn btn-secondary" @click="editing = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Timezone edit -->
      <div v-if="editing === 'timezone'" class="dialog-overlay" @click.self="editing = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Timezone</h3>
          <input v-model="editValue" type="text" class="input" placeholder="Australia/Sydney" />
          <div style="display:flex; gap:8px; margin-top: 12px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveSetting('timezone', editValue)">Save</button>
            <button class="btn btn-secondary" @click="editing = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Reminder edit -->
      <div v-if="editingReminder" class="dialog-overlay" @click.self="editingReminder = null">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">Edit reminder</h3>
          <div class="input-group" style="margin-bottom: 12px;">
            <label class="input-label">Label</label>
            <input v-model="reminderLabel" type="text" class="input" />
          </div>
          <div class="input-group" style="margin-bottom: 12px;">
            <label class="input-label">Time</label>
            <input v-model="reminderTime" type="time" class="input" />
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary" :disabled="saving" @click="saveReminder">Save</button>
            <button class="btn btn-secondary" @click="editingReminder = null">Cancel</button>
          </div>
        </div>
      </div>

      <!-- Delete account confirm -->
      <div v-if="showDeleteConfirm" class="dialog-overlay">
        <div class="dialog">
          <h3 style="margin-bottom: 8px;">Delete account?</h3>
          <p style="margin-bottom: 20px; font-size: 0.9rem;">This permanently removes all your data — check-ins, reminders, appointments, everything. This cannot be undone.</p>
          <button class="btn btn-danger" style="margin-bottom: 8px;" :disabled="deleting" @click="deleteAccount">
            <span v-if="deleting">Deleting…</span>
            <span v-else>Yes, delete my account</span>
          </button>
          <button class="btn btn-secondary" @click="showDeleteConfirm = false">Cancel</button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useReminderStore } from '@/stores/reminders'
import { api, type Reminder } from '@/api'
import { getNotificationPermission, registerPushSubscription } from '@/push'
import { localDB } from '@/db'

const router = useRouter()
const auth = useAuthStore()
const reminders = useReminderStore()

const user = computed(() => auth.user)
const editing = ref<string | null>(null)
const editValue = ref('')
const quietStart = ref('')
const quietEnd = ref('')
const saving = ref(false)
const deleting = ref(false)
const showDeleteConfirm = ref(false)
const editingReminder = ref<Reminder | null>(null)
const reminderLabel = ref('')
const reminderTime = ref('')

const todayDate = computed(() => new Date().toISOString().split('T')[0])

const notifStatus = computed(() => {
  const p = getNotificationPermission()
  if (p === 'granted') return 'Enabled'
  if (p === 'denied') return 'Blocked in browser settings'
  return 'Not enabled'
})

const canEnableNotifs = computed(() => getNotificationPermission() !== 'granted')

watch(editing, (val) => {
  if (!user.value) return
  if (val === 'name') editValue.value = user.value.name
  if (val === 'babyDob') editValue.value = user.value.baby_dob
  if (val === 'checkinTime') editValue.value = user.value.checkin_time
  if (val === 'quietHours') { quietStart.value = user.value.quiet_start; quietEnd.value = user.value.quiet_end }
  if (val === 'timezone') editValue.value = user.value.timezone
})

watch(editingReminder, (r) => {
  if (r) { reminderLabel.value = r.label; reminderTime.value = r.time }
})

function formatDate(d?: string) {
  if (!d) return ''
  return new Date(d + 'T00:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
}

function reminderIcon(type: string) {
  return type === 'water' ? '💧' : type === 'medication' ? '💊' : type === 'food' ? '🍽️' : '🌸'
}

async function saveSetting(field: string, value: string) {
  saving.value = true
  try {
    const u = await api.users.update({ [field]: value })
    auth.setUser(u)
    editing.value = null
  } finally {
    saving.value = false
  }
}

async function saveQuietHours() {
  saving.value = true
  try {
    const u = await api.users.update({ quiet_start: quietStart.value, quiet_end: quietEnd.value })
    auth.setUser(u)
    editing.value = null
  } finally {
    saving.value = false
  }
}

async function toggleReminder(id: string, active: boolean) {
  await reminders.update(id, { active })
}

async function saveReminder() {
  if (!editingReminder.value) return
  saving.value = true
  try {
    await reminders.update(editingReminder.value.id, {
      label: reminderLabel.value,
      time: reminderTime.value,
    })
    editingReminder.value = null
  } finally {
    saving.value = false
  }
}

async function enableNotifs() {
  await registerPushSubscription()
}

async function confirmLogout() {
  await auth.logout()
  router.replace('/login')
}

async function deleteAccount() {
  deleting.value = true
  try {
    await api.users.delete()
    await localDB.clearAll()
    auth.setUser(null as never)
    router.replace('/login')
  } finally {
    deleting.value = false
    showDeleteConfirm.value = false
  }
}

onMounted(() => reminders.load())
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
