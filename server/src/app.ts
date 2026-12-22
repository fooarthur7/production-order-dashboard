import { type AugmentedRequest, MemoryStore, rateLimit } from 'express-rate-limit'
import express from 'express'
import { InvalidCredentialsError } from './domain/auth-errors.js'
import { requireAuth } from './middleware/require-auth.js'
import { createAuthRouter } from './routes/auth.js'
import { createAuthService } from './services/auth-service.js'
import type { createUserRepository } from './repositories/user-repository.js'
import { ApiError } from './errors.js'
import { errorHandler } from './middleware/error-handler.js'
import type { createOrderRepository } from './repositories/order-repository.js'
import { createOrdersRouter } from './routes/orders.js'
import { createOrderService } from './services/order-service.js'

export function createApp(repo: ReturnType<typeof createOrderRepository>, today: () => string,
  users: ReturnType<typeof createUserRepository>, key: Uint8Array) {
  const app = express()
  app.disable('x-powered-by')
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
  const auth = createAuthService(users, key)
  app.use('/api/orders', requireAuth(auth))
  app.post('/api/auth/login', limit)
  app.use(express.json({ strict: false }))
  app.use('/api/auth', createAuthRouter(auth, release))
  const settleError: express.ErrorRequestHandler = async (error, req, _res, next) => {
    if (!(error instanceof InvalidCredentialsError)) await release(req)
    next(error)
  }
  app.use('/api/auth/login', settleError)
  app.use('/api/orders', createOrdersRouter(createOrderService(repo), today))
  app.use(() => {
    throw new ApiError(404, 'NOT_FOUND', 'Route not found.')
  })
  app.use(errorHandler)
  return app
}
