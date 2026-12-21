import { addDays } from '../domain/calendar-date.js'
import { ORDER_STATUSES, type Order } from '../domain/order.js'

const products = [
  'Stainless steel mounting bracket', 'Aluminium heat sink', 'Hydraulic pump housing',
  'Conveyor drive roller', 'Brass valve body', 'Nylon spacer', 'Motor shaft coupling',
  'Rubber flange gasket', 'Bearing sleeve', 'ABS control panel cover',
]

const quantities = [10, 500, 15000, 2500, 50, 800, 12000, 4000, 100, 7500, 1500]

type SampleOrder = Pick<Order, 'productName' | 'quantity' | 'status' | 'dueDate'>

export function sampleOrders(count: number, today: string): SampleOrder[] {
  return Array.from({ length: count }, (_, i) => ({
    productName: products[i % products.length],
    quantity: quantities[i % quantities.length],
    status: ORDER_STATUSES[i % ORDER_STATUSES.length],
    dueDate: addDays(today, (i * 13) % 56 - 10),
  }))
}
