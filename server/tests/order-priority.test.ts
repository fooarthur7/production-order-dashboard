import { expect, test } from 'vitest'
import { addDays } from '../src/domain/calendar-date.js'
import { orderPriority } from '../src/domain/order-priority.js'

const today = '2028-02-28'

test.each([
  [-1, 1, 100], [0, 1, 60], [1, 1, 58], [29, 1, 2], [30, 1, 0], [31, 1, 0],
  [0, 9999, 99], [0, 10000, 99], [30, 10000, 40], [31, 1000000, 40],
  [1, 124, 58], [1, 125, 59],
  [23, 125, 15], [23, 375, 16], [23, 625, 17], [29, 125, 3],
])('%i days and %i units score %i', (days, quantity, expected) => {
  expect(orderPriority('Pending', addDays(today, days), quantity, today)).toBe(expected)
})

test('completion takes precedence over overdue', () => {
  expect(orderPriority('Completed', addDays(today, -1), 1000000, today)).toBeNull()
})
