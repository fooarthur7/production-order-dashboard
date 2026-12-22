import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { session } from './session'
import { ApiError } from '@/api/http'
import { createOrder, listOrders, updateOrderStatus } from '@/api/orders'
import type { NewOrder, Order, OrderList, OrderSort, OrderStatus } from '@/types/order'

export function unknownResult(cause: unknown) {
  return !(cause instanceof ApiError) || !cause.status || cause.status >= 500 || cause.code === 'INVALID_RESPONSE'
}

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref<Order[]>([])
  const meta = ref<OrderList['meta']>()
  const summary = ref<OrderList['summary']>()
  const displayed = ref<{ page: number, status?: OrderStatus, sort: OrderSort }>({ page: 1, sort: 'priority' })
  const requested = ref(displayed.value)
  const loading = ref(true)
  const current = computed(() => loading.value ? requested.value : displayed.value)
  const filter = computed(() => current.value.status)
  const sort = computed(() => current.value.sort)
  const switchingQuery = computed(() => filter.value !== displayed.value.status || sort.value !== displayed.value.sort)
  const failedNavigation = ref<{ query: typeof displayed.value, message: string }>()
  const stale = ref(false)
  const changing = reactive(new Set<number>())
  let background = false
  let latest = 0
  let pending: Promise<boolean> | undefined
  let finish: (success: boolean) => void

  watch(session, () => {
    latest++
    if (pending) finish(false)
    pending = undefined
    changing.clear()
    orders.value = []
    meta.value = summary.value = failedNavigation.value = undefined
    displayed.value = { page: 1, sort: 'priority' }
    requested.value = displayed.value
    loading.value = true
    stale.value = false
  }, { flush: 'sync' })

  // All overlapping callers wait for the newest GET, even if an older one stalls.
  function load(query = current.value) {
    failedNavigation.value = undefined
    return requestPage(query, false)
  }

  function refresh() {
    // A write during navigation must refresh the destination and share its outcome.
    return requestPage(current.value, pending ? background : true)
  }

  function requestPage(query: typeof displayed.value, isBackground: boolean) {
    background = isBackground
    pending ??= new Promise<boolean>(resolve => { finish = resolve })
    void fetchPage(query, ++latest)
    return pending
  }

  async function fetchPage(query: typeof displayed.value, request: number) {
    requested.value = query
    loading.value = true
    try {
      const result = await listOrders({ page: query.page, pageSize: 20, status: query.status, sort: query.sort })
      if (request !== latest) return
      const last = result.meta.totalPages
      if (last > 0 && query.page > last) return fetchPage({ ...query, page: last }, ++latest)
      displayed.value = query
      orders.value = result.data
      meta.value = result.meta
      summary.value = result.summary
      stale.value = false
      const failed = failedNavigation.value?.query
      if (!background || (failed && failed.page === query.page && failed.status === query.status && failed.sort === query.sort)) {
        failedNavigation.value = undefined
      }
    } catch (cause) {
      if (request !== latest) return
      if (background) {
        stale.value = true
      } else {
        const message = cause instanceof ApiError ? cause.message : 'Could not load orders. Please try again.'
        failedNavigation.value = { query, message }
      }
    } finally {
      if (request === latest) {
        loading.value = false
        finish(!failedNavigation.value && !stale.value)
        pending = undefined
      }
    }
  }

  function retry() {
    return failedNavigation.value ? requestPage(failedNavigation.value.query, false) : refresh()
  }

  function setFilter(status?: OrderStatus) {
    return load({ ...current.value, page: 1, status })
  }

  function setSort(sort: OrderSort) {
    return load({ ...current.value, page: 1, sort })
  }

  async function create(input: NewOrder) {
    const owner = session.value
    try {
      const order = await createOrder(input)
      if (owner === session.value) void refresh()
      return order
    } catch (cause) {
      if (owner === session.value && unknownResult(cause)) void refresh()
      throw cause
    }
  }

  function applyUpdate(order: Order, updated: Order) {
    const index = orders.value.findIndex(row => row.id === order.id)
    if (index === -1) return
    const previous = orders.value[index]
    const keys = { Pending: 'pending', 'In Progress': 'inProgress', Completed: 'completed' } as const
    if (summary.value) {
      summary.value[keys[previous.status]]--
      summary.value[keys[updated.status]]++
      summary.value.overdue += Number(updated.isOverdue) - Number(previous.isOverdue)
    }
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
    const owner = session.value
    changing.add(order.id)
    try {
      const updated = await updateOrderStatus(order.id, status, order.status)
      if (owner !== session.value) return
      applyUpdate(order, updated)
      await refresh()
      return updated
    } catch (cause) {
      if (owner === session.value && cause instanceof ApiError && [404, 409].includes(cause.status)) await refresh()
      throw cause
    } finally {
      if (owner === session.value) changing.delete(order.id)
    }
  }

  return { orders, meta, summary, filter, sort, switchingQuery, loading, failedNavigation, stale, changing, load, retry, setFilter, setSort, create, changeStatus }
})
