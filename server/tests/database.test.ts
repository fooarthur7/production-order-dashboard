import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { openDatabase } from '../src/db/database.js'
import { createOrderRepository } from '../src/repositories/order-repository.js'

const input = { productName: 'Drive shaft', quantity: 20, dueDate: '2026-02-15' }
let db: ReturnType<typeof openDatabase>
let repo: ReturnType<typeof createOrderRepository>

beforeEach(() => {
  db = openDatabase(':memory:')
  repo = createOrderRepository(db)
})

afterEach(() => {
  db.close()
})

test('first open creates the schema and reopening keeps data', () => {
  const dir = mkdtempSync(join(tmpdir(), 'orders-'))
  const path = join(dir, 'nested', 'orders.db')
  try {
    const file = openDatabase(path)
    try {
      expect(file.pragma('journal_mode', { simple: true })).toBe('wal')
      expect(file.pragma('index_list(orders)')).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'idx_orders_due' }),
        expect.objectContaining({ name: 'idx_orders_status_due' }),
      ]))
      createOrderRepository(file).create(input)
    } finally {
      file.close()
    }
    const reopened = openDatabase(path)
    try {
      expect(createOrderRepository(reopened).findById(1)).toMatchObject(input)
    } finally {
      reopened.close()
    }
  } finally {
    rmSync(dir, { recursive: true })
  }
})

test.each([
  { quantity: 0 }, { quantity: 1000001 }, { quantity: 1.5 },
  { productName: '' }, { productName: 'x'.repeat(121) },
  { status: 'Unknown' }, { dueDate: '2026-02-30' }, { dueDate: '2026-2-3' },
])('SQLite rejects %o', (invalid) => {
  const row = { ...input, status: 'Pending', ...invalid }
  const insert = db.prepare(`
    INSERT INTO orders (product_name, quantity, status, due_date, created_at, updated_at)
    VALUES (@productName, @quantity, @status, @dueDate, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
  `)
  expect(() => insert.run(row)).toThrow(/constraint|cannot store/i)
})

test('creates a pending order with UTC timestamps', () => {
  const order = repo.create(input)
  expect(order).toMatchObject({ ...input, id: 1, status: 'Pending' })
  expect(new Date(order.createdAt).toISOString()).toBe(order.createdAt)
  expect(order.updatedAt).toBe(order.createdAt)
  expect(repo.findById(order.id)).toEqual(order)
})

test('pages follow due date then id, with totals for the selected status', () => {
  const late = repo.create({ ...input, dueDate: '2026-03-01' })
  const a = repo.create(input)
  const b = repo.create(input)
  const c = repo.create(input)
  const done = repo.updateStatus(b.id, 'Pending', 'Completed')
  expect(repo.list({ page: 1, pageSize: 2 })).toEqual({ orders: [a, done], total: 4 })
  expect(repo.list({ page: 2, pageSize: 2 })).toEqual({ orders: [c, late], total: 4 })
  expect(repo.list({ page: 3, pageSize: 2 })).toEqual({ orders: [], total: 4 })
  expect(repo.list({ page: 1, pageSize: 2, status: 'Pending' }))
    .toEqual({ orders: [a, c], total: 3 })
})

test('summary excludes completed and due-today orders from overdue', () => {
  const today = '2026-02-16'
  repo.create({ ...input, dueDate: today })
  repo.create(input)
  repo.updateStatus(repo.create(input).id, 'Pending', 'In Progress')
  repo.updateStatus(repo.create(input).id, 'Pending', 'Completed')
  expect(repo.summary(today)).toEqual({ overdue: 2, pending: 2, inProgress: 1, completed: 1 })
})

test('only updates a matching id and current status', ({ onTestFinished }) => {
  vi.useFakeTimers({ now: new Date('2026-02-01T00:00:00Z') })
  onTestFinished(() => { vi.useRealTimers() })
  const order = repo.create(input)
  vi.advanceTimersByTime(1000)
  const changed = repo.updateStatus(order.id, 'Pending', 'In Progress')
  expect(changed?.updatedAt).toBe('2026-02-01T00:00:01.000Z')
  expect(changed).toMatchObject({ id: order.id, status: 'In Progress' })
  expect(repo.updateStatus(order.id, 'Pending', 'Completed')).toBeUndefined()
  expect(repo.updateStatus(999, 'In Progress', 'Completed')).toBeUndefined()
  expect(repo.findById(order.id)).toEqual(changed)
})
