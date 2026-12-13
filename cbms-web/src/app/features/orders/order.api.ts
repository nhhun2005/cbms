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
@Injectable({ providedIn: 'root' })
export class OrderApi {
  private readonly api = inject(ApiClient);
  list(filters: { status?: string; customerId?: string; userId?: string } = {}) {
    return this.api.get<Order[]>('/orders', filters);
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
