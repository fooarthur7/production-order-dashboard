<script setup lang="ts">
import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { ApiError } from '@/api/http'
import OrderFormDialog from '@/components/orders/OrderFormDialog.vue'
import OrderTable from '@/components/orders/OrderTable.vue'
import PaginationBar from '@/components/orders/PaginationBar.vue'
import SortSelect from '@/components/orders/SortSelect.vue'
import StatusFilter from '@/components/orders/StatusFilter.vue'
import SummaryCards from '@/components/orders/SummaryCards.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiNotice from '@/components/ui/UiNotice.vue'
import { count, orderId } from '@/lib/order-format'
import { useOrdersStore } from '@/stores/orders'
import type { Order, OrderSort, OrderStatus } from '@/types/order'

const store = useOrdersStore()
const summary = useTemplateRef<HTMLElement>('summary')
const heading = useTemplateRef<HTMLElement>('heading')
const list = useTemplateRef<HTMLElement>('list')
const form = useTemplateRef('form')
const notice = ref<{ variant: 'success' | 'error', message: string }>()

const announcement = ref('')
let action = 0
let navigation = 0
let lastSort = store.sort

watch(() => store.meta, () => {
  announcement.value = ''
}, { deep: true })

function start() {
  notice.value = undefined
  return ++action
}

async function navigate(request: Promise<boolean>) {
  const current = ++navigation
  announcement.value = ''
  const loaded = await request
  if (current !== navigation) return false
  if (!loaded || !store.meta) return false
  const { page, total, totalPages } = store.meta
  const label = store.filter ?? 'All'
  const sorted = store.sort === lastSort ? '' : ' sorted by ' + (store.sort === 'priority' ? 'priority' : 'due date')
  lastSort = store.sort
  announcement.value = total
    ? `${label} orders${sorted}, page ${count(page)} of ${count(totalPages)}, ${count(total)} ${total === 1 ? 'order' : 'orders'}.`
    : (store.filter ? `No ${label.toLowerCase()} orders.` : 'No orders.') + (sorted ? ` Orders${sorted}.` : '')
  return true
}

function created(order: Order) {
  notice.value = { variant: 'success', message: orderId(order.id) + ' created for ' + order.productName + '.' }
}

// Removing a focused row or Retry button sends focus back to the document.
function canRestore(button: HTMLElement) {
  return document.activeElement === button || (!button.isConnected && document.activeElement === document.body)
}

async function retry(event: MouseEvent) {
  if (store.loading) return
  start()
  const button = event.currentTarget as HTMLElement
  const request = store.retry()
  if (await (store.failedNavigation ? navigate(request) : request)) {
    await nextTick()
    if (canRestore(button)) summary.value?.focus()
  }
}

function sort(value: OrderSort) {
  start()
  return navigate(store.setSort(value))
}

function filter(status?: OrderStatus) {
  start()
  return navigate(store.setFilter(status))
}

async function showAll(event: MouseEvent) {
  const button = event.currentTarget as HTMLElement
  const focused = document.activeElement === button
  await filter()
  await nextTick()
  if (focused && canRestore(button)) list.value?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
}

async function page(number: number, event: MouseEvent) {
  start()
  const button = event.currentTarget as HTMLElement
  if (await navigate(store.load({ page: number, status: store.filter, sort: store.sort }))) {
    await nextTick()
    if (!canRestore(button)) return
    heading.value?.focus()
    heading.value?.scrollIntoView?.()
  }
}

async function change(order: Order, status: OrderStatus) {
  if (store.changing.has(order.id)) return
  const current = start()
  // Check focus before Vue removes the button, both on PATCH and on refresh.
  const stop = watch(() => store.orders.find(row => row.id === order.id), async () => {
    const focused = document.activeElement
    if (!(focused instanceof HTMLElement) || !focused.closest(`[data-order="${order.id}"]`)) return
    await nextTick()
    if (document.activeElement !== document.body) return
    const next = list.value?.querySelector<HTMLElement>(`[data-order="${order.id}"] button`) ?? heading.value
    next?.focus()
  })
  try {
    const updated = await store.changeStatus(order, status)
    if (updated && current === action) {
      notice.value = { variant: 'success', message: orderId(order.id) + ' moved to ' + updated.status + '.' }
    }
  } catch (cause) {
    const message = cause instanceof ApiError ? cause.message : 'Could not update the order.'
    const previous = notice.value?.variant === 'error' ? notice.value.message + '\n' : ''
    notice.value = { variant: 'error', message: previous + orderId(order.id) + ': ' + message }
  } finally {
    stop()
  }
}

onMounted(() => store.load())
</script>

<template>
  <UiNotice :notice="notice" @close="notice = undefined" />
  <div class="flex flex-wrap items-center justify-between gap-4">
    <h1>Production orders</h1>
    <OrderFormDialog ref="form" @start="start" @created="created" />
  </div>
  <section class="space-y-4" ref="summary" tabindex="-1" aria-label="Order summary" :aria-busy="store.loading">
    <div v-if="store.failedNavigation || store.stale" role="alert" class="flex flex-wrap items-center gap-4 rounded-xl bg-error-50 p-4">
      <div class="min-w-0 flex-1 text-error-700">
        <p v-if="store.failedNavigation">{{ store.failedNavigation.message }}</p>
        <p v-if="store.stale">The list could not be refreshed, so its order and counts may be out of date.</p>
      </div>
      <UiButton :aria-disabled="store.loading" @click="retry">
        {{ store.loading ? 'Retrying...' : 'Retry' }}
      </UiButton>
    </div>
    <SummaryCards v-if="store.summary || (!store.failedNavigation && !store.stale)" :summary="store.summary" />
  </section>
  <section ref="list" aria-labelledby="orders-heading" :class="{ 'max-md:mb-notice': notice }" class="rounded-xl border border-gray-200 bg-white">
    <div class="flex flex-wrap items-center justify-between gap-4 p-4">
      <div class="min-w-0 max-xl:w-full xl:flex-1">
        <h2 id="orders-heading" ref="heading" tabindex="-1" class="text-title-sm font-semibold text-gray-800">Orders</h2>
        <p class="text-theme-xs text-gray-500">Priority 0–100: 60% due date, 40% quantity. Overdue orders are always 100.</p>
      </div>
      <p role="status" class="sr-only">{{ announcement }}</p>
      <div class="flex flex-wrap items-center gap-2 md:gap-4">
        <StatusFilter class="max-md:contents" :filter="store.filter" @change="filter" />
        <SortSelect :model-value="store.sort" @update:model-value="sort" />
      </div>
    </div>
    <div :aria-busy="store.loading">
      <template v-if="store.orders.length && store.meta">
        <OrderTable :orders="store.orders" :changing="store.changing" @change="change" />
        <PaginationBar :meta="store.meta" :switching-query="store.switchingQuery" @page="page" />
      </template>
      <div v-else-if="store.loading" class="space-y-3 p-4">
        <span class="sr-only">Loading orders</span>
        <div v-for="row in 4" :key="row" class="h-10 rounded-lg bg-gray-200" />
      </div>
      <div v-else-if="store.meta?.total === 0" class="space-y-4 p-6 text-center">
        <template v-if="store.filter && store.summary && (store.summary.pending || store.summary.inProgress || store.summary.completed)">
          <p>No orders with this status.</p>
          <UiButton variant="outline" @click="showAll">Show all orders</UiButton>
        </template>
        <template v-else>
          <p>No production orders yet.</p>
          <UiButton @click="form?.show()">New order</UiButton>
        </template>
      </div>
    </div>
  </section>
</template>
