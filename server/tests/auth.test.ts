import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { request as httpRequest } from 'node:http'
import { MemoryStore } from 'express-rate-limit'
import { jwtVerify, SignJWT } from 'jose'
import request from 'supertest'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { jwtKey } from '../src/config.js'
import { openDatabase } from '../src/db/database.js'
import * as passwords from '../src/domain/password.js'
import { createOrderRepository } from '../src/repositories/order-repository.js'
import { createUserRepository } from '../src/repositories/user-repository.js'
import { createAuthService } from '../src/services/auth-service.js'
import { credentials, setup } from './session.js'

vi.setConfig({ testTimeout: 60_000 })

const path = '/api/auth/login'
let db: ReturnType<typeof openDatabase>
let server: Awaited<ReturnType<typeof setup>>

beforeEach(async () => {
  db = openDatabase(':memory:')
  server = await setup(db, createOrderRepository(db), () => '2026-12-22')
})

afterEach(() => {
  vi.restoreAllMocks()
  if (db.open) db.close()
})

test('salted scrypt verifies exact input and rejects corrupt records', async () => {
  const value = ' ' + credentials.password
  const record = await passwords.hashPassword(value)
  expect(record === await passwords.hashPassword(value)).toBe(false)
  expect(await passwords.verifyPassword(value, record)).toBe(true)
  expect(await passwords.verifyPassword(value.trim(), record)).toBe(false)
  await expect(passwords.verifyPassword(value, record.slice(1))).rejects.toThrow()
})

test('production requires a key, development generates a fresh key and both reject short values', () => {
  const production = { NODE_ENV: 'production' }
  expect(() => jwtKey(production)).toThrow(/JWT_SECRET/)
  for (const env of [{}, production]) {
    expect(() => jwtKey({ ...env, JWT_SECRET: 'x'.repeat(31) })).toThrow(/JWT_SECRET/)
    expect(jwtKey({ ...env, JWT_SECRET: 'x'.repeat(32) }).length).toBe(32)
  }
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const first = jwtKey({})
  const second = jwtKey({ JWT_SECRET: '' })
  expect(first.length).toBe(32)
  expect(second.length).toBe(32)
  expect(first.equals(second)).toBe(false)
  expect(warn).toHaveBeenCalledTimes(2)
})

test('login normalizes username only and never exposes credentials', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const verify = vi.spyOn(passwords, 'verifyPassword')
  const login = (body: object) => request(server.app).post(path).send(body)
  const success = await login({ ...credentials, username: ' manager ' }).expect(200).expect('Cache-Control', 'no-store')
  expect(success.body.user).toEqual({ username: credentials.username })
  expect(typeof success.body.token).toBe('string')
  const { payload } = await jwtVerify(success.body.token, server.key)
  expect(typeof payload.iat).toBe('number')
  expect(typeof payload.exp).toBe('number')
  expect(Number(payload.exp) - Number(payload.iat)).toBe(8 * 60 * 60)
  const wrong = await login({ ...credentials, password: credentials.password + ' ' }).expect(401)
  const unknown = await login({ ...credentials, username: 'missing' }).expect(401)
  expect(wrong.body).toEqual({ error: { code: 'INVALID_CREDENTIALS', message: 'The username or password is incorrect.' } })
  expect(unknown.body).toEqual(wrong.body)
  expect(verify.mock.calls.length).toBe(3)
  const hash = verify.mock.calls[0][1]
  for (const response of [success, wrong, unknown]) {
    expect([credentials.password, hash, server.key.toString('hex')].some(v => response.text.includes(v))).toBe(false)
  }
  expect(log.mock.calls.length).toBe(0)
})

test('the clock crossing a second during signing does not extend the lifetime', async () => {
  const auth = createAuthService(createUserRepository(db), server.key)
  const start = Math.floor(Date.now() / 1000)
  const original = SignJWT.prototype.setIssuedAt
  vi.spyOn(SignJWT.prototype, 'setIssuedAt').mockImplementation(function (this: SignJWT, value) {
    const result = original.call(this, value)
    vi.setSystemTime((start + 1) * 1000)
    return result
  })
  vi.setSystemTime(start * 1000)
  try {
    const { token } = await auth.login(credentials.username, credentials.password)
    const { payload } = await jwtVerify(token, server.key)
    expect(payload.iat).toBe(start)
    expect(payload.exp).toBe(start + 8 * 60 * 60)
  } finally {
    vi.useRealTimers()
  }
})

test('strict validation before password work', async () => {
  const decrement = vi.spyOn(MemoryStore.prototype, 'decrement')
  const verify = vi.spyOn(passwords, 'verifyPassword')
  for (const fields of [{ username: ' ' }, { password: '' }, { username: 'x'.repeat(51) },
    { password: 'x'.repeat(201) }, { password: 1 }, { role: 'admin' }]) {
    await request(server.app).post(path).send({ ...credentials, ...fields }).expect(400)
  }
  expect(verify.mock.calls.length).toBe(0)
  expect(decrement.mock.calls.length).toBe(6)
  await request(server.app).post(path).type('json').send('{').expect(400)
  expect(decrement.mock.calls.length).toBe(7)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  verify.mockRejectedValueOnce(new Error('Verification failed'))
  await request(server.app).post(path).send(credentials).expect(500)
  expect(decrement.mock.calls.length).toBe(8)
})

