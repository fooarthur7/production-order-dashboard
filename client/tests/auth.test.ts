import { createPinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import router from '@/router'
import { request } from '@/api/http'
import { useOrdersStore } from '@/stores/orders'
import { session, signIn, signOut } from '@/stores/auth'
import { reconcileSession, restore, save } from '@/stores/session'
import { fakeToken, signedIn } from './session'

vi.setConfig({ testTimeout: 30_000 })

const fetchMock = vi.fn<typeof fetch>()
enableAutoUnmount(afterEach)
beforeEach(() => {
  signOut()
  vi.stubGlobal('fetch', fetchMock.mockReset())
  vi.stubGlobal('matchMedia', () => new EventTarget())
})
afterEach(() => {
  vi.unstubAllGlobals()
  signOut()
  localStorage.clear()
})

async function visit() {
  await router.push('/missing')
  const app = mount(App, { attachTo: document.body, global: { plugins: [createPinia(), router] } })
  await flushPromises()
  return app
}

it('sends the sign-in request as JSON', async () => {
  const username = 'manager'
  const password = crypto.randomUUID()
  fetchMock.mockResolvedValueOnce(Response.json({ token: fakeToken(), user: { username } }))
  await signIn(username, password)
  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe('/api/auth/login')
  expect(init?.method).toBe('POST')
  expect(new Headers(init?.headers).get('Content-Type')).toBe('application/json')
  expect(JSON.parse(String(init?.body))).toEqual({ username, password })
})

it('restores valid sessions and tolerates broken or blocked storage', () => {
  signedIn()
  expect(restore()?.username).toBe('manager')
  sessionStorage.setItem('orders.session', '{')
  expect(restore()).toBeUndefined()
  sessionStorage.setItem('orders.session', '{}')
  expect(restore()).toBeUndefined()
  vi.stubGlobal('sessionStorage', null)
  expect(restore()).toBeUndefined()
  signedIn()
  expect(session.value?.username).toBe('manager')
  signOut()
  expect(session.value).toBeUndefined()
})

it('guards unknown pages, validates, submits once, focuses content and protects history', async () => {
  const app = await visit()
  expect(router.currentRoute.value.path).toBe('/login')
  expect(document.title).toContain('Sign in')
  expect(document.activeElement?.id).toBe('username')
  await app.get('form').trigger('submit')
  expect(app.findAll('[aria-invalid="true"]')).toHaveLength(2)
  await app.get('#username').setValue('manager')
  await app.get('#password').setValue(crypto.randomUUID())
  let finish!: (value: Response) => void
  fetchMock.mockReturnValueOnce(new Promise(resolve => { finish = resolve })).mockRejectedValue(new Error())
  await app.get('form').trigger('submit')
  await app.get('form').trigger('submit')
  expect(fetchMock.mock.calls.length).toBe(1)
  expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has('Authorization')).toBe(false)
  expect(app.get('button').text()).toBe('Signing in...')
  expect(app.get('button').attributes('aria-disabled')).toBe('true')
  expect(app.get('button').attributes('disabled')).toBeUndefined()
  expect(app.findAll('input[readonly]')).toHaveLength(2)
  const focus = vi.spyOn(HTMLElement.prototype, 'focus')
  finish(Response.json({ token: fakeToken(), user: { username: 'manager' } }))
  await flushPromises()
  expect(document.activeElement?.id).toBe('content')
  expect(app.get('main#content').classes()).toContain('focus:outline-none')
  expect(focus).toHaveBeenCalledWith({ preventScroll: true })
  focus.mockRestore()
  await router.push('/login')
  expect(router.currentRoute.value.path).toBe('/orders')
  await app.findAll('header button').find(b => b.text() === 'Sign out')!.trigger('click')
  await flushPromises()
  await router.push('/orders')
  expect(app.find('#content').exists()).toBe(false)
  expect(app.text()).not.toContain('Your session has ended')
})

it('clears a supplied password but flags only the missing username', async () => {
  const app = await visit()
  await app.get('#password').setValue(crypto.randomUUID())
  app.get<HTMLInputElement>('#password').element.focus()
  await app.get('form').trigger('submit')
  await flushPromises()
  expect(fetchMock.mock.calls.length).toBe(0)
  expect(app.get<HTMLInputElement>('#password').element.value.length).toBe(0)
  expect(app.get('#username-error').text()).toBe('Enter your username.')
  expect(app.find('#password-error').exists()).toBe(false)
  expect(document.activeElement?.id).toBe('username')
})

