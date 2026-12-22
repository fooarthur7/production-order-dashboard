import { z } from 'zod'
import { ORDER_STATUSES } from '../domain/order.js'
import { ApiError } from '../errors.js'

const status = z.enum(ORDER_STATUSES, 'Choose Pending, In Progress or Completed.')

function decimal(max: number) {
  const message = `Enter a whole number from 1 to ${max}.`
  return z.string(message).regex(/^\d+$/, message).transform(Number)
    .pipe(z.int(message).min(1, message).max(max, message))
}

export const idParams = z.object({ id: decimal(Number.MAX_SAFE_INTEGER) })
export const listQuery = z.object({
  sort: z.enum(['priority', 'dueDate'], 'Choose priority or dueDate.').default('dueDate'),
  page: decimal(1000000).default(1),
  pageSize: decimal(100).default(20),
  status: status.optional(),
})

export const changeStatusBody = z.strictObject({ status, expectedStatus: status.optional() })

export function createOrderBody(today: string) {
  const quantityMessage = 'Enter a whole number from 1 to 1000000.'
  return z.strictObject({
    productName: z.string('Enter a product name.').trim()
      .refine(value => !/\p{Cc}/u.test(value), 'Remove control characters.')
      .min(1, 'Enter a product name.')
      .refine(value => [...value].length <= 120, 'Use at most 120 characters.'),
    quantity: z.int(quantityMessage).min(1, quantityMessage).max(1000000, quantityMessage),
    dueDate: z.iso.date('Enter a valid date in YYYY-MM-DD format.')
      .refine(value => value >= today, 'Choose today or a later date.'),
  })
}

export function validate<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data

  const fields: Record<string, string> = Object.create(null)
  for (const issue of result.error.issues) {
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) fields[key] = 'Unknown field.'
    } else if (issue.path.length) {
      fields[String(issue.path[0])] ??= issue.message
    } else {
      fields.body = 'Send a JSON object.'
    }
  }
  throw new ApiError(400, 'VALIDATION_ERROR', 'Check the submitted fields.', fields)
}
