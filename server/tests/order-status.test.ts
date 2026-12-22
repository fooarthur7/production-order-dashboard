import { expect, test } from 'vitest'
import { ORDER_STATUSES, type OrderStatus } from '../src/domain/order.js'
import { allowedStatuses, canChangeStatus } from '../src/domain/order-status.js'

const expected: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['In Progress'],
  'In Progress': ['Pending', 'Completed'],
  Completed: ['In Progress'],
}

for (const from of ORDER_STATUSES) {
  test.each(ORDER_STATUSES)(`${from} to %s`, to => {
    expect(allowedStatuses(from)).toEqual(expected[from])
    expect(canChangeStatus(from, to)).toBe(expected[from].includes(to))
  })
}
