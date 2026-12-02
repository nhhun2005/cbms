export type WorkspaceArea =
  | 'dashboard'
  | 'orders'
  | 'customers'
  | 'assignments'
  | 'inventory'
  | 'suppliers'
  | 'invoices'
  | 'statistics'
  | 'employees'
  | 'access-control'
  | 'work'
  | 'account';
export type StaffKind = 'owner' | 'receptionist' | 'sewer' | 'installer';

const roles: Record<string, StaffKind> = {
  OWNER: 'owner',
  SHOP_OWNER: 'owner',
  CHU_TIEM: 'owner',
  CHU_CUA_HANG: 'owner',
  RECEPTIONIST: 'receptionist',
  LE_TAN: 'receptionist',
  SEWER: 'sewer',
  THO_MAY: 'sewer',
  INSTALLER: 'installer',
  THO_LAP_DAT: 'installer',
};
const areas: Record<StaffKind, readonly WorkspaceArea[]> = {
  owner: [
    'dashboard',
    'orders',
    'customers',
    'assignments',
    'inventory',
    'suppliers',
    'invoices',
    'statistics',
    'employees',
    'access-control',
    'work',
    'account',
  ],
  receptionist: [
    'orders',
    'customers',
    'assignments',
    'inventory',
    'suppliers',
    'invoices',
    'account',
  ],
  sewer: ['work', 'inventory', 'account'],
  installer: ['work', 'account'],
};
export function staffKinds(names: readonly string[]): StaffKind[] {
  return [
    ...new Set(
      names
        .map(
          (name) =>
            roles[
              name
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/[đĐ]/g, 'd')
                .trim()
                .toUpperCase()
                .replace(/[\s-]+/g, '_')
            ],
        )
        .filter((kind): kind is StaffKind => kind !== undefined),
    ),
  ];
}
export function canAccess(names: readonly string[], area: WorkspaceArea): boolean {
  return area === 'account' || staffKinds(names).some((kind) => areas[kind].includes(area));
}
export function landingPage(names: readonly string[]): string {
  const kinds = staffKinds(names);
  if (kinds.includes('owner')) return '/manage/dashboard';
  if (kinds.includes('receptionist')) return '/manage/orders';
  if (kinds.includes('sewer') || kinds.includes('installer')) return '/employee/work';
  return '/manage/account';
}
