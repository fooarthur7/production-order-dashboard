import type Database from 'better-sqlite3'
import type { NewOrder, Order, OrderStatus } from '../domain/order.js'

interface ListOptions {
  page: number
  pageSize: number
  sort?: 'priority' | 'dueDate'
  status?: OrderStatus
}

interface Summary {
  overdue: number
  pending: number
  inProgress: number
  completed: number
}

const columns = `
  id, product_name AS productName, quantity, status, due_date AS dueDate,
  created_at AS createdAt, updated_at AS updatedAt
`

export function createOrderRepository(db: Database.Database) {
  const insert = db.prepare<[string, number, string, string, string], Order>(`
    INSERT INTO orders (product_name, quantity, due_date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?) RETURNING ${columns}
  `)
  const byId = db.prepare<[number], Order>(`SELECT ${columns} FROM orders WHERE id = ?`)
  const update = db.prepare<[OrderStatus, string, number, OrderStatus], Order>(`
    UPDATE orders SET status = ?, updated_at = ?
    WHERE id = ? AND status = ? RETURNING ${columns}
  `)
  const totals = db.prepare<[string], Summary>(`
    SELECT count(*) FILTER (WHERE status <> 'Completed' AND due_date < ?) AS overdue,
           count(*) FILTER (WHERE status = 'Pending') AS pending,
           count(*) FILTER (WHERE status = 'In Progress') AS inProgress,
           count(*) FILTER (WHERE status = 'Completed') AS completed
    FROM orders
  `)

  const listInTransaction = db.transaction(({ page, pageSize, status, sort }: ListOptions, today?: string) => {
    const where = status === undefined ? '' : 'WHERE status = ?'
    const params: string[] = status === undefined ? [] : [status]
    const { total } = db.prepare<string[], { total: number }>(
      `SELECT count(*) AS total FROM orders ${where}`,
    ).get(...params)!
    const orderBy = sort === 'priority'
      ? 'order_priority(status, due_date, quantity, ?) DESC NULLS LAST, due_date, quantity DESC, id'
      : 'due_date, id'
    if (sort === 'priority') {
      if (!today) throw new Error('Priority sorting requires the business date.')
      params.push(today)
    }
    const orders = db.prepare<(string | number)[], Order>(`
      SELECT ${columns} FROM orders ${where}
      ORDER BY ${orderBy} LIMIT ? OFFSET ?
    `).all(...params, pageSize, (page - 1) * pageSize)
    return { orders, total }
  })

  return {
    create({ productName, quantity, dueDate }: NewOrder): Order {
      const now = new Date().toISOString()
      return insert.get(productName, quantity, dueDate, now, now)!
    },
    findById(id: number) {
      return byId.get(id)
    },
    list(options: ListOptions, today?: string) {
      return listInTransaction(options, today)
    },
    summary(today: string) {
      return totals.get(today)!
    },
    updateStatus(id: number, from: OrderStatus, to: OrderStatus) {
      return update.get(to, new Date().toISOString(), id, from)
    },
  }
}
