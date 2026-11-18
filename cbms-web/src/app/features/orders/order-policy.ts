import { Order, OrderStatus } from '../../core/models/domain.models';
export const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  ORDERED: 'SEWING',
  SEWING: 'SEWN',
  SEWN: 'INSTALLING',
  INSTALLING: 'COMPLETED',
};
export const actionLabels: Partial<Record<OrderStatus, string>> = {
  ORDERED: 'Bắt đầu may',
  SEWING: 'Đánh dấu may xong',
  SEWN: 'Bắt đầu lắp',
  INSTALLING: 'Xác nhận hoàn thành',
};
export function canEditOrder(order: Pick<Order, 'status'>): boolean {
  return order.status === 'ORDERED';
}
export function canChangeAddress(order: Pick<Order, 'status'>): boolean {
  return order.status !== 'COMPLETED' && order.status !== 'CANCELED';
}
export function employeeTransition(order: Order, userId: string): OrderStatus | undefined {
  const roles = order.assignments.filter((a) => a.userId === userId).map((a) => a.role);
  if ((order.status === 'ORDERED' || order.status === 'SEWING') && roles.includes('SEWER'))
    return nextStatus[order.status];
  if ((order.status === 'SEWN' || order.status === 'INSTALLING') && roles.includes('INSTALLER'))
    return nextStatus[order.status];
  return undefined;
}
