import { describe, expect, it } from 'vitest';
import { Invoice, Order } from '../../core/models/domain.models';
import { groupedOrders, monthKey, monthlyStatistics } from './statistics.utils';
describe('business statistics', () => {
  const order: Order = {
    id: 'order',
    customer: {
      id: 'customer',
      name: 'Khách',
      phone: '0901234567',
      gender: null,
      address: null,
      addresses: [],
    },
    customerAddress: null,
    status: 'COMPLETED',
    createdAt: '2026-10-31T18:00:00Z',
    curtains: [],
    assignments: [
      {
        id: 'a',
        orderId: 'order',
        userId: 'u',
        userName: 'Thợ',
        userPhone: '0901234567',
        role: 'CREATOR',
        assignedAt: '',
      },
      {
        id: 'b',
        orderId: 'order',
        userId: 'u',
        userName: 'Thợ',
        userPhone: '0901234567',
        role: 'SEWER',
        assignedAt: '',
      },
    ],
  };
  const invoice: Invoice = {
    id: 'invoice',
    orderId: 'order',
    customerId: 'customer',
    customerName: 'Khách',
    customerPhone: '0901234567',
    subtotal: 100,
    taxRate: 0.1,
    discount: 0,
    total: 110,
    issuedAt: '2026-11-30T18:00:00Z',
  };
  it('uses Vietnam business months at UTC boundaries', () => {
    expect(monthKey(order.createdAt)).toBe('2026-11');
    expect(monthKey(invoice.issuedAt)).toBe('2026-12');
  });
  it('counts each participating employee once per order regardless of assignment roles', () => {
    expect(groupedOrders([order], '2026-11', 'employee')).toEqual([
      { id: 'u', name: 'Thợ', count: 1 },
    ]);
  });
  it('counts orders by creation month and revenue by issued month only for completed orders', () => {
    const rows = monthlyStatistics(
      [order, { ...order, id: 'canceled', status: 'CANCELED' }],
      [invoice, { ...invoice, id: 'bad', orderId: 'canceled', total: 900 }],
      2026,
    );
    expect(rows[10].orderCount).toBe(2);
    expect(rows[10].revenue).toBe(0);
    expect(rows[11].revenue).toBe(110);
  });
});
