import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { ApiError } from '@/api/http'
import { createOrder, listOrders, updateOrderStatus } from '@/api/orders'
import type { NewOrder, Order, OrderList, OrderStatus } from '@/types/order'

export function unknownResult(cause: unknown) {
  return !(cause instanceof ApiError) || !cause.status || cause.status >= 500 || cause.code === 'INVALID_RESPONSE'
}

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref<Order[]>([])
  const meta = ref<OrderList['meta']>()
  const summary = ref<OrderList['summary']>()
  const displayed = ref<{ page: number, status?: OrderStatus }>({ page: 1 })
  const requested = ref(displayed.value)
  const loading = ref(true)
  const filter = computed(() => (loading.value ? requested.value : displayed.value).status)
  const switchingFilter = computed(() => filter.value !== displayed.value.status)
  const page = computed(() => displayed.value.page)
  const error = ref('')
  const changing = reactive(new Set<number>())
  let latest = 0
  let pending: Promise<boolean> | undefined
  let finish: (success: boolean) => void

  // All overlapping callers wait for the newest GET, even if an older one stalls.
  function load(query = loading.value ? requested.value : displayed.value) {
    pending ??= new Promise<boolean>(resolve => { finish = resolve })
    void fetchPage(query, ++latest)
    return pending
  }

  async function fetchPage(query: typeof displayed.value, request: number) {
    requested.value = query
    loading.value = true
    try {
      const result = await listOrders({ page: query.page, pageSize: 20, status: query.status })
      if (request !== latest) return
      const last = result.meta.totalPages
      if (last > 0 && query.page > last) return fetchPage({ ...query, page: last }, ++latest)
      displayed.value = query
      orders.value = result.data
      meta.value = result.meta
      summary.value = result.summary
      error.value = ''
    } catch (cause) {
      if (request === latest) {
        error.value = cause instanceof ApiError ? cause.message : 'Could not load orders. Please try again.'
      }
    } finally {
      if (request === latest) {
        loading.value = false
        finish(!error.value)
        pending = undefined
      }
    }
  }

  function retry() {
    return load(requested.value)
  }

  function setFilter(status?: OrderStatus) {
    return load({ page: 1, status })
  }

  async function create(input: NewOrder) {
    try {
      const order = await createOrder(input)
      void load()
      return order
    } catch (cause) {
      if (unknownResult(cause)) void load()
      throw cause
    }
  }

  function applyUpdate(order: Order, updated: Order) {
    const index = orders.value.findIndex(row => row.id === order.id)
    const previous = orders.value[index] ?? order
    const keys = { Pending: 'pending', 'In Progress': 'inProgress', Completed: 'completed' } as const
    if (summary.value) {
      summary.value[keys[previous.status]]--
      summary.value[keys[updated.status]]++
      summary.value.overdue += Number(updated.isOverdue) - Number(previous.isOverdue)
    }
    if (index === -1) return
    if (!displayed.value.status || displayed.value.status === updated.status) {
      orders.value[index] = updated
    } else {
      orders.value.splice(index, 1)
      if (meta.value) {
        meta.value.total--
        meta.value.totalPages = Math.ceil(meta.value.total / meta.value.pageSize)
      }
    }
  }

  async function changeStatus(order: Order, status: OrderStatus) {
    if (changing.has(order.id)) return
    changing.add(order.id)
    try {
      const updated = await updateOrderStatus(order.id, status, order.status)
      applyUpdate(order, updated)
      await load()
      return updated
    } catch (cause) {
      if (cause instanceof ApiError && [404, 409].includes(cause.status)) await load()
      throw cause
    } finally {
      changing.delete(order.id)
    }
  }

  return { orders, meta, summary, filter, switchingFilter, page, loading, error, changing, load, retry, setFilter, create, changeStatus }
})
