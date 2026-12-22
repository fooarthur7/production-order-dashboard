import { save } from '@/stores/session'

export function fakeToken() {
  return [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()].join('.')
}

const token = fakeToken()
export const authorization = { Authorization: 'Bearer ' + token }

export function signedIn() {
  save({ token, username: 'manager' })
}
