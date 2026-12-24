import type Database from 'better-sqlite3'

export function createUserRepository(db: Database.Database) {
  const query = db.prepare<[string], { id: number, username: string, passwordHash: string }>(
    'SELECT id, username, password_hash AS passwordHash FROM users WHERE username = ?',
  )
  return { find: (username: string) => query.get(username) }
}
