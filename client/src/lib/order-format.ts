const numbers = new Intl.NumberFormat('en-US')
const dates = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
})

export function orderId(id: number) {
  return 'PO-' + String(id).padStart(5, '0')
}

export function count(value: number) {
  return numbers.format(value)
}

export function formatDate(date: string) {
  return dates.format(new Date(date))
}
