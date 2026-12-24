import { type AugmentedRequest, MemoryStore, rateLimit } from 'express-rate-limit'
import type express from 'express'
import { InvalidCredentialsError } from '../domain/auth-errors.js'
import { ApiError } from '../errors.js'

export function createLoginLimit() {
  const store = new MemoryStore()
  // Disconnects can precede scrypt completion or prevent finish, so settle by login outcome only.
  async function release(req: express.Request) {
    const counted = req as AugmentedRequest
    const info = counted.rateLimit
    delete counted.rateLimit
    if (info?.resetTime && info.resetTime.getTime() > Date.now()) await store.decrement(info.key)
  }
  const limit = rateLimit({
    store,
    windowMs: 15 * 60 * 1000,
    limit: 10,
    legacyHeaders: false,
    standardHeaders: true,
    handler: (_req, _res, next) => next(new ApiError(429, 'TOO_MANY_ATTEMPTS',
      'Too many sign-in attempts. Try again in a few minutes.')),
  })
  const settleError: express.ErrorRequestHandler = async (error, req, _res, next) => {
    if (!(error instanceof InvalidCredentialsError)) await release(req)
    next(error)
  }
  return { limit, release, settleError }
}
