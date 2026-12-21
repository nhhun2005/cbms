import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { testOrder, testMaterial } from '../../testing/fixtures';
import { ConfirmationService } from '../../shared/confirmation.service';
import { InventoryApi } from '../inventory/inventory.api';
import { SessionService } from '../auth/session.service';
import { OrderApi } from './order.api';
import { OrderDetailPage } from './order-detail.page';

function setup() {
  const result = (content: (typeof testMaterial)[]) =>
    of({ content, number: 0, totalElements: content.length, totalPages: 1 });
  const issuedMaterials = vi.fn(() => result([]));
  const stockOut = vi.fn(() => of({}));
  const ask = vi.fn().mockResolvedValue(true);
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideRouter([]),
      {
        provide: InventoryApi,
        useValue: { stockOut, issuedMaterials, materials: () => result([testMaterial]) },
      },
      { provide: ConfirmationService, useValue: { ask } },
    ],
  });
  TestBed.inject(SessionService).user.set({
    id: 'owner',
    name: 'Owner',
    phone: '0000000000',
    status: 'WORKING',
    roles: ['OWNER'],
    permissions: [
      'READ_INVENTORY',
      'WRITE_INVENTORY',
      'READ_ORDERS',
      'WRITE_ORDERS',
      'READ_EMPLOYEES',
    ],
  });
  const fixture = TestBed.createComponent(OrderDetailPage);
  const page = fixture.componentInstance;
  vi.spyOn(page, 'load').mockResolvedValue();
  page.loading.set(false);
  page.order.set(testOrder);
  page.materialChoices.items.set([testMaterial]);
  return { fixture, page, stockOut, ask, issuedMaterials };
}
describe('order detail', () => {
  it('refreshes the issued quantities for the current order after stock-out', async () => {
    const { fixture, page, issuedMaterials } = setup();
    vi.mocked(page.load).mockRestore();
    const load = vi.spyOn(page, 'load');
    const session = TestBed.inject(SessionService);
    session.user.set({
      ...session.user()!,
      permissions: ['READ_ORDERS', 'READ_INVENTORY', 'WRITE_INVENTORY'],
    });
    vi.spyOn(TestBed.inject(ActivatedRoute), 'paramMap', 'get').mockReturnValue(
      of(convertToParamMap({ id: testOrder.id })),
    );
    vi.spyOn(TestBed.inject(OrderApi), 'get').mockReturnValue(of(testOrder));
    fixture.detectChanges();
    await load.mock.results[0].value;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chưa xuất vật tư');
    issuedMaterials.mockReturnValue(
      of({
        content: [{ ...testMaterial, quantity: 2 }],
        number: 0,
        totalElements: 1,
        totalPages: 1,
      }),
    );
    page.issueForm.setValue({ materialId: testMaterial.id, quantity: 2 });
    await page.issueMaterial();
    fixture.detectChanges();
    expect(issuedMaterials).toHaveBeenCalledTimes(2);
    expect(issuedMaterials).toHaveBeenLastCalledWith(testOrder.id, 0);
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('2 m');
    expect(text).not.toContain('Chưa xuất vật tư');
  });
  it('shows the summary without issuing rights on completed orders only to inventory readers', () => {
    const { fixture, page } = setup();
    const session = TestBed.inject(SessionService);
    session.user.set({ ...session.user()!, permissions: ['READ_ORDERS', 'READ_INVENTORY'] });
    page.order.set({ ...testOrder, status: 'COMPLETED' });
    page.issuedMaterials.items.set([testMaterial]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Vật tư đã xuất');
    expect(fixture.nativeElement.querySelector('#issue-material')).toBeNull();
    session.user.set({ ...session.user()!, permissions: ['READ_ORDERS'] });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Vật tư đã xuất');
  });
  it.each([['SEWER', 'INSTALLER'], ['SEWER']])(
    'keeps staff selection when switching jobs (%s %s)',
    async (...roles: string[]) => {
      const { fixture, page } = setup();
      page.users.set([
        { id: 'staff', name: 'Staff', phone: '0000000001', status: 'WORKING', roles },
      ]);
      fixture.detectChanges();
      const user = fixture.nativeElement.querySelector('#assign-user');
      user.value = 'staff';
      user.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      const role = fixture.nativeElement.querySelector('#assign-role');
      role.value = 'INSTALLER';
      role.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('#assign-user').value).toBe('staff');
      expect(
        fixture.nativeElement
          .querySelector('#assign-role')
          .closest('form')
          .querySelector('button[type=submit]').disabled,
      ).toBe(!roles.includes('INSTALLER'));
    },
  );
  it('blocks excess quantities and issues to the displayed order after confirmation', async () => {
    const { page, stockOut, ask } = setup();
    page.issueForm.setValue({ materialId: testMaterial.id, quantity: 16 });
    await page.issueMaterial();
    expect(ask).not.toHaveBeenCalled();
    page.issueForm.controls.quantity.setValue(2);
    ask.mockResolvedValueOnce(false);
    await page.issueMaterial();
    expect(stockOut).not.toHaveBeenCalled();
    await page.issueMaterial();
    expect(stockOut).toHaveBeenCalledWith(testMaterial.id, testOrder.id, 2);
    expect(stockOut).toHaveBeenCalledTimes(1);
  });
  it('prevents issuing to closed orders', () => {
    const { page } = setup();
    for (const status of ['COMPLETED', 'CANCELED'] as const) {
      page.order.set({ ...testOrder, status });
      expect(page.canIssue()).toBe(false);
    }
  });
});
