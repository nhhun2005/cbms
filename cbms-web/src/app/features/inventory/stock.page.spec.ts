import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { testMaterial, testOrder } from '../../testing/fixtures';
import { StockPage } from './stock.page';
import { ConfirmationService } from '../../shared/confirmation.service';
import { SessionService } from '../auth/session.service';
describe('stock operation integration', () => {
  let fixture: ComponentFixture<StockPage>;
  let page: StockPage;
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(SessionService).user.set({
      id: 'owner',
      name: 'Kiểm thử',
      phone: '0000000000',
      roles: ['OWNER'],
      permissions: ['READ_INVENTORY', 'WRITE_INVENTORY', 'READ_SUPPLIERS', 'READ_ORDERS'],
      status: 'WORKING',
    });
    fixture = TestBed.createComponent(StockPage);
    page = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    page.materials.set([testMaterial]);
    page.orders.set([{ ...testOrder, customerName: 'An' }]);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('requires a receiving order for stock-out and rejects quantities above stock', async () => {
    page.mode.set('OUT');
    page.form.patchValue({ materialId: testMaterial.id, quantity: 1 });
    await page.submit();
    http.expectNone(`${base}/stock-movements/out`);
    expect(page.error()).toBeTruthy();
    page.form.patchValue({ orderId: testOrder.id, quantity: testMaterial.quantity + 1 });
    await page.submit();
    expect(page.error()).toContain('vượt quá tồn kho');
    http.expectNone(`${base}/stock-movements/out`);
  });
  it('sends stock-out against the selected order and reloads inventory/history after success', async () => {
    page.mode.set('OUT');
    page.form.patchValue({ materialId: testMaterial.id, orderId: testOrder.id, quantity: 3 });
    const save = page.submit();
    TestBed.inject(ConfirmationService).finish(true);
    await Promise.resolve();
    const request = http.expectOne(`${base}/stock-movements/out`);
    expect(request.request.body).toEqual({
      materialId: testMaterial.id,
      orderId: testOrder.id,
      quantity: 3,
    });
    request.flush({ data: { id: 'movement' } });
    await Promise.resolve();
    http.expectOne(`${base}/materials/page?page=0`).flush({
      data: {
        content: [{ ...testMaterial, quantity: 12 }],
        number: 0,
        totalPages: 1,
        totalElements: 1,
      },
    });
    http
      .expectOne(`${base}/suppliers/page?page=0`)
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    http
      .expectOne(`${base}/orders/stock-options?page=0`)
      .flush({ data: { content: [testOrder], number: 0, totalPages: 1, totalElements: 1 } });
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    http
      .expectOne(`${base}/stock-movements/history/page?page=0&size=20`)
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    await save;
    expect(page.materials()[0].quantity).toBe(12);
    expect(page.success()).toContain('Đã ghi nhận');
  });
  it('loads the persisted details of an individual stock correction', async () => {
    const load = page.showMovement('adjustment');
    http.expectOne(`${base}/stock-movements/adjustment`).flush({
      data: { id: 'adjustment', type: 'ADJUSTMENT', quantity: -2, reason: 'Kiểm kê lại' },
    });
    await load;
    expect(page.selectedMovement()?.reason).toBe('Kiểm kê lại');
    expect(page.selectedMovement()?.quantity).toBe(-2);
  });
  it('excludes terminal orders and prevents reversal of stock-in beyond available quantity', () => {
    page.orders.set([{ ...testOrder, customerName: 'An', status: 'COMPLETED' }]);
    expect(page.activeOrders()).toEqual([]);
    expect(
      page.canDelete({
        id: 'movement',
        materialId: testMaterial.id,
        materialName: testMaterial.name,
        supplierId: null,
        supplierName: null,
        orderId: null,
        type: 'IN',
        quantity: 16,
        currentMaterialQuantity: 15,
        createdAt: '',
      }),
    ).toBe(false);
  });

  it('offers only suppliers seen in history to a sewer without supplier directory access', async () => {
    TestBed.inject(SessionService).user.update((user) => ({
      ...user!,
      roles: ['SEWER'],
      permissions: ['READ_INVENTORY'],
    }));
    fixture.detectChanges();
    http
      .expectOne(base + '/materials/page?page=0')
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    http.expectNone(base + '/suppliers');
    http.expectNone(base + '/suppliers/page?page=0');
    http.expectOne(base + '/stock-movements/sources?page=0').flush({
      data: { content: [{ id: 's1', name: 'An' }], number: 0, totalPages: 1, totalElements: 1 },
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    http.expectOne(base + '/stock-movements/history/page?page=0&size=20').flush({
      data: {
        content: [
          { id: 'a', supplierId: 's1', supplierName: 'An' },
          { id: 'b', supplierId: 's1', supplierName: 'An' },
          { id: 'c', supplierId: null, supplierName: null },
        ],
        number: 0,
        totalPages: 1,
        totalElements: 3,
      },
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const select = fixture.nativeElement.querySelector('#history-supplier') as HTMLSelectElement;
    expect(select?.options.length).toBe(2);
    expect(select.options[1].textContent).toContain('An');
    fixture.componentInstance.filters.controls.supplierId.setValue('s1');
    const filter = fixture.componentInstance.history();
    http
      .expectOne(base + '/stock-movements/history/page?page=0&size=20&supplierId=s1')
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    await filter;
    fixture.detectChanges();
    expect(select.options.length).toBe(2);
  });

  it('marks both date fields when the end date precedes the start date', async () => {
    const instance = fixture.componentInstance;
    instance.filters.patchValue({ from: '2026-02-02', to: '2026-02-01' });
    fixture.detectChanges();
    http
      .expectOne(base + '/materials/page?page=0')
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    http
      .expectOne(base + '/suppliers/page?page=0')
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    http
      .expectOne(base + '/orders/stock-options?page=0')
      .flush({ data: { content: [], number: 0, totalPages: 1, totalElements: 0 } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    http.expectNone(base + '/stock-movements/history');
    await fixture.whenStable();
    fixture.detectChanges();
    for (const id of ['history-from', 'history-to']) {
      expect(fixture.nativeElement.querySelector('#' + id).getAttribute('aria-invalid')).toBe(
        'true',
      );
    }
    expect(fixture.nativeElement.querySelector('#history-date-error')?.textContent).toContain(
      'Ngày',
    );
    const to = fixture.nativeElement.querySelector('#history-to') as HTMLInputElement;
    to.value = '2026-02-02';
    to.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#history-date-error')).toBeNull();
  });
});
