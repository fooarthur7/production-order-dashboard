import { beforeEach, expect, it, vi } from 'vitest'
import { signedIn, authorization } from './session'
import { createOrder, listOrders, updateOrderStatus } from '@/api/orders'

const fetchMock = vi.fn<typeof fetch>()
const order = {
  id: 7, productName: 'Valve', quantity: 5, dueDate: '2030-01-01',
  createdAt: '2026-12-22T00:00:00Z', updatedAt: '2026-12-22T00:00:00Z',
  status: 'Pending', isOverdue: false, priorityScore: 0, allowedStatuses: ['In Progress'],
}

beforeEach(signedIn)
beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async (_, init) => Response.json(init?.method === 'GET' ? {
    data: [order], meta: { page: 1, pageSize: 1, total: 1, totalPages: 1 },
    summary: { overdue: 0, pending: 1, inProgress: 0, completed: 0 },
  } : order))
  vi.stubGlobal('fetch', fetchMock)
})

it('encodes filters and omits missing options', async () => {
  await listOrders({ page: 2, pageSize: 10, status: 'In Progress' })
  expect(fetchMock).toHaveBeenCalledWith('/api/orders?page=2&pageSize=10&status=In+Progress', { method: 'GET', headers: authorization })
  await listOrders({ page: undefined })
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders', { method: 'GET', headers: authorization })
})

it('posts new orders and patches with the expected status', async () => {
  const input = { productName: 'Valve', quantity: 5, dueDate: '2030-01-01' }
  const headers = { 'Content-Type': 'application/json', ...authorization }
  await createOrder(input)
  expect(fetchMock).toHaveBeenCalledWith('/api/orders', { method: 'POST', headers, body: JSON.stringify(input) })
  await updateOrderStatus(7, 'In Progress', 'Pending')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders/7', {
    method: 'PATCH', headers, body: JSON.stringify({ status: 'In Progress', expectedStatus: 'Pending' }),
  })
})

it('rejects a success payload missing its summary', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ data: [], meta: { total: 0 } }))
  await expect(listOrders()).rejects.toMatchObject({ status: 200, code: 'INVALID_RESPONSE' })
})

it('keeps query parameters when URLSearchParams has no size getter', async () => {
  const prototype = URLSearchParams.prototype
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'size')
  try {
    Reflect.deleteProperty(prototype, 'size')
    expect('size' in prototype).toBe(false)
    await listOrders({ pageSize: 1, status: 'In Progress' })
    expect(fetchMock).toHaveBeenCalledWith('/api/orders?pageSize=1&status=In+Progress', { method: 'GET', headers: authorization })
  } finally {
    if (descriptor) Object.defineProperty(prototype, 'size', descriptor)
  }
})

it('rejects a non-2xx response even if the body is a valid order', async () => {
  fetchMock.mockResolvedValueOnce(Response.json(order, { status: 409 }))
  await expect(updateOrderStatus(7, 'In Progress', 'Pending')).rejects.toMatchObject({
    status: 409, code: 'INVALID_RESPONSE',
  })
})

it.each([-1, 101, 1.2, '1', undefined])('rejects invalid priority %s', async priorityScore => {
  fetchMock.mockResolvedValueOnce(Response.json({ ...order, priorityScore }))
  await expect(updateOrderStatus(7, 'In Progress', 'Pending')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
})
