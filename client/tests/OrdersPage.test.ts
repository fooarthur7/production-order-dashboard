import { createPinia, setActivePinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useOrdersStore } from '@/stores/orders'
import { signOut } from '@/stores/auth'
import { signedIn, authorization } from './session'
import OrdersView from '@/views/OrdersView.vue'
import type { Order } from '@/types/order'

const fetchMock = vi.fn<typeof fetch>()
const pending: Order = {
  id: 42, productName: 'Valve', quantity: 12345, dueDate: '2026-12-23',
  createdAt: '2026-12-22T00:00:00Z', updatedAt: '2026-12-22T00:00:00Z',
  status: 'Pending', allowedStatuses: ['In Progress'], isOverdue: true, priorityScore: 100,
}
const active: Order = { ...pending, status: 'In Progress', allowedStatuses: ['Pending', 'Completed'] }
const completed: Order = { ...pending, status: 'Completed', isOverdue: false, priorityScore: null }

function list(data = [pending], page = 1, total = data.length) {
  return Response.json({
    data, meta: { page, total, totalPages: Math.ceil(total / 20), pageSize: 20 },
    summary: { pending: 1, inProgress: data.filter(row => row.status === 'In Progress').length, completed: 0, overdue: 1 },
  })
}

function delay() {
  let resolve!: (response: Response) => void
  fetchMock.mockReturnValueOnce(new Promise(done => { resolve = done }))
  return resolve
}

enableAutoUnmount(afterEach)
beforeEach(signedIn)
beforeEach(() => vi.stubGlobal('fetch', fetchMock.mockReset()))

function get<T extends HTMLElement = HTMLElement>(selector: string) {
  const el = document.querySelector<T>(selector)
  if (!el) throw new Error('Missing ' + selector)
  return el
}

function button(label: string) {
  const el = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === label)
  if (!el) throw new Error('Missing ' + label)
  return el
}

async function click(label: string) {
  const el = button(label)
  el.focus()
  el.click()
  await flushPromises()
  return el
}

async function visit(response = list()) {
  fetchMock.mockResolvedValueOnce(response)
  const view = mount(OrdersView, { attachTo: document.body, global: { plugins: [createPinia()] } })
  expect(view.text()).toContain('Loading orders')
  await flushPromises()
  return view
}

it('renders one named table, all columns, formatted values and only the returned actions', async () => {
  const view = await visit(list([pending, { ...active, id: 123456 }, { ...completed, id: 3 }, { ...pending, id: 4, allowedStatuses: [] }]))
  expect(view.findAll('table')).toHaveLength(1)
  expect(view.get('table').attributes('aria-label')).toBe('Production orders')
  expect(view.findAll('th').map(el => el.text())).toEqual(['Order ID', 'Product name', 'Quantity', 'Status', 'Due date', 'Priority', 'Update status'])
  const row = view.get('tbody tr')
  const cells = row.findAll('[role=cell]')
  expect(cells).toHaveLength(7)
  expect(cells[5].text()).toBe('Priority 100')
  for (const value of ['PO-00042', 'Valve', '12,345', 'Pending', '23 Dec 2026', 'Overdue']) expect(row.text()).toContain(value)
  expect(view.findAll('tbody button').map(b => b.attributes('aria-label'))).toEqual([
    'Start PO-00042', 'Back to pending PO-123456', 'Complete PO-123456', 'Reopen PO-00003',
  ])
})

it('retains rows during paging, resets the page on filtering and ignores stale results', async () => {
  const view = await visit(list([pending], 1, 5000))
  await click('Previous')
  expect(fetchMock).toHaveBeenCalledTimes(1)
  const respond = delay()
  await click('Next')
  expect(view.get('tbody').text()).toContain('Valve')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=2&pageSize=20&sort=priority', { method: 'GET', headers: authorization })
  respond(list([pending], 2, 5000))
  await flushPromises()
  expect(document.activeElement).toBe(get('h2'))
  expect(get('nav').textContent).toContain('Page 2 of 250, 5,000 orders')
  const slow = delay()
  await click('Pending')
  fetchMock.mockResolvedValueOnce(list([active]))
  const filter = await click('In Progress')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=1&pageSize=20&status=In+Progress&sort=priority', { method: 'GET', headers: authorization })
  slow(list([pending]))
  await flushPromises()
  expect(document.activeElement).toBe(filter)
  expect(filter.getAttribute('aria-pressed')).toBe('true')
  expect(view.get('tbody').text()).toContain('Complete')
  expect(button('Next').getAttribute('aria-disabled')).toBe('true')
})

it('loads the last remaining page without taking focus back', async () => {
  await visit(list([pending], 1, 21))
  const respond = delay()
  await click('Next')
  button('All').focus()
  fetchMock.mockResolvedValueOnce(list([active]))
  respond(list([], 2, 1))
  await flushPromises()
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=1&pageSize=20&sort=priority', { method: 'GET', headers: authorization })
  expect(button('Complete')).toBeTruthy()
  expect(document.activeElement).toBe(button('All'))
})

