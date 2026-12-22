import request from 'supertest'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { openDatabase } from '../src/db/database.js'
import { ORDER_STATUSES } from '../src/domain/order.js'
import { createOrderRepository } from '../src/repositories/order-repository.js'

const url = '/api/orders'
const input = { productName: 'Pump', quantity: 5, dueDate: '2026-02-15' }
const yesterday = '2026-02-14'
let today: string
let db: ReturnType<typeof openDatabase>
let repo: ReturnType<typeof createOrderRepository>
let app: ReturnType<typeof createApp>

beforeEach(() => {
  today = input.dueDate
  db = openDatabase(':memory:')
  repo = createOrderRepository(db)
  app = createApp(repo, () => today)
})

afterEach(() => {
  vi.restoreAllMocks()
  db.close()
})

function error(code: string) {
  return { error: { code, message: expect.any(String) } }
}

function validation(...keys: string[]) {
  return {
    error: {
      ...error('VALIDATION_ERROR').error,
      fields: Object.fromEntries(keys.map(key => [key, expect.any(String)])),
    },
  }
}

for (const from of ORDER_STATUSES) {
  test.each(ORDER_STATUSES)(`PATCH ${from} to %s`, async to => {
    const { id } = repo.create(input)
    const original = repo.updateStatus(id, 'Pending', from)
    const response = await request(app).patch(`${url}/${id}`).send({ status: to })
    const allowed = (from === 'In Progress') !== (to === 'In Progress')
    if (allowed) {
      expect(response.status).toBe(200)
      expect(repo.findById(id)?.status).toBe(to)
      expect(response.body).toEqual({
        ...repo.findById(id), isOverdue: false,
        allowedStatuses: to === 'In Progress' ? ['Pending', 'Completed'] : ['In Progress'],
      })
    } else {
      expect(response.status).toBe(409)
      expect(response.body).toEqual(error('INVALID_STATUS_TRANSITION'))
      expect(repo.findById(id)).toEqual(original)
    }
  })
}

test.each([{ expectedStatus: 'Pending' }, {}])('accepts a matching or omitted expected status %j', async extra => {
  const { id } = repo.create(input)
  await request(app).patch(url + '/' + id).send({ status: 'In Progress', ...extra }).expect(200)
  expect(repo.findById(id)?.status).toBe('In Progress')
})

test.each(['In Progress', 'Pending'])('checks a stale expected status before transition to %s', async status => {
  const { id } = repo.create(input)
  repo.updateStatus(id, 'Pending', 'In Progress')
  const saved = repo.updateStatus(id, 'In Progress', 'Completed')
  const response = await request(app).patch(url + '/' + id).send({ status, expectedStatus: 'Pending' }).expect(409)
  expect(response.body).toEqual(error('STATUS_CONFLICT'))
  expect(repo.findById(id)).toEqual(saved)
})

test('rejects an invalid expected status', async () => {
  const order = repo.create(input)
  const response = await request(app).patch(url + '/' + order.id)
    .send({ status: 'In Progress', expectedStatus: 'Done' }).expect(400)
  expect(response.body).toEqual(validation('expectedStatus'))
  expect(repo.findById(order.id)).toEqual(order)
})

test('a competing update after the read causes a conflict', async () => {
  const { id } = repo.create(input)
  repo.updateStatus(id, 'Pending', 'In Progress')
  const update = repo.updateStatus
  vi.spyOn(repo, 'updateStatus').mockImplementationOnce((id, from, to) => {
    update(id, 'In Progress', 'Pending')
    return update(id, from, to)
  })
  const response = await request(app).patch(`${url}/${id}`).send({ status: 'Completed' }).expect(409)
  expect(response.body).toEqual(error('STATUS_CONFLICT'))
  expect(repo.findById(id)?.status).toBe('Pending')
})

test.each([
  [' X ', 1], ['\tPump\n', 5], ['a'.repeat(120), 1000000], ['😀'.repeat(120), 5],
] as const)('creates and trims %s with quantity %i', async (productName, quantity) => {
  const body = { ...input, productName, quantity }
  const response = await request(app).post(url).send(body).expect(201)
  expect(response.body).toEqual({
    ...body, productName: productName.trim(), id: 1, status: 'Pending',
    createdAt: expect.any(String), updatedAt: expect.any(String),
    isOverdue: false, allowedStatuses: ['In Progress'],
  })
  const list = await request(app).get(url).expect(200)
  expect(list.body.data).toEqual([response.body])
})

test.each([
  { productName: '  ' }, { productName: 'x'.repeat(121) }, { productName: '😀'.repeat(121) },
  { productName: 'Pu\u0000mp' }, { productName: 'Pu\tmp' },
  { quantity: 0 }, { quantity: 1000001 }, { quantity: 1.5 }, { quantity: '5' },
  { dueDate: yesterday }, { dueDate: '2026-02-30' }, { dueDate: '2026-3-1' },
  { status: 'Completed' }, { extra: 1, other: 2 },
  { productName: '', quantity: null, dueDate: 'bad' },
])('rejects %o without inserting', async invalid => {
  const response = await request(app).post(url).send({ ...input, ...invalid }).expect(400)
  expect(response.body).toEqual(validation(...Object.keys(invalid)))
  expect(repo.findById(1)).toBeUndefined()
})

