import { Injectable, inject } from '@angular/core';
import { ApiClient } from '../../core/api/api-client';
import { InvoiceRequest, PublicOrder } from '../../core/models/domain.models';
export type PublicOrderSummary = Pick<PublicOrder, 'id' | 'status' | 'createdAt'>;

@Injectable({ providedIn: 'root' })
export class TrackingApi {
  private readonly api = inject(ApiClient);
  lookup(phone: string, page: number) {
    return this.api.post<{ content: PublicOrderSummary[]; hasNext: boolean }>(
      `/public/orders/lookup/page?page=${page}&size=20`,
      { phone },
    );
  }
  detail(id: string, phone: string) {
    return this.api.post<PublicOrder>(`/public/orders/${id}/lookup`, { phone });
  }
  requestStatus(id: string, phone: string) {
    return this.api.post<InvoiceRequest>(`/public/orders/${id}/invoice-request/lookup`, { phone });
  }
  requestInvoice(id: string, phone: string) {
    return this.api.post<InvoiceRequest>(`/public/orders/${id}/invoice-request`, { phone });
  }
}
