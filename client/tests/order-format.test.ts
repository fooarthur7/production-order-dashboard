import { expect, it, vi } from 'vitest'

it('shows the same due date west of UTC', async () => {
  vi.stubEnv('TZ', 'America/Los_Angeles')
  try {
    const { formatDate } = await import('@/lib/order-format')
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026')
  } finally {
    vi.unstubAllEnvs()
  }
})
