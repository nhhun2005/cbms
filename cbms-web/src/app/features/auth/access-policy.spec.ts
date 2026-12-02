import { describe, expect, it } from 'vitest';
import { canAccess, landingPage, staffKinds } from './access-policy';
import { safeReturnUrl } from './auth.guards';

describe('staff navigation policy', () => {
  it('maps actual Vietnamese and English role names without granting unknown roles', () => {
    expect(staffKinds(['Thợ lắp đặt', 'Thợ may', 'OWNER'])).toEqual([
      'installer',
      'sewer',
      'owner',
    ]);
    expect(canAccess(['unknown'], 'employees')).toBe(false);
    expect(canAccess([], 'orders')).toBe(false);
  });
  it('recognizes the existing Chủ tiệm role and opens the owner workspace', () => {
    expect(staffKinds(['Chủ tiệm'])).toEqual(['owner']);
    expect(canAccess(['Chủ tiệm'], 'dashboard')).toBe(true);
    expect(canAccess(['Chủ tiệm'], 'employees')).toBe(true);
    expect(canAccess(['Chủ tiệm'], 'access-control')).toBe(true);
    expect(landingPage(['Chủ tiệm'])).toBe('/manage/dashboard');
  });
  it('limits employee modules and chooses role-specific landing routes', () => {
    expect(canAccess(['SEWER'], 'inventory')).toBe(true);
    expect(canAccess(['INSTALLER'], 'inventory')).toBe(false);
    expect(canAccess(['SEWER'], 'invoices')).toBe(false);
    expect(canAccess(['RECEPTIONIST'], 'statistics')).toBe(false);
    expect(canAccess(['OWNER'], 'access-control')).toBe(true);
    expect(landingPage(['SEWER'])).toBe('/employee/work');
    expect(landingPage([])).toBe('/manage/account');
  });
  it('rejects external and protocol-relative post-login destinations', () => {
    expect(safeReturnUrl('https://evil.test')).toBeNull();
    expect(safeReturnUrl('//evil.test')).toBeNull();
    expect(safeReturnUrl('/manage\\evil.test')).toBeNull();
    expect(safeReturnUrl('/manage/orders/abc')).toBe('/manage/orders/abc');
  });
});
