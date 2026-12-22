import request from 'supertest'
import { randomBytes } from 'node:crypto'
import { createApp } from '../src/app.js'
import type { openDatabase } from '../src/db/database.js'
import { hashPassword } from '../src/domain/password.js'
import { createUserRepository } from '../src/repositories/user-repository.js'

export const credentials = { username: 'Manager', password: randomBytes(18).toString('hex') }
const record = hashPassword(credentials.password)

export async function setup(db: ReturnType<typeof openDatabase>, repo: Parameters<typeof createApp>[0], today: () => string) {
  db.prepare('INSERT INTO users VALUES (1, ?, ?, ?)').run(credentials.username, await record, new Date().toISOString())
  const key = randomBytes(32)
  return { app: createApp(repo, today, createUserRepository(db), key), key }
}

export async function signedIn(...args: Parameters<typeof setup>) {
  const { app } = await setup(...args)
  const response = await request(app).post('/api/auth/login').send(credentials).expect(200)
  return request.agent(app).set('Authorization', 'Bearer ' + response.body.token)
}
