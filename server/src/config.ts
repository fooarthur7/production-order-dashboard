import { randomBytes } from 'node:crypto'

export function databaseSettings(env: NodeJS.ProcessEnv = process.env) {
  const databasePath = env.DATABASE_PATH || './data/orders.db'
  const timeZone = env.BUSINESS_TIMEZONE || 'Asia/Kuala_Lumpur'
  try {
    new Intl.DateTimeFormat('en', { timeZone })
  } catch {
    throw new Error('BUSINESS_TIMEZONE must be a valid time zone')
  }
  return { databasePath, timeZone }
}

export function serverSettings(env: NodeJS.ProcessEnv = process.env) {
  const value = env.PORT || '3000'
  const port = Number(value)
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535')
  }
  return { ...databaseSettings(env), port }
}

export function jwtKey(env: NodeJS.ProcessEnv = process.env) {
  const value = env.JWT_SECRET
  if (!value && env.NODE_ENV !== 'production') {
    console.warn('JWT_SECRET is unset. Sessions end when the server restarts.')
    return randomBytes(32)
  }
  if (!value || value.trim().length < 32) throw new Error('JWT_SECRET must contain at least 32 characters')
  return Buffer.from(value)
}
