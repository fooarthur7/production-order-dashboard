import express from 'express'
import { createLoginLimit } from './middleware/login-limit.js'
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
  const { limit, release, settleError } = createLoginLimit()
  const auth = createAuthService(users, key)
  app.use('/api/orders', requireAuth(auth))
  app.post('/api/auth/login', limit)
  app.use(express.json({ strict: false }))
  app.use('/api/auth', createAuthRouter(auth, release))
  app.use('/api/auth/login', settleError)
  app.use('/api/orders', createOrdersRouter(createOrderService(repo), today))
  app.use(() => {
    throw new ApiError(404, 'NOT_FOUND', 'Route not found.')
  })
  app.use(errorHandler)
  return app
}
