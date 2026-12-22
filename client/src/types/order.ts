export type OrderSort = 'priority' | 'dueDate'
export type OrderStatus = 'Pending' | 'In Progress' | 'Completed'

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
  priorityScore: number | null
  isOverdue: boolean
  allowedStatuses: OrderStatus[]
}

export interface OrderList {
  data: Order[]
  meta: { page: number, pageSize: number, total: number, totalPages: number }
  summary: { overdue: number, pending: number, inProgress: number, completed: number }
}
