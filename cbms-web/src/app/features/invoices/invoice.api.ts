import { ListPage } from '../../shared/paged-list';
import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { Invoice, InvoiceRequest, Page } from '../../core/models/domain.models';
@Injectable({ providedIn: 'root' })
export class InvoiceApi {
  private readonly api = inject(ApiClient);
  list(page = 0, query = '') {
    return this.api.get<ListPage<Invoice>>('/invoices/page', { page, query });
  }
  get(id: string) {
    return this.api.get<Invoice>(`/invoices/${id}`);
  }
  requests(page = 0, size = 20) {
    return this.api.get<Page<InvoiceRequest>>('/invoice-requests', { page, size });
  }
  pendingRequestCount() {
    return this.api.get<number>('/invoice-requests/pending-count');
  }
  create(orderId: string, discount: number) {
    return this.api.post<Invoice>('/invoices', { orderId, discount });
  }
  custom(orderId: string, customPrice: number) {
    return this.api.post<Invoice>('/invoices/custom-price', { orderId, customPrice });
  }
  update(id: string, input: { discount: number | null; customPrice: number | null }) {
    return this.api.put<Invoice>(`/invoices/${id}`, input);
  }
}
