import type { NewOrder, Order, OrderList, OrderSort, OrderStatus } from '@/types/order'
import { isObject, request } from './http'

const path = '/api/orders'

function isStatus(value: unknown) {
  return value === 'Pending' || value === 'In Progress' || value === 'Completed'
}

function isOrder(value: unknown) {
  return isObject(value) && Number.isInteger(value.id) && typeof value.productName === 'string'
    && Number.isInteger(value.quantity) && typeof value.dueDate === 'string' && isStatus(value.status)
    && typeof value.createdAt === 'string' && typeof value.updatedAt === 'string'
    && (value.priorityScore === null || (typeof value.priorityScore === 'number'
      && Number.isInteger(value.priorityScore) && value.priorityScore >= 0 && value.priorityScore <= 100))
    && typeof value.isOverdue === 'boolean'
    && Array.isArray(value.allowedStatuses) && value.allowedStatuses.every(isStatus)
}

function isOrderList({ data, meta, summary }: Record<string, unknown>) {
  return Array.isArray(data) && data.every(isOrder)
    && isObject(meta) && [meta.page, meta.pageSize, meta.total, meta.totalPages].every(Number.isInteger)
    && isObject(summary)
    && [summary.overdue, summary.pending, summary.inProgress, summary.completed].every(Number.isInteger)
}

export function listOrders(options: { page?: number, pageSize?: number, status?: OrderStatus, sort?: OrderSort } = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const query = params.toString()
  return request<OrderList>(query ? `${path}?${query}` : path, { method: 'GET' }, isOrderList)
}

export function createOrder(input: NewOrder) {
  return request<Order>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }, isOrder)
}

export function updateOrderStatus(id: number, status: OrderStatus, expectedStatus: OrderStatus) {
  return request<Order>(`${path}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, expectedStatus }),
  }, isOrder)
}
