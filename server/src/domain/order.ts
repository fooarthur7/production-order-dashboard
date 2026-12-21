export const ORDER_STATUSES = ['Pending', 'In Progress', 'Completed'] as const
export type OrderStatus = typeof ORDER_STATUSES[number]

export interface NewOrder {
  productName: string
  quantity: number
  dueDate: string
}

export interface Order extends NewOrder {
  id: number
  status: OrderStatus
  createdAt: string
  updatedAt: string
}
