<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import { orderId } from '@/lib/order-format'
import type { Order, OrderStatus } from '@/types/order'

const props = defineProps<{ order: Order, busy: boolean }>()
defineEmits<{ change: [status: OrderStatus, event: MouseEvent] }>()

function label(status: OrderStatus) {
  if (status === 'Pending') return 'Back to pending'
  if (status === 'Completed') return 'Complete'
  return props.order.status === 'Completed' ? 'Reopen' : 'Start'
}
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <UiButton
      v-for="status in order.allowedStatuses" :key="status" variant="outline" class="px-3 whitespace-nowrap"
      :aria-label="label(status) + ' ' + orderId(order.id)" :aria-disabled="busy"
      @click="!busy && $event.detail <= 1 && $emit('change', status, $event)"
    >
      {{ label(status) }}
    </UiButton>
  </div>
</template>