it.each(['Next', 'Retry', 'Show all orders'])('restores focus when Safari leaves focus elsewhere on %s', async label => {
  await visit(list([pending], 1, 21))
  if (label !== 'Next') {
    fetchMock.mockResolvedValueOnce(label === 'Retry' ? failure() : list([]))
    await click('Completed')
  }

  const heading = get('#orders-heading')
  const scroll = vi.fn()
  heading.scrollIntoView = scroll
  const respond = delay()
  button('New order').focus()
  button(label).click()
  await nextTick()
  expect(document.activeElement).toBe(button('New order'))
  respond(label === 'Next' ? list([pending], 2, 21) : list())
  await flushPromises()

  if (label === 'Next') {
    expect(document.activeElement).toBe(heading)
    expect(scroll).toHaveBeenCalledTimes(1)
  } else {
    expect(document.activeElement).toBe(label === 'Retry' ? get('[aria-label="Order summary"]') : button('All'))
  }
})

it('shows the filtered empty state and clears the filter', async () => {
  const view = await visit()
  fetchMock.mockResolvedValueOnce(list([])).mockResolvedValueOnce(list())
  await click('Completed')
  expect(view.text()).toContain('No orders with this status.')
  await click('Show all orders')
  expect(button('All').getAttribute('aria-pressed')).toBe('true')
  expect(button('Start')).toBeTruthy()
})

it('locks only the changing row, refreshes counts and focuses the first new action', async () => {
  const view = await visit(list([pending, { ...completed, id: 5 }]))
  const region = get('[aria-live=polite]')
  const respond = delay()
  const start = await click('Start')
  start.click()
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(button('Reopen').getAttribute('aria-disabled')).toBe('false')
  fetchMock.mockResolvedValueOnce(list([active]))
  respond(Response.json(active))
  await flushPromises()
  expect(fetchMock).toHaveBeenCalledTimes(3)
  expect(document.activeElement).toBe(button('Back to pending'))
  expect(view.findAll('dd')[2].text()).toBe('1')
  expect(region.textContent).toBe('PO-00042 moved to In Progress.')
  await click('Close')
  expect(region.textContent).toBe('')
})

it('focuses the heading when a changed order leaves the filter', async () => {
  await visit()
  fetchMock.mockResolvedValueOnce(list()).mockResolvedValueOnce(Response.json(active)).mockResolvedValueOnce(list([]))
  await click('Pending')
  await click('Start')
  expect(document.activeElement).toBe(get('h2'))
})

it('keeps the returned status after a failed refresh and respects moved focus', async () => {
  await visit()
  const respond = delay()
  await click('Start')
  button('All').focus()
  fetchMock.mockRejectedValueOnce(new Error('offline'))
  respond(Response.json(active))
  await flushPromises()
  expect(button('Complete')).toBeTruthy()
  expect(button('Retry')).toBeTruthy()
  expect(document.activeElement).toBe(button('All'))
})

it.each([404, 409])('reloads after %i and preserves the message and button focus', async status => {
  await visit()
  const region = get('[aria-live=assertive]')
  fetchMock.mockResolvedValueOnce(Response.json({ error: { code: 'CONFLICT', message: 'Order unavailable.' } }, { status }))
    .mockResolvedValueOnce(list())
  const start = await click('Start')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=1&pageSize=20&sort=priority', { method: 'GET', headers: authorization })
  expect(fetchMock).toHaveBeenCalledTimes(3)
  expect(region.textContent).toBe('PO-00042: Order unavailable.')
  expect(document.activeElement).toBe(start)
})

