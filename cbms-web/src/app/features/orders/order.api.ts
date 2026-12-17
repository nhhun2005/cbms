import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import {
  Assignment,
  AssignmentRole,
  Curtain,
  CurtainInput,
  Order,
  OrderInput,
  OrderStatus,
} from '../../core/models/domain.models';

export interface OrderListItem {
  id: string;
  customerName: string;
  customerPhone: string | null;
  status: OrderStatus;
  createdAt: string;
}

interface OrderListPage {
  content: OrderListItem[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export interface OrderDashboard {
  stages: { status: OrderStatus; total: number }[];
  ongoing: Omit<OrderListItem, 'customerPhone'>[];
  monthly: number;
  completed: number;
}

interface OrderFilters {
  status?: string;
  customerId?: string;
  userId?: string;
}

@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly api = inject(ApiClient);
  list(filters: OrderFilters = {}) {
    return this.api.get<Order[]>('/orders', { ...filters });
  }
  page(page: number, filters: OrderFilters & { query: string }) {
    return this.api.get<OrderListPage>('/orders/page', { ...filters, page, size: 15 });
  }
  dashboard() {
    return this.api.get<OrderDashboard>('/orders/dashboard');
  }
  get(id: string) {
    return this.api.get<Order>(`/orders/${id}`);
  }
  create(input: OrderInput) {
    return this.api.post<Order>('/orders', input);
  }
  status(id: string, status: OrderStatus) {
    return this.api.patch<Order>(`/orders/${id}/status`, { status });
  }
  address(id: string, customerAddressId: string) {
    return this.api.put<Order>(`/orders/${id}/address`, { customerAddressId });
  }
  deletionEligibility(id: string) {
    return this.api.get<boolean>(`/orders/${id}/deletable`);
  }
  delete(id: string) {
    return this.api.delete(`/orders/${id}`);
  }
  addCurtain(orderId: string, input: CurtainInput) {
    return this.api.post<Curtain>('/curtains', { orderId, ...input });
  }
  updateCurtain(id: string, input: CurtainInput) {
    return this.api.put<Curtain>(`/curtains/${id}`, input);
  }
  deleteCurtain(id: string) {
    return this.api.delete(`/curtains/${id}`);
  }
  assign(orderId: string, userId: string, role: Exclude<AssignmentRole, 'CREATOR'>) {
    return this.api.post<Assignment>(`/orders/${orderId}/assignments`, { userId, role });
  }
  removeAssignment(orderId: string, id: string) {
    return this.api.delete(`/orders/${orderId}/assignments/${id}`);
  }
  assignments(userId: string) {
    return this.api.get<Assignment[]>(`/orders/assignments/user/${userId}`);
  }
}
