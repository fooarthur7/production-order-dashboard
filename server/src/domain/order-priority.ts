import type { OrderStatus } from './order.js'

export function orderPriority(status: OrderStatus, dueDate: string, quantity: number, today: string) {
  if (status === 'Completed') return null
  if (dueDate < today) return 100

  // ISO date-only strings parse at UTC midnight, independent of daylight saving.
  const daysUntilDue = (Date.parse(dueDate) - Date.parse(today)) / 86400000
  const urgencyPoints = 60 * Math.max(0, 30 - daysUntilDue) / 30
  const volumePoints = 40 * Math.min(quantity, 10000) / 10000
  return Math.min(99, Math.round(urgencyPoints + volumePoints))
}
