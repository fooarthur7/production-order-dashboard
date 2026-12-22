import { expect, test } from 'vitest'
import { databaseSettings, serverSettings } from '../src/config.js'

test.each([{}, { PORT: '', DATABASE_PATH: '', BUSINESS_TIMEZONE: '' }])('defaults for %o', env => {
  expect(serverSettings(env)).toEqual({
    port: 3000, databasePath: './data/orders.db', timeZone: 'Asia/Kuala_Lumpur',
  })
})

test.each(['0', '-1', '65536', '1.5', '1e3', '123abc'])('rejects PORT %s', PORT => {
  expect(() => serverSettings({ PORT })).toThrow(/PORT/)
})

test('validates the time zone and keeps seed settings independent of PORT', () => {
  expect(() => serverSettings({ BUSINESS_TIMEZONE: 'Invalid/Zone' })).toThrow(/BUSINESS_TIMEZONE/)
  const env = { DATABASE_PATH: ':memory:', BUSINESS_TIMEZONE: 'UTC' }
  const settings = { databasePath: ':memory:', timeZone: 'UTC' }
  expect(databaseSettings({ ...env, PORT: 'bad' })).toEqual(settings)
  expect(serverSettings({ ...env, PORT: '65535' })).toEqual({ ...settings, port: 65535 })
})
