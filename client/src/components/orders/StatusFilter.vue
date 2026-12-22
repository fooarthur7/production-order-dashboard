<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import type { OrderStatus } from '@/types/order'

defineProps<{ filter?: OrderStatus }>()
defineEmits<{ change: [status?: OrderStatus] }>()
const options = [undefined, 'Pending', 'In Progress', 'Completed'] as const
</script>

<template>
  <div role="group" aria-label="Filter by status" class="flex flex-wrap gap-2">
    <UiButton
      v-for="status in options" :key="status ?? 'All'" variant="outline"
      :aria-pressed="filter === status"
      class="px-3 aria-pressed:border-brand-500 aria-pressed:bg-brand-50 aria-pressed:text-brand-600 forced-colors:aria-pressed:underline
             enabled:not-aria-disabled:aria-pressed:hover:bg-brand-50"
      @click="$emit('change', status)"
    >
      {{ status ?? 'All' }}
    </UiButton>
  </div>
</template>
