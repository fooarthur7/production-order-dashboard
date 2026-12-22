import express from 'express'
import { ApiError } from './errors.js'
import { errorHandler } from './middleware/error-handler.js'
import type { createOrderRepository } from './repositories/order-repository.js'
import { createOrdersRouter } from './routes/orders.js'
import { createOrderService } from './services/order-service.js'

export function createApp(repo: ReturnType<typeof createOrderRepository>, today: () => string) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ strict: false }))
  app.use('/api/orders', createOrdersRouter(createOrderService(repo), today))
  app.use(() => {
    throw new ApiError(404, 'NOT_FOUND', 'Route not found.')
  })
  app.use(errorHandler)
  return app
}
