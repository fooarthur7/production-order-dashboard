<script setup lang="ts">
import { count } from '@/lib/order-format'
import type { OrderList } from '@/types/order'

defineProps<{ summary?: OrderList['summary'] }>()
const metrics = {
  overdue: 'Overdue',
  pending: 'Pending',
  inProgress: 'In Progress',
  completed: 'Completed',
}
</script>

<template>
  <dl class="grid grid-cols-2 gap-4 lg:grid-cols-4">
    <div v-for="(label, key) in metrics" :key="key" class="rounded-xl border border-gray-200 bg-white p-4">
      <dt class="text-theme-sm font-medium text-gray-500">{{ label }}</dt>
      <dd class="mt-2 text-left text-metric font-semibold text-gray-800 tabular-nums wrap-anywhere">
        <template v-if="summary">{{ count(summary[key]) }}</template>
        <span v-else class="block h-(--text-metric--line-height) w-12 rounded-lg bg-gray-200">
          <span class="sr-only">Loading</span>
        </span>
      </dd>
    </div>
  </dl>
</template>
