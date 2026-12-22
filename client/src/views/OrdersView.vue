<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { ApiError } from '@/api/http'
import { listOrders } from '@/api/orders'
import UiButton from '@/components/ui/UiButton.vue'
import type { OrderList } from '@/types/order'

const metrics = {
  overdue: 'Overdue',
  pending: 'Pending',
  inProgress: 'In Progress',
  completed: 'Completed',
}
const formatter = new Intl.NumberFormat('en-US')
const summary = useTemplateRef<HTMLElement>('summary')
const loading = ref(true)
const error = ref('')
const orders = ref<OrderList>()

async function load() {
  loading.value = true
  const retrying = Boolean(error.value)
  try {
    orders.value = await listOrders({ pageSize: 1 })
    error.value = ''
  } catch (cause) {
    error.value = cause instanceof ApiError ? cause.message : 'Could not load orders. Please try again.'
  } finally {
    loading.value = false
  }
  if (retrying && !error.value) {
    await nextTick()
    summary.value?.focus()
  }
}

function retry() {
  if (!loading.value) return load()
}

onMounted(load)
</script>

<template>
  <h1>Production orders</h1>
  <section ref="summary" tabindex="-1" aria-label="Order summary" :aria-busy="loading">
    <div v-if="error" role="alert" class="flex flex-wrap items-center gap-4 rounded-xl bg-error-50 p-4">
      <p class="text-error-700">{{ error }}</p>
      <UiButton :aria-disabled="loading" @click="retry">
        {{ loading ? 'Retrying...' : 'Retry' }}
      </UiButton>
    </div>
    <template v-else>
      <dl class="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div v-for="(label, key) in metrics" :key="key" class="rounded-xl border border-gray-200 bg-white p-4">
          <dt class="text-theme-sm font-medium text-gray-500">{{ label }}</dt>
          <dd class="mt-2 text-left text-metric font-semibold text-gray-800 tabular-nums wrap-anywhere">
            <span v-if="loading" class="block h-(--text-metric--line-height) w-12 rounded-lg bg-gray-200">
              <span class="sr-only">Loading</span>
            </span>
            <template v-else-if="orders">{{ formatter.format(orders.summary[key]) }}</template>
          </dd>
        </div>
      </dl>
      <p v-if="orders?.meta.total === 0" class="mt-6">No production orders yet.</p>
    </template>
  </section>
</template>
