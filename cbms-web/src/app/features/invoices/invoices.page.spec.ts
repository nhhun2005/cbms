import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { testInvoice, testOrder, testRequestPage } from '../../testing/fixtures';
import { ConfirmationService } from '../../shared/confirmation.service';
import { provideRouter } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { InvoicesPage } from './invoices.page';
describe('invoice issuance integration', () => {
  let page: InvoicesPage;
  let http: HttpTestingController;
  let confirm: ConfirmationService;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.inject(SessionService).user.set({
      id: 'owner',
      name: 'Kiểm thử',
      phone: '0900000001',
      status: 'WORKING',
      roles: ['OWNER'],
      permissions: ['READ_INVOICES', 'WRITE_INVOICES', 'READ_ORDERS'],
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
  it('offers direct issuance only for completed orders without an invoice', () => {
    page.orders.set([{ ...testOrder, customerName: 'An' }]);
    expect(page.eligibleOrders()).toEqual([]);
    page.orders.set([{ ...testOrder, customerName: 'An', status: 'COMPLETED' }]);
    page.chooseOrder(testOrder.id);
    expect(page.issuanceOrderId()).toBe(testOrder.id);
    page.invoices.set([testInvoice]);
    expect(page.eligibleOrders()).toEqual([]);
  });
  it('sends only custom price when updating and displays server-calculated totals', async () => {
    page.orders.set([{ ...testOrder, customerName: 'An', status: 'COMPLETED' }]);
    page.invoices.set([testInvoice]);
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
    http.expectOne(`${base}/invoices/page?page=0`).flush({
      data: {
        content: [{ ...testInvoice, total: 99, discount: 10 }],
        number: 0,
        totalPages: 1,
        totalElements: 1,
      },
    });
    http.expectOne(`${base}/orders/billable?page=0`).flush({
      data: {
        content: [{ ...testOrder, status: 'COMPLETED' }],
        number: 0,
        totalPages: 1,
        totalElements: 1,
      },
    });
    http.expectOne(`${base}/invoice-requests?page=0&size=20`).flush({ data: testRequestPage });
    await save;
    expect(page.selected()?.total).toBe(99);
    expect(page.selected()?.discount).toBe(10);
    expect(page.editing()).toBe(false);
  });
});
