import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { testInvoice, testOrder, testRequestPage } from '../../testing/fixtures';
import { ConfirmationService } from '../../shared/confirmation.service';
import { InvoicesPage } from './invoices.page';
describe('invoice issuance integration', () => {
  let page: InvoicesPage;
  let http: HttpTestingController;
  let confirm: ConfirmationService;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    page = TestBed.createComponent(InvoicesPage).componentInstance;
    http = TestBed.inject(HttpTestingController);
    confirm = TestBed.inject(ConfirmationService);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('requires a pending request and completed order, and excludes already issued orders', () => {
    const request = {
      id: 'request',
      orderId: testOrder.id,
      requestedAt: '',
      status: 'PENDING' as const,
      invoiceId: null,
    };
    page.orders.set([testOrder]);
    expect(page.eligible(request)).toBe(false);
    page.orders.set([{ ...testOrder, status: 'COMPLETED' }]);
    expect(page.eligible(request)).toBe(true);
    page.invoices.set([testInvoice]);
    expect(page.eligible(request)).toBe(false);
  });
  it('sends only custom price when updating and displays server-calculated totals', async () => {
    page.orders.set([{ ...testOrder, status: 'COMPLETED' }]);
    page.detail(testInvoice);
    page.editing.set(true);
    page.mode.set('custom');
    page.customPrice.setValue(99);
    const save = page.save();
    confirm.finish(true);
    await Promise.resolve();
    const request = http.expectOne(`${base}/invoices/${testInvoice.id}`);
    expect(request.request.body).toEqual({ discount: null, customPrice: 99 });
    request.flush({ data: { ...testInvoice, total: 99, discount: 10 } });
    await Promise.resolve();
    http
      .expectOne(`${base}/invoices`)
      .flush({ data: [{ ...testInvoice, total: 99, discount: 10 }] });
    http.expectOne(`${base}/orders`).flush({ data: [{ ...testOrder, status: 'COMPLETED' }] });
    http.expectOne(`${base}/invoice-requests?page=0&size=20`).flush({ data: testRequestPage });
    await save;
    expect(page.selected()?.total).toBe(99);
    expect(page.selected()?.discount).toBe(10);
    expect(page.editing()).toBe(false);
  });
});
