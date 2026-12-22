import { randomUUID } from 'node:crypto'
import { errors, jwtVerify, SignJWT } from 'jose'
import { InvalidCredentialsError } from '../domain/auth-errors.js'
import { verifyPassword } from '../domain/password.js'
import type { createUserRepository } from '../repositories/user-repository.js'

const issuer = 'production-orders-api'
const audience = 'production-orders-dashboard'
const dummy = ['scrypt', 32768, 8, 3, '0'.repeat(32), '0'.repeat(64)].join('$')

export function createAuthService(users: ReturnType<typeof createUserRepository>, key: Uint8Array) {
  async function login(username: string, password: string) {
    const user = users.find(username)
    const matches = await verifyPassword(password, user ? user.password_hash : dummy)
    if (!user || !matches) throw new InvalidCredentialsError()

    const now = Math.floor(Date.now() / 1000)
    const token = await new SignJWT({ username: user.username }).setProtectedHeader({ alg: 'HS256' })
      .setSubject(String(user.id)).setIssuer(issuer).setAudience(audience)
      .setJti(randomUUID()).setIssuedAt(now).setExpirationTime(now + 8 * 60 * 60).sign(key)
    return { token, user: { username: user.username } }
  }

  async function verify(token: string) {
    try {
      const { payload } = await jwtVerify(token, key, {
        algorithms: ['HS256'], issuer, audience, requiredClaims: ['exp', 'iat', 'sub'],
      })
      return typeof payload.sub === 'string' && /^\d+$/.test(payload.sub)
        && typeof payload.username === 'string' && !!payload.username.trim()
    } catch (error) {
      if (!(error instanceof errors.JOSEError)) throw error
      return false
    }
  }

  return { login, verify }
}
