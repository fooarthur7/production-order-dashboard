import { save, session } from '@/stores/session'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export async function request<T>(
  url: string,
  init: RequestInit = {},
  matches?: (body: Record<string, unknown>) => boolean,
): Promise<T> {
  const current = /^\/api\/orders(?:[/?]|$)/.test(url) ? session.value : undefined
  if (current) init = { ...init, headers: { ...init.headers, Authorization: 'Bearer ' + current.token } }
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Check your network connection and try again.')
  }

  const { status } = response
  if (status === 401 && current && current === session.value) save(undefined, true)
  const body: unknown = await response.json().catch(() => null)
  if (isObject(body)) {
    if (response.ok && !('error' in body) && (!matches || matches(body))) return body as T
    const error = body.error
    if (!response.ok && isObject(error)) {
      const { code, message, fields } = error
      if (typeof code === 'string' && code && typeof message === 'string' && message.trim()
        && (fields === undefined || (isObject(fields) && Object.values(fields).every(v => typeof v === 'string')))) {
        throw new ApiError(status, code, message, fields as Record<string, string> | undefined)
      }
    }
  }

  if (status >= 500 && status < 600) {
    throw new ApiError(status, 'SERVER_UNREACHABLE', 'The server cannot be reached. Please try again.')
  }
  throw new ApiError(status, 'INVALID_RESPONSE', 'The server returned an unexpected response. Please try again.')
}
