import { Customer, Invoice, Material, Order } from '../core/models/domain.models';
/** Synthetic test fixtures, never imported by the application. */
export const testCustomer: Customer = {
  id: 'customer-test',
  name: 'Khách kiểm thử',
  phone: '0000000000',
  gender: null,
  address: null,
  addresses: [
    {
      id: 'address-test',
      customerId: 'customer-test',
      type: 'RESIDENTIAL',
      address: 'Địa chỉ kiểm thử',
      latitude: 10,
      longitude: 105,
      isActive: true,
    },
    {
      id: 'inactive-address',
      customerId: 'customer-test',
      type: 'OFFICE',
      address: 'Địa chỉ ngừng dùng',
      latitude: null,
      longitude: null,
      isActive: false,
    },
  ],
};
export const testOrder: Order = {
  id: 'order-test',
  customer: testCustomer,
  customerAddress: testCustomer.addresses[0],
  status: 'ORDERED',
  createdAt: '2026-11-19T00:00:00Z',
  curtains: [{ id: 'curtain-test', orderId: 'order-test', width: 2.4, height: 2.7 }],
  assignments: [],
};
export const testMaterial: Material = {
  id: 'material-test',
  name: 'Vật tư kiểm thử',
  description: null,
  unit: 'm',
  quantity: 15,
  price: 100,
  imageUrl: null,
  updatedAt: '2026-11-19T00:00:00Z',
};
export const testInvoice: Invoice = {
  id: 'invoice-test',
  orderId: 'order-test',
  customerId: testCustomer.id,
  customerName: testCustomer.name,
  customerPhone: testCustomer.phone,
  subtotal: 100,
  taxRate: 0.1,
  discount: 0,
  total: 110,
  issuedAt: '2026-11-19T00:00:00Z',
};
export const testRequestPage = {
  content: [],
  number: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
};
