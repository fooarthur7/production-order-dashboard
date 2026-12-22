import { beforeEach, expect, it, vi } from 'vitest'
import { signedIn } from './session'
import { ApiError, request } from '@/api/http'

const fetchMock = vi.fn<typeof fetch>()
beforeEach(signedIn)
beforeEach(() => vi.stubGlobal('fetch', fetchMock))

it('returns JSON', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ data: [] }))
  expect(await request('/api/orders')).toEqual({ data: [] })
})

it.each([
  [400, { code: 'VALIDATION_ERROR', message: 'Check the submitted fields.', fields: { quantity: 'Enter a whole number.' } }],
  [409, { code: 'STATUS_CONFLICT', message: 'Someone else changed this order. Check its current status.' }],
  [500, { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' }],
] as const)('preserves the server error for %i', async (status, error) => {
  fetchMock.mockResolvedValueOnce(Response.json({ error }, { status }))
  const result = request('/api/orders')
  await expect(result).rejects.toBeInstanceOf(ApiError)
  await expect(result).rejects.toMatchObject({ status, ...error })
})

it('handles a network failure', async () => {
  fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
  await expect(request('/api/orders')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
})

it.each([
  [200, 'INVALID_RESPONSE'],
  [400, 'INVALID_RESPONSE'],
  [500, 'SERVER_UNREACHABLE'],
] as const)('handles non-JSON %i', async (status, code) => {
  fetchMock.mockResolvedValueOnce(new Response('<html>', { status }))
  await expect(request('/api/orders')).rejects.toMatchObject({ status, code, message: expect.stringMatching(/try again/i) })
})

it('recognizes a proxy error even if it contains JSON', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ error: 'proxy' }, { status: 502 }))
  await expect(request('/api/orders')).rejects.toMatchObject({
    code: 'SERVER_UNREACHABLE', message: expect.stringMatching(/cannot be reached.*try again/i),
  })
})
