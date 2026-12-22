import { isObject, request } from '@/api/http'
import { beginSignIn, isCompactToken, save } from './session'

export { expired, session } from './session'

export async function signIn(username: string, password: string) {
  const current = beginSignIn()
  const result = await request<{ token: string, user: { username: string } }>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  }, body => isCompactToken(body.token)
    && isObject(body.user) && typeof body.user.username === 'string' && !!body.user.username.trim())
    .catch(error => {
      if (current()) throw error
    })
  if (!result || !current()) return false
  save({ token: result.token, username: result.user.username })
  return true
}

export function signOut() {
  save()
}
