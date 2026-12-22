import type { OrderStatus } from './order.js'

const transitions: Record<OrderStatus, readonly OrderStatus[]> = {
  Pending: ['In Progress'],
  'In Progress': ['Pending', 'Completed'],
  Completed: ['In Progress'],
}

export function allowedStatuses(status: OrderStatus) {
  return transitions[status]
}

export function canChangeStatus(from: OrderStatus, to: OrderStatus) {
  return allowedStatuses(from).includes(to)
}
