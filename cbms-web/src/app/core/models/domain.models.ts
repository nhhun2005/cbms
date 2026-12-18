export type OrderStatus = 'ORDERED' | 'SEWING' | 'SEWN' | 'INSTALLING' | 'COMPLETED' | 'CANCELED';
export type AssignmentRole = 'CREATOR' | 'SEWER' | 'INSTALLER';
export interface CustomerAddress {
  id: string;
  customerId: string | null;
  type: 'RESIDENTIAL' | 'OFFICE';
  address: string;
  latitude: number | null;
  longitude: number | null;
  isActive: boolean;
}
export interface Customer {
  id: string;
  name: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  address: string | null;
  phone: string;
  addresses: CustomerAddress[];
}
export interface CustomerInput {
  name: string;
  phone: string;
  gender: Customer['gender'];
  address: string | null;
}
export interface AddressInput {
  type: CustomerAddress['type'];
  address: string;
  latitude: number | null;
  longitude: number | null;
}
export interface Curtain {
  id: string;
  orderId: string;
  width: number;
  height: number;
}
export interface CurtainInput {
  width: number;
  height: number;
}
export interface Assignment {
  id: string;
  orderId: string;
  userId: string;
  userName: string;
  userPhone: string;
  role: AssignmentRole;
  assignedAt: string;
}
export interface Order {
  id: string;
  customer: Customer | null;
  customerAddress: CustomerAddress | null;
  status: OrderStatus;
  createdAt: string;
  curtains: Curtain[];
  assignments: Assignment[];
}
export interface OrderInput {
  customerId: string;
  customerAddressId: string;
  curtains: CurtainInput[];
}
export interface User {
  id: string;
  name: string;
  phone: string;
  status: 'WORKING' | 'INACTIVE';
  roles: string[] | null;
}
export interface Permission {
  id: string;
  name: string;
}
export interface Role {
  id: string;
  name: string;
  permissions: Permission[] | null;
}
export interface Invitation {
  token: string;
  invitationUrl: string;
  expiresAt: string;
}
export interface Material {
  used?: boolean;
  id: string;
  name: string;
  description: string | null;
  unit: string;
  quantity: number;
  price: number;
  imageUrl: string | null;
  updatedAt: string;
}
export interface MaterialInput {
  name: string;
  description: string | null;
  unit: string;
  quantity: number | null;
  price: number;
  imageUrl: string | null;
}
export interface Supplier {
  used?: boolean;
  id: string;
  name: string;
  contact: string;
}
export interface Movement {
  closedOrder?: boolean;
  id: string;
  materialId: string;
  materialName: string;
  supplierId: string | null;
  supplierName: string | null;
  orderId: string | null;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  reason?: string | null;
  correctedBy?: string | null;
  voidedAt?: string | null;
  quantity: number;
  currentMaterialQuantity: number;
  createdAt: string;
}
export interface Invoice {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  subtotal: number;
  taxRate: number;
  discount: number;
  total: number;
  issuedAt: string;
}
export interface InvoiceRequest {
  customerName?: string;
  id: string | null;
  orderId: string;
  requestedAt: string | null;
  status: 'NOT_REQUESTED' | 'PENDING' | 'ISSUED';
  invoiceId: string | null;
}
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}
export interface PublicOrder {
  id: string;
  status: OrderStatus;
  createdAt: string;
  curtains: Pick<Curtain, 'id' | 'width' | 'height'>[];
  priceStatus: 'ISSUED' | 'UNAVAILABLE';
  priceStatusLabel: string;
  price: Pick<Invoice, 'id' | 'subtotal' | 'taxRate' | 'discount' | 'total' | 'issuedAt'> | null;
}
