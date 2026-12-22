import type { ErrorRequestHandler } from 'express'
import { InvalidCredentialsError } from '../domain/auth-errors.js'
import { InvalidStatusTransitionError, OrderNotFoundError, StatusConflictError } from '../domain/order-errors.js'
import { ApiError } from '../errors.js'

function publicError(error: unknown) {
  if (error instanceof ApiError) return error
  if (error instanceof InvalidCredentialsError) {
    return new ApiError(401, 'INVALID_CREDENTIALS', 'The username or password is incorrect.')
  }
  if (error instanceof OrderNotFoundError) {
    return new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found.')
  }
  if (error instanceof InvalidStatusTransitionError) {
    return new ApiError(409, 'INVALID_STATUS_TRANSITION', 'This status change is not allowed.')
  }
  if (error instanceof StatusConflictError) {
    return new ApiError(409, 'STATUS_CONFLICT', 'Someone else changed this order. Check its current status.')
  }
  if (error instanceof URIError && 'status' in error && error.status === 400) {
    return new ApiError(400, 'CLIENT_ERROR', 'The request URL is malformed.')
  }
  if (error instanceof Error && 'expose' in error && error.expose === true
    && 'status' in error && typeof error.status === 'number' && Number.isInteger(error.status)
    && error.status >= 400 && error.status < 500) {
    if ('type' in error && error.type === 'entity.parse.failed') {
      return new ApiError(400, 'INVALID_JSON', 'Send valid JSON.')
    }
    return new ApiError(error.status, 'CLIENT_ERROR', 'The request could not be processed.')
  }
  console.error(error)
  return new ApiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.')
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error)
  const { status, code, message, fields } = publicError(error)
  res.status(status).json({ error: { code, message, fields } })
}
