import type { NewOrder } from '@/types/order'

export type FieldErrors = Partial<Record<keyof NewOrder, string>>

export function today() {
  const now = new Date()
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
}

export function validateOrder({ productName, quantity, dueDate }: NewOrder): FieldErrors {
  const errors: FieldErrors = {}
  const name = productName.trim()
  if (!name) errors.productName = 'Enter a product name.'
  else if (/\p{Cc}/u.test(name)) errors.productName = 'Remove control characters.'
  else if ([...name].length > 120) errors.productName = 'Use at most 120 characters.'

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000000) {
    errors.quantity = 'Enter a whole number from 1 to 1000000.'
  }

  const date = new Date(dueDate)
  if (!dueDate) errors.dueDate = 'Choose a due date.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !Number.isFinite(date.getTime())
    || date.toISOString().slice(0, 10) !== dueDate) {
    errors.dueDate = 'Enter a valid date in YYYY-MM-DD format.'
  } else if (dueDate < today()) {
    errors.dueDate = 'Choose today or a later date.'
  }
  return errors
}
