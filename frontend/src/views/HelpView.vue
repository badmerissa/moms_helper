<template>
  <div class="page">
    <div class="container">
      <header class="page-header">
        <h1>Help &amp; Resources 🔗</h1>
        <p>Curated links to trusted sources. All Australian.</p>
      </header>

      <!-- Category tabs -->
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

      <!-- Loading -->
      <div v-if="resources.loading" class="loading-placeholder">
        <div v-for="i in 4" :key="i" class="skeleton-card" />
      </div>

      <!-- Resources list -->
      <div v-else>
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
          <span class="source">{{ resource.source_name }} ↗</span>
        </a>

        <div v-if="resources.byCategory(activeCategory).length === 0" class="empty-message">
          <p>No resources in this category yet.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useResourceStore } from '@/stores/resources'

const resources = useResourceStore()
const activeCategory = ref<string>('mental_health')

onMounted(() => resources.load())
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

.empty-message { text-align: center; padding: 40px 0; color: var(--color-text-muted); }
</style>