function fill(name = 'Valve', quantity = '1', date = '2099-12-31') {
  for (const [id, value] of Object.entries({ productName: name, quantity, dueDate: date })) {
    const input = get<HTMLInputElement>('#' + id)
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
}

async function openForm() {
  await visit()
  const trigger = await click('New order')
  expect(get('form').hasAttribute('novalidate')).toBe(true)
  expect(get('#dueDate').getAttribute('min')).toBe(new Date().toLocaleDateString('sv-SE'))
  expect(get('#dueDate').getAttribute('max')).toBe('9999-12-31')
  return trigger
}

function fieldError(id: string) {
  const input = get('#' + id)
  expect(input.getAttribute('aria-invalid')).toBe('true')
  return get('#' + input.getAttribute('aria-describedby')).textContent
}

it('validates all fields, including controls, code points, whole numbers and calendar dates', async () => {
  await openForm()
  fill('  ', '0', '2099-02-29')
  await click('Create order')
  expect(document.activeElement).toBe(get('#productName'))
  expect(fieldError('productName')).toBe('Enter a product name.')
  expect(fieldError('quantity')).toContain('whole number')
  expect(fieldError('dueDate')).toBe('Choose a due date.')
  fill('Valve', '1', '10000-01-01')
  await click('Create order')
  expect(fieldError('dueDate')).toBe('Enter a valid date in YYYY-MM-DD format.')
  fill('A\u0001B', '1.5', '2000-01-01')
  await click('Create order')
  expect(fieldError('productName')).toContain('control characters')
  expect(fieldError('quantity')).toContain('whole number')
  expect(fieldError('dueDate')).toContain('today')
  fill('😀'.repeat(121), '1000001')
  await click('Create order')
  expect(fieldError('productName')).toContain('120')
  expect(fieldError('quantity')).toContain('whole number')
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

it('shows server field errors in form order, and general errors inside the dialog', async () => {
  await openForm()
  fill()
  const error = { code: 'VALIDATION_ERROR', message: 'Check your order.' }
  fetchMock.mockResolvedValueOnce(Response.json({ error: { ...error, fields: {
    dueDate: 'Date has passed.', quantity: 'Too many units.',
  } } }, { status: 400 })).mockResolvedValueOnce(Response.json({ error }, { status: 400 }))
  await click('Create order')
  expect(fieldError('quantity')).toBe('Too many units.')
  expect(fieldError('dueDate')).toBe('Date has passed.')
  expect(document.activeElement).toBe(get('#quantity'))
  await click('Create order')
  expect(get('form [role=alert]').textContent).toBe(error.message)
})

it.each(['Cancel', 'Escape'])('discards the draft and errors on %s', async action => {
  await openForm()
  if (action === 'Cancel') {
    fill('Valve', '0')
    await click('Create order')
    expect(fieldError('quantity')).toContain('whole number')
    await click('Cancel')
  } else {
    fill()
    fetchMock.mockResolvedValueOnce(failure(400, 'Check your order.'))
    await click('Create order')
    expect(get('form [role=alert]').textContent).toBe('Check your order.')
    get('[role=dialog]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  }
  await vi.waitFor(() => expect(document.querySelector('form')).toBeNull())
  await click('New order')
  expect(Array.from(document.querySelectorAll('input'), el => el.value)).toEqual(['', '', ''])
  expect(document.querySelector('[aria-invalid="true"]')).toBeNull()
  expect(get('form [role=alert]').textContent).toBe('')
})

it('submits once, prevents dismissal while saving, clears on success and restores focus', async () => {
  const trigger = await openForm()
  const name = '😀'.repeat(120)
  const date = new Date().toLocaleDateString('sv-SE')
  fill(' ' + name + ' ', '1000000', date)
  const respond = delay()
  await click('Create order')
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({ productName: name, quantity: 1000000, dueDate: date })
  button('Creating...').click()
  get('[role=dialog]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await nextTick()
  await click('Cancel')
  expect(get('form')).toBeTruthy()
  expect(fetchMock).toHaveBeenCalledTimes(2)
  fetchMock.mockResolvedValueOnce(list())
  respond(Response.json({ ...pending, productName: name }, { status: 201 }))
  await vi.waitFor(() => expect(document.activeElement).toBe(trigger))
  expect(fetchMock).toHaveBeenCalledTimes(3)
  expect(get('[aria-live=polite]').textContent).toContain('PO-00042 created for ' + name)
  await click('New order')
  expect(Array.from(document.querySelectorAll('input'), el => el.value)).toEqual(['', '', ''])
})

it.each(['offline', '5xx', 'unreadable'])('keeps input and reloads behind the dialog for %s', async kind => {
  await openForm()
  fill()
  if (kind === 'offline') fetchMock.mockRejectedValueOnce(new Error('offline'))
  else if (kind === '5xx') fetchMock.mockResolvedValueOnce(Response.json({ error: { code: 'ERROR', message: 'Server error' } }, { status: 500 }))
  else fetchMock.mockResolvedValueOnce(new Response('not JSON'))
  fetchMock.mockResolvedValueOnce(list([active]))
  await click('Create order')
  expect(get('form').textContent).toContain('may already have been saved. Check the list before trying again.')
  expect(button('Complete')).toBeTruthy()
  get('.bg-overlay').click()
  await nextTick()
  expect(get<HTMLInputElement>('#productName').value).toBe('Valve')
  await click('Cancel')
  await vi.waitFor(() => expect(document.querySelector('form')).toBeNull())
  await click('New order')
  expect(Array.from(document.querySelectorAll('input'), el => el.value)).toEqual(['Valve', '1', '2099-12-31'])
})

async function submitWithUnknownResult() {
  await openForm()
  fill()
  fetchMock.mockResolvedValueOnce(failure()).mockResolvedValueOnce(list())
  await click('Create order')
  expect(get('form [role=alert]').textContent).toContain('may already have been saved')
}

async function cancelAndReopen() {
  await click('Cancel')
  await vi.waitFor(() => expect(document.querySelector('form')).toBeNull())
  await click('New order')
}

it('keeps the draft and warning for only one close after an unknown result', async () => {
  await submitWithUnknownResult()
  get('[role=dialog]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await vi.waitFor(() => expect(document.querySelector('form')).toBeNull())
  await click('New order')
  expect(Array.from(document.querySelectorAll('input'), el => el.value)).toEqual(['Valve', '1', '2099-12-31'])
  expect(get('form [role=alert]').textContent).toContain('may already have been saved')
  await cancelAndReopen()
  expect(Array.from(document.querySelectorAll('input'), el => el.value)).toEqual(['', '', ''])
  expect(get('form [role=alert]').textContent).toBe('')
})

it('discards the draft when a retry returns 400 after an unknown result', async () => {
  await submitWithUnknownResult()
  fetchMock.mockResolvedValueOnce(failure(400, 'Check your order.'))
  await click('Create order')
  expect(get('form [role=alert]').textContent).toBe('Check your order.')
  await cancelAndReopen()
  expect(Array.from(document.querySelectorAll('input'), el => el.value)).toEqual(['', '', ''])
  expect(get('form [role=alert]').textContent).toBe('')
})

function failure(status = 500, message = 'Unavailable.') {
  return Response.json({ error: { code: 'ERROR', message } }, { status })
}

it.each(['Completed', 'Next'])('restores the displayed query after failed %s and retries the requested query', async action => {
  await visit()
  fetchMock.mockResolvedValueOnce(list([pending], 1, 21))
  await click('Pending')
  const respond = delay()
  await click(action)
  const paging = action === 'Next'
  const status = paging ? 'Pending' : 'Completed'
  expect(button(status).getAttribute('aria-pressed')).toBe('true')
  respond(failure())
  await flushPromises()
  expect(get('[aria-pressed=true]').textContent).toBe('Pending')
  expect(get('nav').textContent).toContain('Page 1 of 2, 21 orders')
  expect(get('tbody').textContent).toContain('Valve')
  fetchMock.mockResolvedValueOnce(list([{ ...(paging ? pending : completed), productName: 'Pump' }], paging ? 2 : 1, 21))
  await click('Retry')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=' + (paging ? 2 : 1) + '&pageSize=20&status=' + status + '&sort=priority', { method: 'GET', headers: authorization })
  expect(get('[aria-pressed=true]').textContent).toBe(status)
  expect(get('nav').textContent).toContain(paging ? 'Page 2 of 2' : 'Page 1 of 2')
  expect(get('tbody').textContent).toContain('Pump')
})

it.each([
  ['Start', pending, active],
  ['Back to pending', active, pending],
  ['Complete', active, completed],
  ['Reopen', completed, active],
] as const)('sends the requested status and displays it for %s', async (label, from, to) => {
  await visit(list([from]))
  fetchMock.mockResolvedValueOnce(Response.json(to)).mockResolvedValueOnce(list([to]))
  await click(label)
  expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/orders/42', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', ...authorization }, body: JSON.stringify({ status: to.status, expectedStatus: from.status }),
  })
  expect(get('tbody td:nth-child(4)').textContent).toContain(to.status)
  expect(get('[role=status]').textContent).toBe('')
})

it('keeps the creation notice, new row and summary when an older PATCH finishes', async () => {
  const view = await visit()
  const patch = delay()
  await click('Start')
  await click('New order')
  fill('Pump')
  const pump = { ...pending, id: 43, productName: 'Pump', quantity: 1, dueDate: '2099-12-31', isOverdue: false }
  const result = await list([pump, pending]).json()
  result.summary.pending = 2
  fetchMock.mockResolvedValueOnce(Response.json(pump)).mockResolvedValueOnce(Response.json(result))
  await click('Create order')
  expect(view.get('tbody').text()).toContain('Pump')
  expect(view.findAll('dd')[1].text()).toBe('2')
  expect(get('[role=status]').textContent).toBe('')
  fetchMock.mockResolvedValueOnce(list([pump, active]))
  patch(Response.json(active))
  await flushPromises()
  expect(get('[aria-live=polite]').textContent).toBe('PO-00043 created for Pump.')
})

it.each([true, false])('drops a late success after filtering but reports a late failure (success %s)', async success => {
  await visit()
  const patch = delay()
  await click('Start')
  fetchMock.mockResolvedValueOnce(list([completed])).mockResolvedValueOnce(list([completed]))
  await click('Completed')
  patch(success ? Response.json(active) : failure())
  await flushPromises()
  expect(get('[aria-live=polite]').textContent).toBe('')
  expect(get('[aria-live=assertive]').textContent).toBe(success ? '' : 'PO-00042: Unavailable.')
})

it.each([true, false])('follows paging through an overlapping refresh (focus moved %s)', async moved => {
  await visit(list([pending], 1, 21))
  const patch = delay()
  await click('Start')
  const old = delay()
  await click('Next')
  const scroll = vi.fn()
  get('h2').scrollIntoView = scroll
  if (moved) button('All').focus()
  fetchMock.mockResolvedValueOnce(list([{ ...completed, id: 43 }], 2, 21))
  patch(Response.json(active))
  await flushPromises()
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=2&pageSize=20&sort=priority', { method: 'GET', headers: authorization })
  expect(get('nav').textContent).toContain('Page 2 of 2')
  expect(document.activeElement).toBe(moved ? button('All') : get('h2'))
  expect(scroll).toHaveBeenCalledTimes(moved ? 0 : 1)
  expect(get('[aria-live=polite]').textContent).toBe('')
  old(list([pending], 2, 21))
  await flushPromises()
  expect(get('tbody').textContent).toContain('PO-00043')
})

it.each([true, false])('moves focus before refresh and handles removal (focus moved %s)', async moved => {
  await visit()
  fetchMock.mockResolvedValueOnce(list())
  await click('All')
  fetchMock.mockResolvedValueOnce(Response.json(active))
  const reload = delay()
  await click('Start')
  expect(document.activeElement).toBe(button('Back to pending'))
  if (moved) button('All').focus()
  reload(list([]))
  await flushPromises()
  expect(document.activeElement).toBe(moved ? button('All') : get('h2'))
})

it('announces only loaded navigation results in the same status region', async () => {
  const view = await visit()
  expect(view.findAll('[role=status]')).toHaveLength(1)
  const region = get('[role=status]')
  expect(region.textContent).toBe('')
  fetchMock.mockResolvedValueOnce(list([pending], 1, 1670)).mockResolvedValueOnce(list([pending], 2, 1670))
    .mockResolvedValueOnce(list([]))
  await click('Pending')
  expect(region.textContent).toBe('Pending orders, page 1 of 84, 1,670 orders.')
  await click('Next')
  expect(region.textContent).toBe('Pending orders, page 2 of 84, 1,670 orders.')
  await click('Completed')
  expect(region.textContent).toBe('No completed orders.')
})

it.each([404, 409])('shows the real row state on %i', async status => {
  await visit()
  fetchMock.mockResolvedValueOnce(failure(status)).mockResolvedValueOnce(list(status === 404 ? [] : [completed]))
  await click('Start')
  if (status === 404) {
    expect(document.querySelector('tbody')).toBeNull()
    expect(document.activeElement).toBe(get('h2'))
  } else {
    expect(get('tbody td:nth-child(4)').textContent).toContain('Completed')
    expect(document.activeElement).toBe(button('Reopen'))
  }
  expect(get('[aria-live=assertive]').textContent).toBe('PO-00042: Unavailable.')
})

it.each([
  ['offline', 'Check your network connection and try again.'],
  ['5xx', 'Unavailable.'],
  ['unreadable', 'The server returned an unexpected response. Please try again.'],
])('preserves the row and button after a %s PATCH failure', async (kind, message) => {
  await visit()
  if (kind === 'offline') fetchMock.mockRejectedValueOnce(new Error('offline'))
  else fetchMock.mockResolvedValueOnce(kind === '5xx' ? failure() : new Response('invalid'))
  const start = await click('Start')
  expect(document.activeElement).toBe(start)
  expect(get('tbody td:nth-child(4)').textContent).toContain('Pending')
  expect(get('[aria-live=assertive]').textContent).toBe('PO-00042: ' + message)
})

it('keeps filtered rows, totals and summary consistent after a saved change and failed reload', async () => {
  const view = await visit()
  const other = { ...active, id: 43, isOverdue: false }
  const result = await list([active, other], 1, 21).json()
  result.summary.inProgress = 21
  fetchMock.mockResolvedValueOnce(Response.json(result)).mockResolvedValueOnce(Response.json(completed))
    .mockResolvedValueOnce(failure())
  await click('In Progress')
  await click('Complete')
  expect(view.get('tbody').text()).not.toContain('PO-00042')
  expect(view.get('tbody').text()).toContain('PO-00043')
  expect(get('nav').textContent).toContain('Page 1 of 1, 20 orders')
  expect(view.findAll('dd').map(el => el.text())).toEqual(['0', '1', '20', '1'])
  expect(get('[role=status]').textContent).toBe('')
  fetchMock.mockResolvedValueOnce(list([other]))
  await click('Retry')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=1&pageSize=20&status=In+Progress&sort=priority', { method: 'GET', headers: authorization })
  expect(view.findAll('dd')[2].text()).toBe('1')
})

it('keeps both failed status messages until a new action', async () => {
  await visit(list([pending, { ...completed, id: 43 }]))
  const first = delay()
  const second = delay()
  await click('Start')
  await click('Reopen')
  first(failure(500, 'First failure.'))
  second(failure(500, 'Second failure.'))
  await flushPromises()
  expect(get('[aria-live=assertive]').textContent).toBe('PO-00042: First failure.\nPO-00043: Second failure.')
  fetchMock.mockResolvedValueOnce(list())
  await click('All')
  expect(get('[aria-live=assertive]').textContent).toBe('')
})

it('keeps both page buttons focusable but inert during a filter switch', async () => {
  await visit(list([pending], 1, 50))
  fetchMock.mockResolvedValueOnce(list([pending], 2, 50))
  await click('Next')
  const respond = delay()
  await click('Completed')
  for (const label of ['Previous', 'Next']) {
    const control = await click(label)
    expect(control.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(control)
  }
  expect(fetchMock).toHaveBeenCalledTimes(3)
  respond(list([completed], 1, 50))
  await flushPromises()
  expect(document.activeElement).toBe(button('Next'))
  expect(button('Next').getAttribute('aria-disabled')).toBe('false')
})

it('returns focus to the heading when another focused action in the same row disappears', async () => {
  await visit()
  fetchMock.mockResolvedValueOnce(Response.json(active))
  const reload = delay()
  await click('Start')
  expect(document.activeElement).toBe(button('Back to pending'))
  button('Complete').focus()
  reload(list([]))
  await flushPromises()
  expect(document.activeElement).toBe(get('h2'))
})

it.each(['Next', 'Pending'])('announces a successful retry of %s and clears it on refresh', async label => {
  await visit(list([pending], 1, 21))
  const paging = label === 'Next'
  fetchMock.mockResolvedValueOnce(failure()).mockResolvedValueOnce(list([pending], paging ? 2 : 1, 21))
    .mockResolvedValueOnce(Response.json(active)).mockResolvedValueOnce(paging ? list([active], 2, 22) : list([]))
  await click(label)
  await click('Retry')
  expect(get('[role=status]').textContent).toBe(paging
    ? 'All orders, page 2 of 2, 21 orders.' : 'Pending orders, page 1 of 2, 21 orders.')
  await click('Start')
  expect(get('[role=status]').textContent).toBe('')
})

it('sends the displayed status and shows the real status after a stale Start', async () => {
  await visit()
  fetchMock.mockResolvedValueOnce(Response.json({
    error: { code: 'STATUS_CONFLICT', message: 'Someone else changed this order. Check its current status.' },
  }, { status: 409 })).mockResolvedValueOnce(list([completed]))
  await click('Start')
  expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({ status: 'In Progress', expectedStatus: 'Pending' })
  expect(get('[aria-live=assertive]').textContent).toBe('PO-00042: Someone else changed this order. Check its current status.')
  expect(get('tbody td:nth-child(4)').textContent).toContain('Completed')
  expect(button('Reopen')).toBeTruthy()
})

it('returns to the previous filtered page after starting its last remaining order on page two', async () => {
  await visit()
  fetchMock.mockResolvedValueOnce(list([pending], 1, 21)).mockResolvedValueOnce(list([pending], 2, 21))
    .mockResolvedValueOnce(Response.json(active)).mockResolvedValueOnce(list([], 2, 20))
    .mockResolvedValueOnce(list([{ ...pending, id: 41 }], 1, 20))
  await click('Pending')
  await click('Next')
  await click('Start')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=1&pageSize=20&status=Pending&sort=priority', { method: 'GET', headers: authorization })
  expect(get('nav').textContent).toContain('Page 1 of 1, 20 orders')
  expect(get('tbody').textContent).toContain('PO-00041')
  expect(document.activeElement).toBe(get('h2'))
})

it('shows priority values and an accessible dash for completed orders', async () => {
  const view = await visit(list([pending, { ...completed, id: 43 }]))
  expect(view.findAll('th')[5].text()).toBe('Priority')
  const cells = view.findAll('tbody td:nth-child(6)')
  expect(cells[0].text()).toContain('100')
  expect(cells[1].get('[aria-hidden=true]').text()).toBe('–')
  expect(cells[1].get('.sr-only').text()).toBe('No priority')
})

it('keeps focus and combines sort and filter even when the older response arrives last', async () => {
  const view = await visit(list([pending], 2, 60))
  const select = view.get('select')
  select.element.focus()
  const respond = delay()
  await select.setValue('dueDate')
  await click('Previous')
  await click('Next')
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(fetchMock.mock.calls[1][0]).toBe('/api/orders?page=1&pageSize=20&sort=dueDate')
  fetchMock.mockResolvedValueOnce(list([active]))
  await click('In Progress')
  expect(fetchMock.mock.calls[2][0]).toBe('/api/orders?page=1&pageSize=20&status=In+Progress&sort=dueDate')
  respond(list([pending]))
  await flushPromises()
  expect(view.get('tbody').text()).toContain('In Progress')
  fetchMock.mockResolvedValueOnce(list([active]))
  select.element.focus()
  await select.setValue('priority')
  await flushPromises()
  expect(document.activeElement).toBe(select.element)
  expect(fetchMock.mock.calls[3][0]).toBe('/api/orders?page=1&pageSize=20&status=In+Progress&sort=priority')
  expect(get('[role=status]').textContent).toBe('In Progress orders sorted by priority, page 1 of 1, 1 order.')
})

it('restores the last successful sort and page on failure and retries the failed sort', async () => {
  const view = await visit(list([pending], 2, 21))
  const select = view.get('select')
  fetchMock.mockRejectedValueOnce(new Error('offline'))
  await select.setValue('dueDate')
  await flushPromises()
  expect(select.element.value).toBe('priority')
  expect(get('nav').textContent).toContain('Page 2')
  fetchMock.mockResolvedValueOnce(list([pending], 1, 21))
  await click('Retry')
  expect(fetchMock.mock.calls[2]).toEqual(fetchMock.mock.calls[1])
  expect(select.element.value).toBe('dueDate')
  expect(get('[role=status]').textContent).toBe('All orders sorted by due date, page 1 of 2, 21 orders.')
})

it.each([0, 1, 2])('handles Start click detail %i', async detail => {
  await visit()
  delay()
  button('Start').dispatchEvent(new MouseEvent('click', { detail, bubbles: true }))
  await flushPromises()
  expect(fetchMock).toHaveBeenCalledTimes(detail === 2 ? 1 : 2)
})

it('resets a navigated page on sort and keeps due date on Next', async () => {
  const view = await visit(list([pending], 1, 21))
  fetchMock.mockResolvedValueOnce(list([pending], 2, 21))
  await click('Next')
  expect(get('nav').textContent).toContain('Page 2')
  fetchMock.mockResolvedValueOnce(list([pending], 1, 21))
  await view.get('select').setValue('dueDate')
  await flushPromises()
  expect(fetchMock.mock.calls[2][0]).toBe('/api/orders?page=1&pageSize=20&sort=dueDate')
  fetchMock.mockResolvedValueOnce(list([pending], 2, 21))
  await click('Next')
  expect(fetchMock.mock.calls[3][0]).toBe('/api/orders?page=2&pageSize=20&sort=dueDate')
})

it.each([true, false])('keeps a failed sort through a late Start refresh (success %s)', async success => {
  const view = await visit(list([pending], 1, 21))
  fetchMock.mockResolvedValueOnce(list([pending], 2, 21))
  await click('Next')
  const save = delay()
  await click('Start')
  fetchMock.mockResolvedValueOnce(failure(500, 'Sort unavailable.'))
  await view.get('select').setValue('dueDate')
  await flushPromises()
  expect(get('[role=alert] p').textContent).toBe('Sort unavailable.')
  fetchMock.mockResolvedValueOnce(success ? list([active], 2, 21) : failure())
  save(Response.json(active))
  await flushPromises()
  expect(fetchMock.mock.calls[4][0]).toBe('/api/orders?page=2&pageSize=20&sort=priority')
  expect(get('[role=alert] p').textContent).toBe('Sort unavailable.')
  fetchMock.mockResolvedValueOnce(list([active], 1, 21))
  await click('Retry')
  expect(fetchMock.mock.calls[5][0]).toBe('/api/orders?page=1&pageSize=20&sort=dueDate')
  expect(get('[role=status]').textContent).toBe('All orders sorted by due date, page 1 of 2, 21 orders.')
  expect(view.find('[role=alert]').exists()).toBe(false)
})

it.each([
  ['Complete', active, completed], ['Reopen', completed, active],
] as const)('warns about stale ranking after %s and retries the displayed page', async (label, before, after) => {
  const other = { ...pending, id: 43 }
  const view = await visit(list([before, other]))
  fetchMock.mockResolvedValueOnce(Response.json(after)).mockResolvedValueOnce(failure())
  await click(label)
  expect(view.get('tbody tr').attributes('data-order')).toBe('42')
  expect(view.get('tbody tr').text()).toContain(after.status)
  expect(get('[role=alert] p').textContent).toBe('The list could not be refreshed, so its order and counts may be out of date.')
  fetchMock.mockResolvedValueOnce(list([other, after]))
  await click('Retry')
  expect(fetchMock.mock.calls[3]).toEqual(fetchMock.mock.calls[0])
  expect(view.get('tbody tr').attributes('data-order')).toBe('43')
  expect(view.find('[role=alert]').exists()).toBe(false)
})

it.each([true, false])('restores focus after a connected row moves unless focus moved elsewhere (%s)', async moved => {
  const other = { ...pending, id: 43 }
  await visit(list([active, other]))
  fetchMock.mockResolvedValueOnce(Response.json(completed))
  const refresh = delay()
  await click('Complete')
  const reopen = button('Reopen')
  expect(document.activeElement).toBe(reopen)
  const body = get('tbody')
  // Simulate focus loss during a keyed row move even if jsdom retains focus.
  const insert = body.insertBefore.bind(body)
  vi.spyOn(body, 'insertBefore').mockImplementation((node, anchor) => {
    reopen.blur()
    if (moved) button('All').focus()
    return insert(node, anchor)
  })
  refresh(list([other, completed]))
  await flushPromises()
  expect(body.lastElementChild?.getAttribute('data-order')).toBe('42')
  expect(reopen.isConnected).toBe(true)
  expect(document.activeElement).toBe(moved ? button('All') : reopen)
})

it('keeps a failed page available for Retry after creating an order', async () => {
  await visit(list([pending], 1, 21))
  fetchMock.mockResolvedValueOnce(failure(500, 'Page unavailable.'))
  await click('Next')
  await click('New order')
  fill()
  fetchMock.mockResolvedValueOnce(Response.json({ ...pending, id: 43 }, { status: 201 }))
    .mockResolvedValueOnce(list([pending], 1, 22))
  await click('Create order')
  await vi.waitFor(() => expect(document.querySelector('form')).toBeNull())
  expect(fetchMock.mock.calls[3]).toEqual(fetchMock.mock.calls[0])
  expect(get('[role=alert] p').textContent).toBe('Page unavailable.')
  expect(get('nav').textContent).toContain('22 orders')
  fetchMock.mockResolvedValueOnce(list([pending], 2, 22))
  await click('Retry')
  expect(fetchMock.mock.calls[4]).toEqual(fetchMock.mock.calls[1])
  expect(get('[role=status]').textContent).toBe('All orders, page 2 of 2, 22 orders.')
})

const staleMessage = 'The list could not be refreshed, so its order and counts may be out of date.'

it('clears the first load error when creation refreshes the same query', async () => {
  const view = await visit(failure(500, 'Server unavailable.'))
  expect(get('[role=alert] p').textContent).toBe('Server unavailable.')
  expect(view.text()).not.toContain('No production orders yet.')
  await click('New order')
  fill()
  fetchMock.mockResolvedValueOnce(Response.json(pending, { status: 201 })).mockResolvedValueOnce(list())
  await click('Create order')
  await vi.waitFor(() => expect(document.querySelector('form')).toBeNull())
  expect(view.get('tbody').text()).toContain('Valve')
  expect(view.find('[role=alert]').exists()).toBe(false)
})

it.each([
  ['Complete', true, active, completed], ['Complete', false, active, completed],
  ['Reopen', true, completed, active], ['Reopen', false, completed, active],
] as const)('keeps both failures after %s (refresh first %s)', async (label, refreshFirst, before, after) => {
  const view = await visit(list([before]))
  const save = delay()
  await click(label)
  async function failRefresh() {
    fetchMock.mockResolvedValueOnce(failure())
    save(Response.json(after))
    await flushPromises()
  }
  if (refreshFirst) await failRefresh()
  const sort = delay()
  await view.get('select').setValue('dueDate')
  if (refreshFirst) expect(get('[role=alert] p').textContent).toBe(staleMessage)
  sort(failure(500, 'Sort unavailable.'))
  await flushPromises()
  if (!refreshFirst) await failRefresh()
  expect(view.findAll('[role=alert]')).toHaveLength(1)
  expect(view.findAll('[role=alert] p').map(p => p.text())).toEqual(['Sort unavailable.', staleMessage])
  expect(view.findAll('[role=alert] button')).toHaveLength(1)
  const retry = delay()
  await click('Retry')
  expect(fetchMock).toHaveBeenLastCalledWith('/api/orders?page=1&pageSize=20&sort=dueDate', { method: 'GET', headers: authorization })
  expect(get('[role=alert]').textContent).toContain(staleMessage)
  retry(list([after]))
  await flushPromises()
  expect(view.find('[role=alert]').exists()).toBe(false)
})

it('does not count a late completion twice when priority moved it to page two', async () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ ...pending, id: i + 1, isOverdue: false }))
  const due = await list([{ ...active, isOverdue: false }, ...rows.slice(0, 19)], 1, 21).json()
  due.summary = { overdue: 0, pending: 20, inProgress: 1, completed: 0 }
  const ranked = await list(rows, 1, 21).json()
  ranked.summary = { overdue: 0, pending: 20, inProgress: 0, completed: 1 }
  const view = await visit()
  fetchMock.mockResolvedValueOnce(Response.json(due))
  await view.get('select').setValue('dueDate')
  await flushPromises()
  const save = delay()
  await click('Complete')
  fetchMock.mockResolvedValueOnce(Response.json(ranked))
  await view.get('select').setValue('priority')
  await flushPromises()
  expect(view.find('[data-order="42"]').exists()).toBe(false)
  fetchMock.mockResolvedValueOnce(failure())
  save(Response.json(completed))
  await flushPromises()
  expect(get('[role=alert] p').textContent).toBe(staleMessage)
  expect(view.findAll('dd').map(el => el.text())).toEqual(['0', '20', '0', '1'])
})

it('shows the empty filter and Show all orders alongside a failed sort', async () => {
  const view = await visit(list([active]))
  fetchMock.mockResolvedValueOnce(list([active]))
  await click('In Progress')
  const save = delay()
  await click('Complete')
  fetchMock.mockResolvedValueOnce(failure(500, 'Sort unavailable.'))
  await view.get('select').setValue('dueDate')
  await flushPromises()
  const empty = await list([]).json()
  empty.summary = { overdue: 0, pending: 0, inProgress: 0, completed: 1 }
  fetchMock.mockResolvedValueOnce(Response.json(empty))
  save(Response.json(completed))
  await flushPromises()
  expect(get('[role=alert] p').textContent).toBe('Sort unavailable.')
  expect(view.text()).toContain('No orders with this status.')
  fetchMock.mockResolvedValueOnce(list([completed]))
  await click('Show all orders')
  expect(view.get('tbody').text()).toContain('Completed')
  expect(view.find('[role=alert]').exists()).toBe(false)
})

it('treats a failed GET shared with a saved change as navigation and retries its destination', async () => {
  const view = await visit()
  const save = delay()
  await click('Start')
  const older = delay()
  await view.get('select').setValue('dueDate')
  fetchMock.mockResolvedValueOnce(failure(500, 'Destination unavailable.'))
  save(Response.json(active))
  await flushPromises()
  older(list())
  await flushPromises()
  expect(view.findAll('[role=alert] p').map(p => p.text())).toEqual(['Destination unavailable.'])
  fetchMock.mockResolvedValueOnce(list([active]))
  await click('Retry')
  expect(fetchMock.mock.calls[4][0]).toBe('/api/orders?page=1&pageSize=20&sort=dueDate')
  expect(get('[role=status]').textContent).toBe('All orders sorted by due date, page 1 of 1, 1 order.')
})

it('keeps the labelled filters before Sort by in one wrapping phone layout', async () => {
  const view = await visit()
  const group = view.get('[role=group][aria-label="Filter by status"]')
  expect(group.classes()).toContain('max-md:contents')
  expect(group.findAll('button').map(item => item.text())).toEqual(['All', 'Pending', 'In Progress', 'Completed'])
  expect(group.element.nextElementSibling?.querySelector('select')).toBe(view.get('select').element)
  expect(Array.from(group.element.parentElement!.classList)).toEqual(expect.arrayContaining(['flex', 'flex-wrap', 'gap-2', 'md:gap-4']))
})

it('isolates pending list and status responses from the next user', async () => {
  setActivePinia(createPinia())
  const store = useOrdersStore()
  fetchMock.mockResolvedValueOnce(list())
  await store.setSort('dueDate')
  const finishList = delay()
  const loading = store.setFilter('Pending')
  const finishWrite = delay()
  const writing = store.changeStatus(pending, 'In Progress')
  signOut()
  signedIn()
  finishList(list())
  finishWrite(Response.json(active))
  await Promise.all([loading, writing])
  await flushPromises()
  expect(store.orders).toEqual([])
  expect(store.summary).toBeUndefined()
  expect(store.meta).toBeUndefined()
  expect(store.failedNavigation).toBeUndefined()
  expect(store.changing.size).toBe(0)
  expect(store.sort).toBe('priority')
  expect(store.filter).toBeUndefined()
  expect(fetchMock.mock.calls.length).toBe(3)
  fetchMock.mockResolvedValueOnce(list([]))
  await store.load()
  expect(fetchMock.mock.calls[3][0]).toBe('/api/orders?page=1&pageSize=20&sort=priority')
})
