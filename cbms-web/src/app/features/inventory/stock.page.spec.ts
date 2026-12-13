import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { testMaterial, testOrder } from '../../testing/fixtures';
import { StockPage } from './stock.page';
import { ConfirmationService } from '../../shared/confirmation.service';
import { SessionService } from '../auth/session.service';
describe('stock operation integration', () => {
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
    page = TestBed.createComponent(StockPage).componentInstance;
    http = TestBed.inject(HttpTestingController);
    page.materials.set([testMaterial]);
    page.orders.set([testOrder]);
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
    http.expectOne(`${base}/materials`).flush({ data: [{ ...testMaterial, quantity: 12 }] });
    http.expectOne(`${base}/suppliers`).flush({ data: [] });
    http.expectOne(`${base}/orders`).flush({ data: [testOrder] });
    await Promise.resolve();
    await Promise.resolve();
    http.expectOne(`${base}/stock-movements/history`).flush({ data: [] });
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
    page.orders.set([{ ...testOrder, status: 'COMPLETED' }]);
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
});
