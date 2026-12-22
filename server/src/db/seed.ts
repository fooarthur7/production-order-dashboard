import { parseArgs } from 'node:util'
import { databaseSettings } from '../config.js'
import { todayIn } from '../domain/calendar-date.js'
import { openDatabase } from './database.js'
import { sampleOrders } from './sample-orders.js'

function seed() {
  const { values } = parseArgs({
    options: {
      count: { type: 'string', default: '30' },
      reset: { type: 'boolean' },
    },
  })
  const count = Number(values.count)
  if (!/^\d+$/.test(values.count) || !Number.isSafeInteger(count) || count < 1) {
    throw new Error('--count must be a positive integer')
  }

  const { databasePath, timeZone } = databaseSettings()
  const today = todayIn(timeZone)
  const db = openDatabase(databasePath)
  try {
    const populate = db.transaction(() => {
      if (values.reset) {
        db.prepare('DELETE FROM orders').run()
        db.prepare("DELETE FROM sqlite_sequence WHERE name = 'orders'").run()
      } else if (db.prepare('SELECT 1 FROM orders LIMIT 1').get()) {
        throw new Error('Orders already exist. Use --reset to replace them.')
      }
      const insert = db.prepare(`
        INSERT INTO orders (product_name, quantity, status, due_date, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      const now = new Date().toISOString()
      for (const order of sampleOrders(count, today)) {
        insert.run(order.productName, order.quantity, order.status, order.dueDate, now, now)
      }
    })
    populate.immediate()
    console.log(`Seeded ${count} orders.`)
  } finally {
    db.close()
  }
}

try {
  seed()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
