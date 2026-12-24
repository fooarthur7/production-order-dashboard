import { Router } from 'express'
import type { createOrderService } from '../services/order-service.js'
import { changeStatusBody, createOrderBody, idParams, listQuery } from './order-schemas.js'
import { validate } from './validate.js'

export function createOrdersRouter(service: ReturnType<typeof createOrderService>, today: () => string) {
  const router = Router()

  router.get('/', (req, res) => {
    res.json(service.list(validate(listQuery, req.query), today()))
  })

  router.post('/', (req, res) => {
    const date = today()
    const input = validate(createOrderBody(date), req.body)
    res.status(201).json(service.create(input, date))
  })

  router.patch('/:id', (req, res) => {
    const { id } = validate(idParams, req.params)
    const { status, expectedStatus } = validate(changeStatusBody, req.body)
    res.json(service.changeStatus(id, status, today(), expectedStatus))
  })

  return router
}
