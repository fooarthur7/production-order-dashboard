import type { NewOrder, Order, OrderStatus } from '../domain/order.js'
import { allowedStatuses, canChangeStatus } from '../domain/order-status.js'
import { orderPriority } from '../domain/order-priority.js'
import { InvalidStatusTransitionError, OrderNotFoundError, StatusConflictError } from '../domain/order-errors.js'
import type { createOrderRepository } from '../repositories/order-repository.js'

type OrderRepository = ReturnType<typeof createOrderRepository>

function view(order: Order, today: string) {
  return {
    ...order,
    priorityScore: orderPriority(order.status, order.dueDate, order.quantity, today),
    isOverdue: order.status !== 'Completed' && order.dueDate < today,
    allowedStatuses: allowedStatuses(order.status),
  }
}

export function createOrderService(repo: OrderRepository) {
  return {
    list(options: Parameters<OrderRepository['list']>[0], today: string) {
      const { page, pageSize } = options
      const { orders, total } = repo.list(options, today)
      return {
        data: orders.map(order => view(order, today)),
        meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
        summary: repo.summary(today),
      }
    },
    create(input: NewOrder, today: string) {
      return view(repo.create(input), today)
    },
    changeStatus(id: number, status: OrderStatus, today: string, expectedStatus?: OrderStatus) {
      const current = repo.findById(id)
      if (!current) throw new OrderNotFoundError()
      if (expectedStatus !== undefined && current.status !== expectedStatus) throw new StatusConflictError()
      if (!canChangeStatus(current.status, status)) {
        throw new InvalidStatusTransitionError()
      }
      const updated = repo.updateStatus(id, current.status, status)
      if (!updated) throw new StatusConflictError()
      return view(updated, today)
    },
  }
}
