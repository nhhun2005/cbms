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
    expect(canAccess(['unknown'], 'employees', ['READ_EMPLOYEES'])).toBe(false);
    expect(canAccess([], 'orders', [])).toBe(false);
  });
  it('recognizes the existing Chủ tiệm role and opens the owner workspace', () => {
    expect(staffKinds(['Chủ tiệm'])).toEqual(['owner']);
    expect(canAccess(['Chủ tiệm'], 'dashboard', [])).toBe(true);
    expect(canAccess(['Chủ tiệm'], 'employees', ['READ_EMPLOYEES'])).toBe(true);
    expect(canAccess(['Chủ tiệm'], 'access-control', ['READ_ACCESS_CONTROL'])).toBe(true);
    expect(landingPage(['Chủ tiệm'], [])).toBe('/manage/dashboard');
  });
  it('limits employee modules and chooses role-specific landing routes', () => {
    expect(canAccess(['SEWER'], 'inventory', ['READ_INVENTORY'])).toBe(true);
    expect(canAccess(['INSTALLER'], 'inventory', ['READ_INVENTORY'])).toBe(false);
    expect(canAccess(['SEWER'], 'invoices', ['READ_INVOICES'])).toBe(false);
    expect(canAccess(['RECEPTIONIST'], 'statistics', ['READ_STATISTICS'])).toBe(false);
    expect(canAccess(['OWNER'], 'access-control', ['READ_ACCESS_CONTROL'])).toBe(true);
    expect(landingPage(['SEWER'], ['READ_ORDERS'])).toBe('/employee/work');
    expect(canAccess(['OWNER'], 'orders', ['WRITE_ORDERS'])).toBe(false);
    expect(landingPage([], [])).toBe('/manage/account');
  });
  it('rejects external and protocol-relative post-login destinations', () => {
    expect(safeReturnUrl('https://evil.test')).toBeNull();
    expect(safeReturnUrl('//evil.test')).toBeNull();
    expect(safeReturnUrl('/manage\\evil.test')).toBeNull();
    expect(safeReturnUrl('/manage/orders/abc')).toBe('/manage/orders/abc');
  });
});
