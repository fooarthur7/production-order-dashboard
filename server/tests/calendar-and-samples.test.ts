import { expect, test } from 'vitest'
import { todayIn, addDays } from '../src/domain/calendar-date.js'
import { ORDER_STATUSES } from '../src/domain/order.js'
import { sampleOrders } from '../src/db/sample-orders.js'

test.each([
  ['2026-12-31T15:59:59Z', '2026-12-31'],
  ['2026-12-31T16:00:00Z', '2027-01-01'],
  ['2026-12-31T23:59:59Z', '2027-01-01'],
  ['2027-01-01T00:00:00Z', '2027-01-01'],
])('Kuala Lumpur date at %s', (instant, date) => {
  expect(todayIn('Asia/Kuala_Lumpur', new Date(instant))).toBe(date)
})

test('calendar arithmetic crosses month and year boundaries', () => {
  expect(addDays('2024-03-01', -1)).toBe('2024-02-29')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})

test('the first 30 samples are repeatable and cover all statuses and overdue work', () => {
  const today = '2026-12-21'
  const orders = sampleOrders(30, today)
  expect(orders).toHaveLength(30)
  const samples = sampleOrders(100, today)
  expect(samples.slice(0, 30)).toEqual(orders)
  const earliest = addDays(today, -10)
  const latest = addDays(today, 45)
  expect(samples.every(({ dueDate }) => dueDate >= earliest && dueDate <= latest)).toBe(true)
  for (const status of ORDER_STATUSES) {
    const quantities = orders.filter(order => order.status === status).map(order => order.quantity)
    expect(Math.min(...quantities)).toBeLessThanOrEqual(100)
    expect(Math.max(...quantities)).toBeGreaterThanOrEqual(12000)
  }
  expect(new Set(orders.map(order => order.status))).toEqual(new Set(ORDER_STATUSES))
  expect(orders.some(order => order.dueDate < today && order.status !== 'Completed')).toBe(true)
})
