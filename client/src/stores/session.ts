import { ref, shallowRef } from 'vue'

const key = 'orders.session'
export interface Session { token: string, username: string }

export function isCompactToken(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){2}$/.test(value)
}

export function restore(): Session | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (isCompactToken(value?.token)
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
  if (!stored) save()
  else if (stored.token !== session.value?.token) {
    // The replacement session belongs to the next document.
    revision++
    session.value = undefined
    reload()
  }
}
