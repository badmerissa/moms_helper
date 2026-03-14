import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api, type Resource } from '@/api'

export const useResourceStore = defineStore('resources', () => {
  const resources = ref<Resource[]>([])
  const loading = ref(false)

  const categories = [
    { key: 'mental_health', label: 'Mental health' },
    { key: 'physical_recovery', label: 'Physical recovery' },
    { key: 'your_body', label: 'Your body' },
    { key: 'getting_help', label: 'Getting help' },
  ] as const

  function byCategory(category: string): Resource[] {
    return resources.value.filter((r) => r.category === category)
  }

  async function load(): Promise<void> {
    loading.value = true
    try {
      const data = await api.resources.list()
      resources.value = data
    } catch {
      // Offline — keep cached in memory (loaded once per session)
    } finally {
      loading.value = false
    }
  }

  return { resources, loading, categories, byCategory, load }
})
