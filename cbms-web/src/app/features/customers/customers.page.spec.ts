import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { testCustomer } from '../../testing/fixtures';
import { CustomersPage } from './customers.page';
describe('customer address integration', () => {
  let page: CustomersPage;
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    page = TestBed.createComponent(CustomersPage).componentInstance;
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('sends only type and text when editing an address', async () => {
    page.select(testCustomer);
    page.editAddress(testCustomer.addresses[0]);
    page.addressForm.controls.address.setValue('Địa chỉ đã sửa');
    const save = page.saveAddress();
    const request = http.expectOne(`${base}/customers/${testCustomer.id}/addresses/address-test`);
    expect(request.request.body).toEqual({
      type: 'RESIDENTIAL',
      address: 'Địa chỉ đã sửa',
    });
    request.flush({ data: { ...testCustomer.addresses[0], address: 'Địa chỉ đã sửa' } });
    await Promise.resolve();
    await Promise.resolve();
    http
      .expectOne(`${base}/customers/page?page=0`)
      .flush({ data: { content: [testCustomer], number: 0, totalPages: 1, totalElements: 1 } });
    await save;
    expect(page.addressOpen()).toBe(false);
  });
  it('sends only type and text when adding an address', async () => {
    page.select(testCustomer);
    page.editAddress();
    page.addressForm.controls.address.setValue('Địa chỉ mới');
    const save = page.saveAddress();
    const request = http.expectOne(`${base}/customers/${testCustomer.id}/addresses`);
    expect(request.request.body).toEqual({ type: 'RESIDENTIAL', address: 'Địa chỉ mới' });
    request.flush({ data: testCustomer.addresses[0] });
    await Promise.resolve();
    await Promise.resolve();
    http
      .expectOne(`${base}/customers/page?page=0`)
      .flush({ data: { content: [testCustomer], number: 0, totalPages: 1, totalElements: 1 } });
    await save;
  });
  it('rejects a name shorter than two characters after trimming', async () => {
    page.edit();
    page.form.patchValue({ name: ' a ', phone: '0000000000' });
    await page.save();
    expect(page.form.controls.name.invalid).toBe(true);
    http.expectNone(`${base}/customers`);
  });
});
