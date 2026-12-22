import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'
import { orderPriority } from '../domain/order-priority.js'
import { schema } from './schema.js'

export function openDatabase(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path)
  try {
    db.pragma('journal_mode = WAL')
    db.function('order_priority', { deterministic: true }, orderPriority)
    db.exec(schema)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
