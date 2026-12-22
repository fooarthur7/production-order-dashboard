import { type Request, Router } from 'express'
import { z } from 'zod'
import type { createAuthService } from '../services/auth-service.js'
import { validate } from './order-schemas.js'

const body = z.strictObject({
  username: z.string('Enter your username.').trim().min(1, 'Enter your username.')
    .max(50, 'Use 50 characters or fewer for your username.'),
  password: z.string('Enter your password.').min(1, 'Enter your password.')
    .max(200, 'Use 200 characters or fewer for your password.'),
})

export function createAuthRouter(service: ReturnType<typeof createAuthService>, release: (req: Request) => Promise<void>) {
  const router = Router()

  router.post('/login', async (req, res) => {
    const { username, password } = validate(body, req.body)
    const result = await service.login(username, password)
    await release(req)
    res.set('Cache-Control', 'no-store').json(result)
  })

  return router
}
