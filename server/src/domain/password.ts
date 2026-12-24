import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const parameters = { N: 32768, r: 8, p: 3 }

export const dummyPasswordHash = ['scrypt', parameters.N, parameters.r, parameters.p, '0'.repeat(32), '0'.repeat(64)].join('$')

function derive(password: string, salt: Buffer, options: typeof parameters) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 32, { ...options, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key))
  })
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await derive(password, salt, parameters)
  const { N, r, p } = parameters
  return ['scrypt', N, r, p, salt.toString('hex'), key.toString('hex')].join('$')
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, n, r, p, salt, key, extra] = stored.split('$')
  if (algorithm !== 'scrypt' || extra !== undefined || ![n, r, p].every(v => /^[1-9]\d*$/.test(v))
    || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{64}$/.test(key)) {
    throw new Error('Invalid password record')
  }
  const actual = await derive(password, Buffer.from(salt, 'hex'), { N: Number(n), r: Number(r), p: Number(p) })
  return timingSafeEqual(actual, Buffer.from(key, 'hex'))
}
