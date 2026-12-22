import type { openDatabase } from '../db/database.js'

export function createUserRepository(db: ReturnType<typeof openDatabase>) {
  const query = db.prepare<[string], { id: number, username: string, password_hash: string }>(
    'SELECT id, username, password_hash FROM users WHERE username = ?',
  )
  return { find: (username: string) => query.get(username) }
}
