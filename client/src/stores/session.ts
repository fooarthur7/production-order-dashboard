import { ref, shallowRef } from 'vue'

const key = 'orders.session'
const endedPrefix = 'orders.ended.'
export interface Session { token: string, username: string }

export function isCompactToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){2}$/.test(value)
}

function marker(token: string) {
  try {
    const payload = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')
    const bytes = Uint8Array.from(atob(payload), char => char.charCodeAt(0))
    const { jti, exp } = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (typeof jti === 'string' && jti.trim() && Number.isFinite(exp)) {
      return { key: endedPrefix + jti, exp }
    }
  } catch {
    // Tokens without readable claims still work within this document.
  }
}

function hasEnded(token: string) {
  const entry = marker(token)
  try {
    return entry && localStorage.getItem(entry.key) !== null
  } catch {
    return false
  }
}

function markEnded(token: string) {
  const entry = marker(token)
  if (!entry) return
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const name = localStorage.key(i)
      if (name?.startsWith(endedPrefix) && Number(localStorage.getItem(name)) <= Date.now() / 1000) {
        localStorage.removeItem(name)
      }
    }
    localStorage.setItem(entry.key, String(entry.exp))
  } catch {
    // Blocked or full storage must not prevent sign-out.
  }
}

export function restore(): Session | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (isCompactToken(value?.token) && !hasEnded(value.token)
      && typeof value.username === 'string' && value.username.trim()) {
      return { token: value.token, username: value.username }
    }
  } catch {
    // Storage can be unavailable or contain damaged JSON.
  }
}

export const session = shallowRef(restore())
export const expired = ref(false)

let revision = 0

export function beginSignIn() {
  const attempt = ++revision
  return () => attempt === revision
}

export function save(value?: Session, ended = false) {
  if (!value && session.value) markEnded(session.value.token)
  update(value, ended)
}

function update(value?: Session, ended = false) {
  revision++
  expired.value = ended
  session.value = value
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value))
    else sessionStorage.removeItem(key)
  } catch {
    // Continue with the in-memory session.
  }
}

export function reconcileSession(reload: () => void) {
  const stored = restore()
  if (!stored) update()
  else if (stored.token !== session.value?.token) {
    // The replacement session belongs to the next document.
    revision++
    session.value = undefined
    reload()
  }
}
