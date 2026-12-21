import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { openDatabase } from '../src/db/database.js'

let dir: string
let path: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'seed-'))
  path = join(dir, 'orders.db')
})

afterEach(() => {
  rmSync(dir, { recursive: true })
})

function seed(...args: string[]) {
  return spawnSync(process.execPath, ['--import', 'tsx', 'src/db/seed.ts', ...args], {
    encoding: 'utf8',
    env: { ...process.env, DATABASE_PATH: path, BUSINESS_TIMEZONE: 'Asia/Kuala_Lumpur' },
  })
}

function rows() {
  const db = openDatabase(path)
  try {
    return db.prepare('SELECT * FROM orders ORDER BY id').all()
  } finally {
    db.close()
  }
}

test('seeds once, refuses to overwrite, then resets to the requested count', () => {
  expect(seed().status).toBe(0)
  const original = rows()
  expect(original).toHaveLength(30)
  const refused = seed()
  expect(refused.status).toBe(1)
  expect(refused.stderr).toContain('--reset')
  expect(rows()).toEqual(original)
  expect(seed('--reset', '--count', '7').status).toBe(0)
  const reset = rows()
  expect(reset).toHaveLength(7)
  expect(reset[0]).toMatchObject({ id: 1 })
}, 15000)

test.each(['0', '1.5', '12abc', '-1'])('rejects invalid count %s', count => {
  const result = seed('--count', count)
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('--count')
})

test('an insert failure rolls back the reset', () => {
  expect(seed('--count', '2').status).toBe(0)
  const original = rows()
  const db = openDatabase(path)
  try {
    db.exec(`
      CREATE TRIGGER reject_insert BEFORE INSERT ON orders
      BEGIN SELECT RAISE(ABORT, 'insert blocked'); END;
    `)
  } finally {
    db.close()
  }
  const result = seed('--reset')
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('insert blocked')
  expect(rows()).toEqual(original)
}, 15000)