test.each(['null', '"Pump"', '[]'])('POST and PATCH reject non-object JSON %s', async body => {
  const post = await request(app).post(url).type('json').send(body).expect(400)
  const patch = await request(app).patch(url + '/1').type('json').send(body).expect(400)
  expect(post.body).toEqual(validation('body'))
  expect(patch.body).toEqual(validation('body'))
})

test('missing body', async () => {
  const response = await request(app).post(url).expect(400)
  expect(response.body).toEqual(validation('body'))
})

test('PATCH checks status and rejects extra fields before looking up the order', async () => {
  const response = await request(app).patch(url + '/1').send({ status: 'Done', id: 2 }).expect(400)
  expect(response.body).toEqual(validation('status', 'id'))
})

test('empty list uses defaults and ignores unknown parameters', async () => {
  const response = await request(app).get(url + '?unknown=1').expect(200)
  expect(response.headers).not.toHaveProperty('x-powered-by')
  expect(response.body).toEqual({
    data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    summary: { overdue: 0, pending: 0, inProgress: 0, completed: 0 },
  })
})

test('paging and filtering leave the summary global', async () => {
  const late = { ...input, dueDate: yesterday }
  repo.create(late)
  const current = repo.create(input)
  repo.updateStatus(repo.create(late).id, 'Pending', 'Completed')
  repo.updateStatus(repo.create(late).id, 'Pending', 'In Progress')
  const page = await request(app).get(url + '?page=2&pageSize=1&status=Pending').expect(200)
  expect(page.body).toEqual({
    data: [{ ...current, isOverdue: false, allowedStatuses: ['In Progress'] }],
    meta: { page: 2, pageSize: 1, total: 2, totalPages: 2 },
    summary: { overdue: 2, pending: 2, inProgress: 1, completed: 1 },
  })
  const last = await request(app).get(url + '?page=2&pageSize=3').expect(200)
  expect(last.body.meta).toEqual({ page: 2, pageSize: 3, total: 4, totalPages: 2 })
  expect(last.body.data).toHaveLength(1)
  const past = await request(app).get(url + '?page=1000000&pageSize=100').expect(200)
  expect(past.body.data).toEqual([])
  expect(past.body.meta.total).toBe(4)
})

test('the business date changes between requests, completed orders never become overdue', async () => {
  repo.create(input)
  repo.updateStatus(repo.create(input).id, 'Pending', 'Completed')
  const first = await request(app).get(url).expect(200)
  expect(first.body.data[0].isOverdue).toBe(false)
  today = '2026-02-16'
  const next = await request(app).get(url).expect(200)
  expect(next.body.data[0].isOverdue).toBe(true)
  expect(next.body.data[1].isOverdue).toBe(false)
  expect(next.body.summary.overdue).toBe(1)
  await request(app).post(url).send(input).expect(400)
})

test.each([
  'page=0', 'page=1000001', 'page=1.5', 'page=1&page=2', 'page=',
  'pageSize=0', 'pageSize=101', 'pageSize=abc', 'status=pending',
])('invalid query %s', async query => {
  const response = await request(app).get(url + '?' + query).expect(400)
  expect(response.body).toEqual(validation(query.split('=')[0]))
})

test.each(['1.5', '0x1', '1e3', 'abc', '0', '-1', '9007199254740992'])('invalid id %s', async id => {
  const response = await request(app).patch(url + '/' + id).send({ status: 'Pending' }).expect(400)
  expect(response.body).toEqual(validation('id'))
})

test('missing order and unknown route have distinct codes', async () => {
  const missing = await request(app).patch(url + '/1').send({ status: 'Pending' }).expect(404)
  expect(missing.body).toEqual(error('ORDER_NOT_FOUND'))
  const unknown = await request(app).get('/api/unknown').expect(404)
  expect(unknown.body).toEqual(error('NOT_FOUND'))
})

test('exposed parser errors keep their client status', async () => {
  const malformed = await request(app).post(url).type('json').send('{').expect(400)
  expect(malformed.body).toEqual(error('INVALID_JSON'))
  const large = await request(app).post(url).send({ productName: 'x'.repeat(110000) }).expect(413)
  expect(large.body).toEqual(error('CLIENT_ERROR'))
})

test('malformed URLs return a client error without logging', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const get = await request(app).get(url + '/%E0%A4%A').expect(400)
  const patch = await request(app).patch(url + '/%FF').expect(400)
  expect(get.body).toEqual(error('CLIENT_ERROR'))
  expect(patch.body).toEqual(error('CLIENT_ERROR'))
  expect(log).not.toHaveBeenCalled()
})

test.each([{}, { status: 404 }])('internal details go only to the server log for %o', async props => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const failure = Object.assign(new Error('private database details'), props)
  vi.spyOn(repo, 'list').mockImplementation(() => { throw failure })
  const response = await request(app).get(url).expect(500)
  expect(response.body).toEqual(error('INTERNAL_ERROR'))
  expect(response.text).not.toContain(failure.message)
  expect(log).toHaveBeenCalledWith(failure)
})
