import { createPinia } from 'pinia'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { signedIn } from './session'
import App from '@/App.vue'
import router from '@/router'
import NotFoundView from '@/views/NotFoundView.vue'

const desktop = Object.assign(new EventTarget(), { matches: false })
enableAutoUnmount(afterEach)
beforeEach(signedIn)
beforeEach(() => {
  desktop.matches = false
  vi.stubGlobal('matchMedia', vi.fn(() => desktop))
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
})

async function visit(path: string) {
  await router.push(path)
  const app = mount(App, { attachTo: document.body, global: { plugins: [router, createPinia()] } })
  await flushPromises()
  return app
}

it('redirects the root and marks the current page', async () => {
  const app = await visit('/')
  expect(router.currentRoute.value.path).toBe('/orders')
  expect(app.get('nav a').attributes('aria-current')).toBe('page')
  expect(document.title).toBe('Production Orders')
})

it('shows a way back from an unknown path', async () => {
  const app = await visit('/missing/page')
  expect(app.findComponent(NotFoundView).exists()).toBe(true)
  expect(app.get('main a').attributes('href')).toBe('/orders')
  expect(document.title).toContain('Page not found')
})

it('opens the drawer, closes on Escape and restores focus', async () => {
  const app = await visit('/orders')
  const button = app.get('header button')
  expect(button.attributes('aria-expanded')).toBe('false')
  await button.trigger('click')
  await flushPromises()
  expect(button.attributes('aria-expanded')).toBe('true')
  const dialog = document.querySelector('[role=dialog]')!
  expect(dialog.id).toBe(button.attributes('aria-controls'))
  expect(dialog.contains(document.activeElement)).toBe(true)
  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await vi.waitFor(() => {
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button.element)
  })
})

it.each(['[role=dialog] nav a', '.bg-overlay'])('dismisses the drawer via %s', async selector => {
  const app = await visit('/orders')
  const button = app.get('header button')
  await button.trigger('click')
  await flushPromises()
  document.querySelector<HTMLElement>(selector)!.click()
  await vi.waitFor(() => {
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button.element)
  })
})

it('closes the drawer on desktop, focuses main and removes the listener', async () => {
  const add = vi.spyOn(desktop, 'addEventListener')
  const remove = vi.spyOn(desktop, 'removeEventListener')
  const app = await visit('/orders')
  expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)')
  const button = app.get('header button')
  await button.trigger('click')
  await flushPromises()
  expect(document.querySelector('[role=dialog]')).toBeTruthy()
  desktop.matches = true
  desktop.dispatchEvent(new Event('change'))
  await vi.waitFor(() => {
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.querySelector('[role=dialog]')).toBeNull()
    expect(document.querySelector('.bg-overlay')).toBeNull()
    expect(document.activeElement).toBe(app.get('main#content').element)
  })
  app.unmount()
  expect(remove).toHaveBeenCalledWith('change', add.mock.calls[0][1])
  add.mockRestore()
  remove.mockRestore()
})
