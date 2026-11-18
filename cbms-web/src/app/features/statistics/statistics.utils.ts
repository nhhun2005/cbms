import { Invoice, Order } from '../../core/models/domain.models';
const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
});
export function monthKey(instant: string): string {
  const date = new Date(instant);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = partsFormatter.formatToParts(date);
  return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}`;
}
export function monthlyStatistics(
  orders: readonly Order[],
  invoices: readonly Invoice[],
  year: number,
) {
  const completed = new Set(orders.filter((o) => o.status === 'COMPLETED').map((o) => o.id));
  return Array.from({ length: 12 }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, '0')}`;
    return {
      month: index + 1,
      orderCount: orders.filter((o) => monthKey(o.createdAt) === key).length,
      revenue: invoices
        .filter((i) => completed.has(i.orderId) && monthKey(i.issuedAt) === key)
        .reduce((sum, i) => sum + i.total, 0),
    };
  });
}
export function groupedOrders(
  orders: readonly Order[],
  key: string,
  group: 'customer' | 'employee',
) {
  const result = new Map<string, { id: string; name: string; count: number }>();
  for (const order of orders.filter((o) => monthKey(o.createdAt) === key)) {
    const members =
      group === 'customer'
        ? order.customer
          ? [{ id: order.customer.id, name: order.customer.name }]
          : []
        : order.assignments.map((a) => ({ id: a.userId, name: a.userName }));
    const unique = new Map(members.map((m) => [m.id, m]));
    for (const member of unique.values()) {
      const row = result.get(member.id) ?? { ...member, count: 0 };
      row.count++;
      result.set(member.id, row);
    }
  }
  return [...result.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'),
  );
}
