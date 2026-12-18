import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { testCustomer, testOrder } from '../../testing/fixtures';
import { SessionService } from '../auth/session.service';
import { OrderCreatePage } from './order-create.page';
describe('order creation integration', () => {
  let page: OrderCreatePage;
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    TestBed.inject(SessionService).user.set({
      id: 'session-user',
      name: 'Nhân viên kiểm thử',
      phone: '0000000000',
      status: 'WORKING',
      roles: ['OWNER'],
      permissions: [],
    });
    page = TestBed.createComponent(OrderCreatePage).componentInstance;
    page.customers.set([testCustomer]);
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
      vi.restoreAllMocks();
    }
  });
  it('sends the active customer address and curtain items while leaving creator attribution to the API', async () => {
    page.form.controls.customerId.setValue(testCustomer.id);
    const selected = page.customerChanged();
    http.expectOne(`${base}/customers/${testCustomer.id}`).flush({ data: testCustomer });
    await selected;
    expect(page.addresses().map((a) => a.id)).toEqual(['address-test']);
    page.form.controls.customerAddressId.setValue('address-test');
    page.curtains.at(0).setValue({ width: 2.4, height: 2.7 });
    page.addCurtain();
    page.curtains.at(1).setValue({ width: 1.8, height: 2.6 });
    const save = page.submit();
    const request = http.expectOne(`${base}/orders`);
    expect(request.request.body).toEqual({
      customerId: testCustomer.id,
      customerAddressId: 'address-test',
      curtains: [
        { width: 2.4, height: 2.7 },
        { width: 1.8, height: 2.6 },
      ],
    });
    request.flush({ data: testOrder });
    await save;
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/manage/orders', testOrder.id]);
  });
  it('blocks inactive addresses and zero dimensions before issuing a mutation', async () => {
    page.form.controls.customerId.setValue(testCustomer.id);
    const selected = page.customerChanged();
    http.expectOne(`${base}/customers/${testCustomer.id}`).flush({ data: testCustomer });
    await selected;
    page.form.controls.customerAddressId.setValue('inactive-address');
    page.curtains.at(0).setValue({ width: 0, height: 2 });
    await page.submit();
    http.expectNone(`${base}/orders`);
    expect(page.curtains.at(0).invalid).toBe(true);
    page.curtains.at(0).controls.width.setValue(2);
    await page.submit();
    http.expectNone(`${base}/orders`);
    expect(page.error()).toBeTruthy();
  });
});
