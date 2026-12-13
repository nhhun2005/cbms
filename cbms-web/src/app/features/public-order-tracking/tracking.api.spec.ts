import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { TrackingApi } from './tracking.api';
describe('public lookup HTTP contract', () => {
  let api: TrackingApi;
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(TrackingApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('sends phone only in JSON body and preserves backend pagination', async () => {
    const response = firstValueFrom(api.lookup('0000000000', 2));
    const request = http.expectOne(`${base}/public/orders/lookup/page?page=2&size=20`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ phone: '0000000000' });
    expect(request.request.urlWithParams).not.toContain('0000000000');
    request.flush({ data: [], message: 'ok' });
    expect(await response).toEqual([]);
  });
  it('uses separate request-status and submission endpoints without calling staff APIs', async () => {
    const status = firstValueFrom(api.requestStatus('order', '0000000000'));
    const request = http.expectOne(`${base}/public/orders/order/invoice-request/lookup`);
    request.flush({
      data: {
        id: null,
        orderId: 'order',
        requestedAt: null,
        status: 'NOT_REQUESTED',
        invoiceId: null,
      },
    });
    expect((await status).status).toBe('NOT_REQUESTED');
    const submit = firstValueFrom(api.requestInvoice('order', '0000000000'));
    const mutation = http.expectOne(`${base}/public/orders/order/invoice-request`);
    expect(mutation.request.body).toEqual({ phone: '0000000000' });
    mutation.flush({
      data: {
        id: 'request',
        orderId: 'order',
        requestedAt: '2026-11-19T00:00:00Z',
        status: 'PENDING',
        invoiceId: null,
      },
    });
    expect((await submit).status).toBe('PENDING');
  });
  it('propagates lookup errors instead of producing a false empty result', async () => {
    const lookup = firstValueFrom(api.lookup('0000000000', 0));
    const assertion = expect(lookup).rejects.toMatchObject({ status: 503 });
    http
      .expectOne(`${base}/public/orders/lookup/page?page=0&size=20`)
      .flush({ message: 'unavailable' }, { status: 503, statusText: 'Unavailable' });
    await assertion;
  });
});
