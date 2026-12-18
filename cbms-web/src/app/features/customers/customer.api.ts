import { ListPage } from '../../shared/paged-list';
import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import {
  AddressInput,
  Customer,
  CustomerAddress,
  CustomerInput,
} from '../../core/models/domain.models';

@Injectable({ providedIn: 'root' })
export class CustomerApi {
  private readonly api = inject(ApiClient);
  list(page = 0, query = '') {
    return this.api.get<ListPage<Customer>>('/customers/page', { page, query });
  }
  options(page: number, query: string) {
    return this.api.get<ListPage<Pick<Customer, 'id' | 'name' | 'phone'>>>('/customers/options', {
      page,
      query,
    });
  }
  get(id: string) {
    return this.api.get<Customer>(`/customers/${id}`);
  }
  create(input: CustomerInput) {
    return this.api.post<Customer>('/customers', input);
  }
  update(id: string, input: CustomerInput) {
    return this.api.put<Customer>(`/customers/${id}`, input);
  }
  delete(id: string) {
    return this.api.delete(`/customers/${id}`);
  }
  addAddress(id: string, input: AddressInput) {
    return this.api.post<CustomerAddress>(`/customers/${id}/addresses`, input);
  }
  updateAddress(id: string, addressId: string, input: AddressInput) {
    return this.api.put<CustomerAddress>(`/customers/${id}/addresses/${addressId}`, input);
  }
  addressStatus(id: string, addressId: string, active: boolean) {
    return this.api.patch<CustomerAddress>(
      `/customers/${id}/addresses/${addressId}/${active ? 'enable' : 'disable'}`,
    );
  }
  deleteAddress(id: string, addressId: string) {
    return this.api.delete(`/customers/${id}/addresses/${addressId}`);
  }
}
