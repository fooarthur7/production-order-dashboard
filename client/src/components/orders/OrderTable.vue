<script setup lang="ts">
import UiBadge from '@/components/ui/UiBadge.vue'
import UiTable from '@/components/ui/UiTable.vue'
import { count, formatDate, orderId } from '@/lib/order-format'
import type { Order, OrderStatus } from '@/types/order'
import StatusActions from './StatusActions.vue'

defineProps<{ orders: Order[], changing: Set<number> }>()
defineEmits<{ change: [order: Order, status: OrderStatus, event: MouseEvent] }>()
const colors = { Pending: 'warning', 'In Progress': 'primary', Completed: 'success' } as const
const columns = ['Order ID', 'Product name', 'Quantity', 'Status', 'Due date', 'Priority', 'Update status']
</script>

<template>
  <UiTable role="table" aria-label="Production orders" class="w-full text-left max-md:block">
    <thead role="rowgroup" class="max-md:sr-only">
      <tr role="row" class="border-y border-gray-200 text-gray-500">
        <th v-for="column in columns" :key="column" role="columnheader" scope="col"
          class="p-3 font-medium md:first:pl-4 md:last:pr-4" :class="{ 'text-right': column === 'Quantity' || column === 'Priority' }">{{ column }}</th>
      </tr>
    </thead>
    <tbody role="rowgroup" class="max-md:grid max-md:gap-4 max-md:px-4">
      <tr
        v-for="order in orders" :key="order.id" role="row" :data-order="order.id"
        class="border-gray-200 max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-3 max-md:rounded-xl max-md:border max-md:p-4
               md:border-b md:[&>td]:p-3 md:[&>td:first-child]:pl-4 md:[&>td:last-child]:pr-4"
      >
        <td role="cell" class="font-medium wrap-anywhere md:whitespace-nowrap">
          <span class="md:hidden">Order ID </span>{{ orderId(order.id) }}
        </td>
        <td role="cell" class="font-semibold text-gray-800 wrap-anywhere max-md:text-theme-xl">
          <span class="block text-theme-xs font-medium text-gray-500 md:hidden">Product name</span>
          {{ order.productName }}
        </td>
        <td role="cell" class="text-right font-semibold text-gray-800 tabular-nums">
          <span class="block text-theme-xs font-medium text-gray-500 md:hidden">Quantity</span>
          {{ count(order.quantity) }}
        </td>
        <td role="cell">
          <span class="block text-theme-xs font-medium text-gray-500 md:hidden">Status</span>
          <UiBadge :color="colors[order.status]">{{ order.status }}</UiBadge>
        </td>
        <td role="cell" class="max-md:text-right" :class="{ 'text-error-700': order.isOverdue }">
          <span class="block text-theme-xs font-medium text-gray-500 md:hidden">Due date</span>
          <time :datetime="order.dueDate" class="whitespace-nowrap">{{ formatDate(order.dueDate) }}</time>
          <span v-if="order.isOverdue" class="block font-medium">Overdue</span>
        </td>
        <td role="cell" class="text-right font-semibold tabular-nums max-md:col-start-2 max-md:row-start-1">
          <span class="text-theme-xs font-medium text-gray-500 md:hidden">Priority </span>
          <template v-if="order.priorityScore === null">
            <span aria-hidden="true">–</span>
            <span class="sr-only">No priority</span>
          </template>
          <template v-else>{{ order.priorityScore }}</template>
        </td>
        <td role="cell" class="col-span-2">
          <span class="mb-1 block text-theme-xs font-medium text-gray-500 md:hidden">Update status</span>
          <StatusActions :order="order" :busy="changing.has(order.id)"
            @change="(status, event) => $emit('change', order, status, event)" />
        </td>
      </tr>
    </tbody>
  </UiTable>
</template>
