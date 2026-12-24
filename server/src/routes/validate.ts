import type { z } from 'zod'
import { ApiError } from '../errors.js'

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
