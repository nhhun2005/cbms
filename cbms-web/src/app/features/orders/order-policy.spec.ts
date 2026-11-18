import { describe, expect, it } from 'vitest';
import { Order, OrderStatus } from '../../core/models/domain.models';
import { canChangeAddress, canEditOrder, employeeTransition, nextStatus } from './order-policy';
const order: Order = {
  id: 'o',
  customer: null,
  customerAddress: null,
  status: 'ORDERED',
  createdAt: '',
  curtains: [],
  assignments: [
    {
      id: 'a',
      orderId: 'o',
      userId: 'sewer',
      userName: 'Thợ',
      userPhone: '',
      role: 'SEWER',
      assignedAt: '',
    },
    {
      id: 'b',
      orderId: 'o',
      userId: 'installer',
      userName: 'Thợ',
      userPhone: '',
      role: 'INSTALLER',
      assignedAt: '',
    },
  ],
};
describe('order action eligibility', () => {
  it('follows every sequential transition and keeps terminal states closed', () => {
    expect(nextStatus).toEqual({
      ORDERED: 'SEWING',
      SEWING: 'SEWN',
      SEWN: 'INSTALLING',
      INSTALLING: 'COMPLETED',
    });
    expect(nextStatus.COMPLETED).toBeUndefined();
    expect(nextStatus.CANCELED).toBeUndefined();
  });
  it('restricts curtain edits to ORDERED and prevents terminal address edits', () => {
    for (const status of [
      'ORDERED',
      'SEWING',
      'SEWN',
      'INSTALLING',
      'COMPLETED',
      'CANCELED',
    ] as OrderStatus[]) {
      expect(canEditOrder({ ...order, status })).toBe(status === 'ORDERED');
      expect(canChangeAddress({ ...order, status })).toBe(
        !['COMPLETED', 'CANCELED'].includes(status),
      );
    }
  });
  it('permits only the assigned worker to update their own phase', () => {
    expect(employeeTransition(order, 'sewer')).toBe('SEWING');
    expect(employeeTransition(order, 'installer')).toBeUndefined();
    expect(employeeTransition({ ...order, status: 'SEWN' }, 'installer')).toBe('INSTALLING');
    expect(employeeTransition({ ...order, status: 'INSTALLING' }, 'installer')).toBe('COMPLETED');
    expect(employeeTransition({ ...order, status: 'SEWING' }, 'sewer')).toBe('SEWN');
    expect(employeeTransition(order, 'other')).toBeUndefined();
    expect(employeeTransition({ ...order, status: 'COMPLETED' }, 'installer')).toBeUndefined();
  });
});
