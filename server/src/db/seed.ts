import { parseArgs } from 'node:util'
import { hashPassword } from '../domain/password.js'
import { databaseSettings } from '../config.js'
import { todayIn } from '../domain/calendar-date.js'
import { openDatabase } from './database.js'
import { sampleOrders } from './sample-orders.js'

async function seed() {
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
    if (process.env.NODE_ENV === 'production') {
      console.log('Skipping demo account in production.')
    } else if (!db.prepare('SELECT 1 FROM users WHERE username = ?').get('manager')) {
      const hash = await hashPassword('tfnqaxbbtGLCsJXrir2qK-Rm')
      db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?) ON CONFLICT(username) DO NOTHING')
        .run('manager', hash, new Date().toISOString())
    }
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
  await seed()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