test('ten failures block further work, successes are free', async () => {
  const verify = vi.spyOn(passwords, 'verifyPassword')
  const attempt = () => request(server.app).post(path)
  await attempt().send(credentials).expect(200)
  for (let i = 0; i < 10; i++) {
    await attempt().send({ ...credentials, username: 'unknown' }).expect(401)
  }
  const response = await attempt().send(credentials).expect(429).expect('Retry-After', /^\d+$/)
  expect(response.headers['ratelimit-policy']).toBe('10;w=900')
  expect(response.body.error.code).toBe('TOO_MANY_ATTEMPTS')
  expect(verify.mock.calls.length).toBe(11)
})

test('a blocked parallel login does not keep the last slot after a successful login', async () => {
  const login = () => request(server.app).post(path)
  for (let i = 0; i < 9; i++) {
    await login().send({ ...credentials, password: credentials.password + ' ' }).expect(401)
  }
  await login().send({}).expect(400)
  const results = await Promise.all([login().send(credentials), login().send(credentials)])
  expect(results.map(result => result.status).sort()).toEqual([200, 429])
  await login().send(credentials).expect(200)
})

test('parallel wrong passwords reserve at most ten verification slots', async () => {
  const verify = vi.spyOn(passwords, 'verifyPassword')
  const wrong = { ...credentials, password: credentials.password + ' ' }
  const results = await Promise.all(Array.from({ length: 15 }, () => request(server.app).post(path).send(wrong)))
  expect(results.filter(result => result.status === 401)).toHaveLength(10)
  expect(results.filter(result => result.status === 429)).toHaveLength(5)
  expect(verify.mock.calls.length).toBe(10)
})

test.each([true, false])('disconnect during verification counts by result, correct=%s', async correct => {
  const listener = server.app.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const address = listener.address()
  if (!address || typeof address === 'string') throw new Error('Expected TCP listener')
  const wrong = { ...credentials, password: credentials.password + ' ' }
  const original = passwords.verifyPassword
  const verify = vi.spyOn(passwords, 'verifyPassword')
  const decrement = vi.spyOn(MemoryStore.prototype, 'decrement')
  try {
    if (correct) {
      for (let i = 0; i < 9; i++) await request(listener).post(path).send(wrong).expect(401)
    }
    for (let i = 0; i < (correct ? 1 : 10); i++) {
      const incoming = once(listener, 'request')
      const client = httpRequest({ host: '127.0.0.1', port: address.port, path, method: 'POST',
        headers: { 'Content-Type': 'application/json' } })
      client.on('error', () => {})
      verify.mockImplementationOnce(async (...args) => {
        const work = original(...args)
        client.destroy()
        await closed
        expect(decrement.mock.calls.length).toBe(0)
        return work
      })
      client.flushHeaders()
      const [, response] = await incoming
      const closed = once(response, 'close')
      const end = vi.spyOn(response, 'end')
      client.end(JSON.stringify(correct ? credentials : wrong))
      await closed
      await vi.waitFor(() => expect(end.mock.calls.length).toBe(1), { timeout: 10_000 })
      expect(response.statusCode).toBe(correct ? 200 : 401)
    }
    expect(verify.mock.calls.length).toBe(10)
    expect(decrement.mock.calls.length).toBe(correct ? 1 : 0)
    await request(listener).post(path).send(credentials).expect(correct ? 200 : 429)
    expect(verify.mock.calls.length).toBe(correct ? 11 : 10)
  } finally {
    listener.close()
  }
})

test('every order route rejects invalid credentials before parsing or database access', async () => {
  const { app, key } = server
  db.close()
  const claims = { sub: '1', username: 'Manager', iss: 'production-orders-api', aud: 'production-orders-dashboard',
    iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 60 }
  function sign(overrides = {}, secret = key) {
    return new SignJWT({ ...claims, ...overrides }).setProtectedHeader({ alg: 'HS256' }).sign(secret)
  }
  const good = await sign()
  const none = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url') + '.' + good.split('.')[1] + '.'
  const invalid = ['', 'malformed', await sign({ exp: undefined }), await sign({ exp: 1 }), await sign({}, randomBytes(32)),
    await sign({ iss: 'wrong' }), await sign({ aud: 'wrong' }), await sign({ username: 1 }),
    good.replace(/\.[^.]+$/, '.AAAA'), none]
  for (const token of invalid) {
    for (const method of ['get', 'post', 'patch'] as const) {
      const call = request(app)[method](method === 'patch' ? '/api/orders/1' : '/api/orders')
      if (token) call.set('Authorization', 'Bearer ' + token)
      const result = await call.expect(401).expect('WWW-Authenticate', 'Bearer')
      expect(result.body.error.code).toBe('UNAUTHENTICATED')
    }
  }
  await request(app).post('/api/orders').type('json').send('{').expect(401)
})
