import { defineStore } from 'pinia'
import { RESOURCES } from '@/data/resources'
import type { Resource } from '@/types'

export const useResourceStore = defineStore('resources', () => {
  const resources = RESOURCES

  const categories = [
    { key: 'mental_health',     label: 'Mental health' },
    { key: 'physical_recovery', label: 'Physical recovery' },
    { key: 'your_body',         label: 'Your body' },
    { key: 'getting_help',      label: 'Getting help' },
  ] as const

  function byCategory(category: string): Resource[] {
    return resources.filter(r => r.category === category)
  }

  return { resources, categories, byCategory }
})