it.each([200, 401])('ignores a late login response (%i) after a replacement session', async status => {
  const app = await visit()
  let finish!: (response: Response) => void
  fetchMock.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  await app.get('#username').setValue('manager')
  await app.get('#password').setValue(crypto.randomUUID())
  await app.get('form').trigger('submit')
  const replacement = JSON.stringify({ username: 'next', token: fakeToken() })
  sessionStorage.setItem('orders.session', replacement)
  const reload = vi.fn()
  reconcileSession(reload)
  const navigate = vi.spyOn(router, 'replace')
  finish(Response.json({ token: fakeToken(), user: { username: 'manager' } }, { status }))
  await flushPromises()
  expect(reload).toHaveBeenCalledOnce()
  expect(sessionStorage.getItem('orders.session') === replacement).toBe(true)
  expect(session.value === undefined).toBe(true)
  expect(app.find('[role=alert]').exists()).toBe(false)
  expect(navigate).not.toHaveBeenCalled()
  navigate.mockRestore()
})

it.each(['sign-out', 'new login'])('invalidates pending login on %s', async action => {
  let finish!: (response: Response) => void
  fetchMock.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const pending = signIn('manager', crypto.randomUUID())
  if (action === 'sign-out') signOut()
  else {
    fetchMock.mockResolvedValueOnce(Response.json({ token: fakeToken(), user: { username: 'next' } }))
    await signIn('next', crypto.randomUUID())
  }
  finish(Response.json({ token: fakeToken(), user: { username: 'manager' } }))
  expect(await pending).toBe(false)
  expect(restore()?.username).toBe(action === 'sign-out' ? undefined : 'next')
})

it.each([400, 401, 429, 500, 0])('handles sign-in failure %i', async status => {
  const app = await visit()
  if (status) fetchMock.mockResolvedValueOnce(Response.json({ error: { code: 'ERROR', message: 'Try again.' } }, { status }))
  else fetchMock.mockRejectedValueOnce(new Error())
  await app.get('#username').setValue('manager')
  await app.get('#password').setValue(crypto.randomUUID())
  await app.get('form').trigger('submit')
  await flushPromises()
  expect(app.get('[role=alert]').text()).toContain(status ? 'Try again.' : 'network')
  expect(app.get<HTMLInputElement>('#username').element.value).toBe('manager')
  expect(app.get<HTMLInputElement>('#password').element.value.length).toBe(0)
  expect(document.activeElement?.id).toBe('password')
})

it('ignores a late 401 and explains current session expiry', async () => {
  signedIn()
  fetchMock.mockImplementation(async () => new Response(null, { status: 401 }))
  const old = request('/api/orders').catch(() => undefined)
  save({ token: fakeToken(), username: 'next' })
  await old
  expect(session.value?.username).toBe('next')
  const app = await visit()
  await router.push('/orders')
  await flushPromises()
  expect(app.text()).toContain('Your session has ended. Sign in again.')
  expect(app.get('#username').attributes('aria-describedby')).toBe('session-ended')
  await app.get('form').trigger('submit')
  expect(app.get('#username').attributes('aria-describedby')).toBe('session-ended username-error')
  expect(app.find('#content').exists()).toBe(false)
})

it('keeps an unchanged session on restore', () => {
  signedIn()
  const current = session.value
  const reload = vi.fn()
  reconcileSession(reload)
  expect(reload).not.toHaveBeenCalled()
  expect(session.value === current).toBe(true)
})

it('immediately signs out a cached document when storage is empty', async () => {
  signedIn()
  const app = await visit()
  sessionStorage.removeItem('orders.session')
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }))
  expect(session.value?.username).toBe('manager')
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  expect(session.value === undefined).toBe(true)
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/login')
  expect(app.find('#content').exists()).toBe(false)
  expect(app.find('#session-ended').exists()).toBe(false)
})

it('clears cached rows and identity before reload and protects the replacement from late 401s', async () => {
  signedIn()
  const app = await visit()
  const store = useOrdersStore()
  store.orders.push({
    id: 1, productName: 'Pump', quantity: 1, dueDate: '2026-12-22', status: 'Pending',
    createdAt: '', updatedAt: '', priorityScore: 50, isOverdue: false, allowedStatuses: [],
  })
  expect(store.orders).toHaveLength(1)
  let finish!: (response: Response) => void
  fetchMock.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
  const pending = request('/api/orders')
  const replacement = JSON.stringify({ username: 'next', token: fakeToken() })
  sessionStorage.setItem('orders.session', replacement)
  const reload = vi.fn(() => {
    expect(session.value?.username).toBeUndefined()
    expect(store.orders).toHaveLength(0)
    expect(sessionStorage.getItem('orders.session') === replacement).toBe(true)
  })
  reconcileSession(reload)
  expect(reload).toHaveBeenCalledOnce()
  expect(restore()?.username).toBe('next')
  finish(new Response(null, { status: 401 }))
  await expect(pending).rejects.toMatchObject({ status: 401 })
  await flushPromises()
  expect(app.find('#content').exists()).toBe(false)
  expect(app.find('#session-ended').exists()).toBe(false)
  expect(sessionStorage.getItem('orders.session') === replacement).toBe(true)
})

it('never sends the current authorization on login and removes storage on sign-out', async () => {
  signedIn()
  fetchMock.mockResolvedValueOnce(Response.json({ token: fakeToken(), user: { username: 'next' } }))
  await signIn('next', crypto.randomUUID())
  expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has('Authorization')).toBe(false)
  expect(restore()?.username).toBe('next')
  signOut()
  expect(sessionStorage.getItem('orders.session') === null).toBe(true)
})

