<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <h1>Help &amp; Resources 🔗</h1>
        <p>Curated links to trusted sources. All Australian.</p>
      </header>

      <div class="category-tabs">
        <button
          v-for="cat in resources.categories"
          :key="cat.key"
          class="cat-tab"
          :class="{ active: activeCategory === cat.key }"
          @click="activeCategory = cat.key"
        >
          {{ cat.label }}
        </button>
      </div>

      <a
        v-for="resource in resources.byCategory(activeCategory)"
        :key="resource.id"
        :href="resource.url"
        target="_blank"
        rel="noopener noreferrer"
        class="resource-card"
      >
        <h3>{{ resource.title }}</h3>
        <p>{{ resource.description }}</p>
        <span class="source">{{ resource.sourceName }} ↗</span>
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useResourceStore } from '@/stores/resources'

const resources = useResourceStore()
const activeCategory = ref<string>('mental_health')
</script>

<style scoped>
.category-tabs {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  margin-bottom: 20px;
  scrollbar-width: none;
}
.category-tabs::-webkit-scrollbar { display: none; }

.cat-tab {
  flex-shrink: 0;
  padding: 8px 16px;
  border-radius: 100px;
  border: 2px solid var(--color-border);
  background: var(--color-surface);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  color: var(--color-text-muted);
  white-space: nowrap;
}
.cat-tab.active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: white;
}
</style>
