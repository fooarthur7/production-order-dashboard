import type { RequestHandler } from 'express'
import type { createAuthService } from '../services/auth-service.js'
import { ApiError } from '../errors.js'

export function requireAuth(service: ReturnType<typeof createAuthService>): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '')?.[1]
    if (token && await service.verify(token)) return next()
    res.set('WWW-Authenticate', 'Bearer')
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.')
  }
}