it('rejects malformed tokens in both storage and login responses', async () => {
  for (const token of ['\u00e9', 'a.b', 'a..c', 'a.b.c.d', 'a.b.c=', 'a.b.\u00e9', 'a.b. c']) {
    sessionStorage.setItem('orders.session', JSON.stringify({ username: 'manager', token }))
    expect(restore() === undefined).toBe(true)
    fetchMock.mockResolvedValueOnce(Response.json({ token, user: { username: 'manager' } }))
    await expect(signIn('manager', crypto.randomUUID())).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
    expect(session.value === undefined).toBe(true)
  }
})

it.each(['username', 'password', 'body'])('maps server validation for %s', async name => {
  const app = await visit()
  const fields = name === 'username' ? { username: 'First', password: 'Second' } : { [name]: 'First' }
  fetchMock.mockResolvedValueOnce(Response.json({
    error: { code: 'VALIDATION_ERROR', message: 'Check the submitted fields.', fields },
  }, { status: 400 }))
  await app.get('#username').setValue('manager')
  await app.get('#password').setValue(crypto.randomUUID())
  await app.get('form').trigger('submit')
  await flushPromises()
  if (name === 'body') expect(app.get('[role=alert]').text()).toBe('Check the submitted fields.')
  else expect(app.get('#' + name + '-error').text()).toBe('First')
  expect(document.activeElement?.id).toBe(name === 'username' ? 'username' : 'password')
})

const exp = Math.floor(Date.now() / 1000) + 3600

function withClaims(jti: string, expires: unknown = exp) {
  const payload = btoa(JSON.stringify({ jti, exp: expires, extra: '>>>???' }))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  return { username: 'manager', token: [crypto.randomUUID(), payload, crypto.randomUUID()].join('.') }
}

it('signs out a cached document with a stale sessionStorage copy on persisted pageshow', async () => {
  save(withClaims('first'))
  const app = await visit()
  fetchMock.mockReturnValueOnce(new Promise<Response>(() => {}))
  await router.push('/orders')
  await flushPromises()
  expect(app.find('#content').exists()).toBe(true)
  expect(sessionStorage.getItem('orders.session') !== null).toBe(true)
  localStorage.setItem('orders.ended.first', String(exp))
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  await flushPromises()
  expect(router.currentRoute.value.path).toBe('/login')
  expect(session.value === undefined).toBe(true)
  expect(app.find('#content').exists()).toBe(false)
  expect(app.find('#session-ended').exists()).toBe(false)
})

it('records only the ended id and expiry, rejects stale loads and allows a new login', async () => {
  const first = withClaims('first')
  save(first)
  signOut()
  expect(localStorage.length).toBe(1)
  expect(localStorage.getItem('orders.ended.first')).toBe(String(exp))
  const stored = JSON.stringify(localStorage)
  for (const part of [first.token, ...first.token.split('.')]) expect(stored.includes(part)).toBe(false)
  sessionStorage.setItem('orders.session', JSON.stringify(first))
  expect(restore() === undefined).toBe(true)
  sessionStorage.setItem('orders.session', JSON.stringify(withClaims('other')))
  expect(restore()?.username).toBe('manager')
  fetchMock.mockResolvedValueOnce(Response.json({ token: withClaims('next').token, user: { username: 'next' } }))
  expect(await signIn('next', crypto.randomUUID())).toBe(true)
  expect(restore()?.username).toBe('next')
})

it('marks a current 401 and prunes only expired markers', async () => {
  localStorage.setItem('orders.ended.old', '1')
  localStorage.setItem('orders.ended.other', String(exp))
  localStorage.setItem('unrelated', '1')
  save(withClaims('current'))
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
  await expect(request('/api/orders')).rejects.toMatchObject({ status: 401 })
  expect(localStorage.getItem('orders.ended.current')).toBe(String(exp))
  expect(localStorage.getItem('orders.ended.old')).toBeNull()
  expect(localStorage.getItem('orders.ended.other')).toBe(String(exp))
  expect(localStorage.getItem('unrelated')).toBe('1')
})

it('still restores and signs out when localStorage is unavailable', () => {
  const blocked = () => { throw new Error('blocked') }
  for (const storage of [null, { getItem: blocked, setItem: blocked }]) {
    vi.stubGlobal('localStorage', storage)
    save(withClaims('first'))
    expect(restore()?.username).toBe('manager')
    signOut()
    expect(session.value === undefined).toBe(true)
    expect(restore() === undefined).toBe(true)
  }
})

it('ignores undecodable or incomplete claims', () => {
  for (const value of [withClaims(' '), withClaims('first', null), { username: 'manager', token: fakeToken() }]) {
    save(value)
    expect(restore()?.username).toBe('manager')
    signOut()
    expect(localStorage.length).toBe(0)
  }
})
