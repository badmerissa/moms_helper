<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <div style="display:flex; align-items:center; gap: 12px;">
          <router-link to="/settings" style="color: var(--color-text-muted); font-size: 1.25rem; text-decoration: none;">←</router-link>
          <h1>Appointments</h1>
        </div>
      </header>

      <button class="btn btn-primary" style="margin-bottom: 20px;" @click="showForm = true">
        + Add appointment
      </button>

      <!-- Loading -->
      <div v-if="appts.loading">
        <div v-for="i in 3" :key="i" class="skeleton-card" />
      </div>

      <!-- List -->
      <div v-else>
        <div v-if="appts.upcoming.length === 0" class="empty-state">
          <p>No upcoming appointments. Add one above.</p>
        </div>

        <div
          v-for="appt in appts.upcoming"
          :key="appt.id"
          class="appt-card card"
        >
          <div class="appt-header">
            <span class="type-badge" :class="appt.type">{{ appt.type === 'mom' ? 'Your appt' : 'Baby' }}</span>
            <div class="appt-actions">
              <button class="icon-btn" @click="startEdit(appt)">✏️</button>
              <button class="icon-btn danger" @click="remove(appt.id)">🗑️</button>
            </div>
          </div>
          <div class="appt-title">{{ appt.title }}</div>
          <div class="appt-meta">
            {{ formatDate(appt.date) }}{{ appt.time ? ` · ${appt.time}` : '' }}
          </div>
          <div v-if="appt.notes" class="appt-notes">{{ appt.notes }}</div>
        </div>
      </div>

      <!-- Error toast -->
      <div v-if="appts.errorToast" class="toast" @click="appts.clearError()">
        {{ appts.errorToast }}
      </div>
    </div>

    <!-- Add/edit form dialog -->
    <Teleport to="body">
      <div v-if="showForm || editingAppt" class="dialog-overlay" @click.self="closeForm">
        <div class="dialog">
          <h3 style="margin-bottom: 16px;">{{ editingAppt ? 'Edit appointment' : 'Add appointment' }}</h3>

          <div class="input-group" style="margin-bottom: 12px;">
            <label class="input-label">Title</label>
            <input v-model="form.title" type="text" class="input" placeholder="e.g. GP check-up" />
          </div>

          <div style="display:flex; gap: 12px; margin-bottom: 12px;">
            <div class="input-group" style="flex:1">
              <label class="input-label">Type</label>
              <select v-model="form.type" class="input">
                <option value="mom">My appointment</option>
                <option value="baby">Baby's appointment</option>
              </select>
            </div>
          </div>

          <div style="display:flex; gap: 12px; margin-bottom: 12px;">
            <div class="input-group" style="flex:1">
              <label class="input-label">Date</label>
              <input v-model="form.date" type="date" class="input" />
            </div>
            <div class="input-group" style="flex:1">
              <label class="input-label">Time (optional)</label>
              <input v-model="form.time" type="time" class="input" />
            </div>
          </div>

          <div class="input-group" style="margin-bottom: 16px;">
            <label class="input-label">Notes (optional)</label>
            <textarea v-model="form.notes" class="input" rows="2" placeholder="e.g. Remember to ask about…" />
          </div>

          <div style="display:flex; gap: 8px;">
            <button class="btn btn-primary" :disabled="appts.saving || !form.title || !form.date" @click="save">
              <span v-if="appts.saving">Saving…</span>
              <span v-else>Save</span>
            </button>
            <button class="btn btn-secondary" @click="closeForm">Cancel</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useAppointmentStore } from '@/stores/appointments'
import type { Appointment } from '@/api'

const appts = useAppointmentStore()

const showForm = ref(false)
const editingAppt = ref<Appointment | null>(null)

const form = reactive({
  title: '',
  type: 'mom' as 'mom' | 'baby',
  date: '',
  time: '',
  notes: '',
})

function resetForm() {
  form.title = ''
  form.type = 'mom'
  form.date = ''
  form.time = ''
  form.notes = ''
}

function startEdit(appt: Appointment) {
  editingAppt.value = appt
  form.title = appt.title
  form.type = appt.type
  form.date = appt.date
  form.time = appt.time ?? ''
  form.notes = appt.notes ?? ''
}

function closeForm() {
  showForm.value = false
  editingAppt.value = null
  resetForm()
}

function formatDate(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

async function save() {
  const data = {
    title: form.title.trim(),
    type: form.type,
    date: form.date,
    time: form.time || undefined,
    notes: form.notes.trim() || undefined,
  }

  if (editingAppt.value) {
    await appts.update(editingAppt.value.id, data)
  } else {
    await appts.create(data)
  }
  closeForm()
}

async function remove(id: string) {
  if (!confirm('Delete this appointment?')) return
  await appts.remove(id)
}

onMounted(() => appts.load())
</script>

<style scoped>
.appt-card {
  margin-bottom: 12px;
  padding: 16px;
}
.appt-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.appt-title { font-weight: 600; font-size: 1rem; margin-bottom: 4px; }
.appt-meta { font-size: 0.85rem; color: var(--color-text-muted); }
.appt-notes {
  margin-top: 8px;
  font-size: 0.85rem;
  color: var(--color-text-muted);
  border-top: 1px solid var(--color-border);
  padding-top: 8px;
}
.appt-actions { display: flex; gap: 4px; }
.icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  padding: 4px;
  border-radius: var(--radius-sm);
}
.icon-btn:hover { background: var(--color-primary-light); }
.icon-btn.danger:hover { background: #fee2e2; }

.skeleton-card {
  height: 88px;
  background: var(--color-border);
  border-radius: var(--radius);
  margin-bottom: 12px;
  animation: pulse 1.5s infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.empty-state { text-align: center; padding: 40px 0; color: var(--color-text-muted); }
</style>
