import { createPinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { signedIn, authorization } from './session'
import OrdersView from '@/views/OrdersView.vue'

const fetchMock = vi.fn<typeof fetch>()
const success = () => Response.json({
  data: [], meta: { page: 1, pageSize: 1, total: 12, totalPages: 12 },
  summary: { overdue: 2, pending: 3, inProgress: 4, completed: 5 },
})

enableAutoUnmount(afterEach)
beforeEach(signedIn)
beforeEach(() => vi.stubGlobal('fetch', fetchMock.mockReset()))

it('requests the first page and displays the global summary in priority order', async () => {
  fetchMock.mockResolvedValueOnce(success())
  const view = mount(OrdersView, { global: { plugins: [createPinia()] } })
  expect(view.get('section').attributes('aria-busy')).toBe('true')
  expect(view.text()).toContain('Loading')
  await flushPromises()
  expect(fetchMock).toHaveBeenCalledWith('/api/orders?page=1&pageSize=20&sort=priority', { method: 'GET', headers: authorization })
  expect(view.get('section').attributes('aria-busy')).toBe('false')
  expect(view.findAll('dt').map(el => el.text())).toEqual(['Overdue', 'Pending', 'In Progress', 'Completed'])
  expect(view.findAll('dd').map(el => el.text())).toEqual(['2', '3', '4', '5'])
  expect(view.text()).not.toContain('No production orders')
})

it('identifies an empty database', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({
    data: [], meta: { page: 1, pageSize: 1, total: 0, totalPages: 0 },
    summary: { overdue: 0, pending: 0, inProgress: 0, completed: 0 },
  }))
  const view = mount(OrdersView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  expect(view.text()).toContain('No production orders yet.')
})

it('shows the API message and retries', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  }, { status: 500 })).mockResolvedValueOnce(success())
  const view = mount(OrdersView, { global: { plugins: [createPinia()] } })
  await flushPromises()
  expect(view.get('[role=alert]').text()).toContain('An unexpected error occurred.')
  expect(view.get<HTMLButtonElement>('[role=alert] button').text()).toBe('Retry')
  await view.get<HTMLButtonElement>('[role=alert] button').trigger('click')
  await flushPromises()
  expect(view.find('[role=alert]').exists()).toBe(false)
  expect(view.get('dd').text()).toBe('2')
})

it('reserves the metric line height, groups digits and leaves focus alone on first load', async () => {
  const initialFocus = document.activeElement
  fetchMock.mockResolvedValueOnce(Response.json({
    data: [], meta: { page: 1, pageSize: 1, total: 1667, totalPages: 1667 },
    summary: { overdue: 1667, pending: 1667, inProgress: 0, completed: 0 },
  }))
  const view = mount(OrdersView, { global: { plugins: [createPinia()] }, attachTo: document.body })
  expect(view.get('dd > span').classes()).toContain('h-(--text-metric--line-height)')
  await flushPromises()
  expect(view.get('dd').classes()).toEqual(expect.arrayContaining(['text-left', 'text-metric']))
  expect(view.get('dd').text()).toBe('1,667')
  expect(document.activeElement).toBe(initialFocus)
})

it('keeps keyboard focus through failed retries and focuses the summary after success', async () => {
  const failure = (message: string) => Response.json({
    error: { code: 'INTERNAL_ERROR', message },
  }, { status: 500 })
  fetchMock.mockResolvedValueOnce(failure('First failure'))
  const view = mount(OrdersView, { global: { plugins: [createPinia()] }, attachTo: document.body })
  await flushPromises()
  const button = view.get<HTMLButtonElement>('[role=alert] button')
  const section = view.get('section')
  button.element.focus()
  for (const message of ['Second failure', 'Third failure']) {
    let respond!: (response: Response) => void
    fetchMock.mockReturnValueOnce(new Promise(resolve => { respond = resolve }))
    const calls = fetchMock.mock.calls.length
    await button.trigger('click')
    expect(section.attributes('aria-busy')).toBe('true')
    expect(button.text()).toBe('Retrying...')
    expect(button.attributes('aria-disabled')).toBe('true')
    expect(button.element.disabled).toBe(false)
    expect(document.activeElement).toBe(button.element)
    await button.trigger('click')
    expect(fetchMock).toHaveBeenCalledTimes(calls + 1)
    respond(failure(message))
    await flushPromises()
    expect(section.attributes('aria-busy')).toBe('false')
    expect(view.get('[role=alert]').text()).toContain(message)
    expect(button.text()).toBe('Retry')
    expect(button.attributes('aria-disabled')).toBe('false')
    expect(document.activeElement).toBe(button.element)
  }
  fetchMock.mockResolvedValueOnce(success())
  await button.trigger('click')
  await flushPromises()
  expect(section.attributes('tabindex')).toBe('-1')
  expect(document.activeElement).toBe(section.element)
  expect(view.get('dd').text()).toBe('2')
})
