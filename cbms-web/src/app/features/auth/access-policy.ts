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
const readPermissions: Partial<Record<WorkspaceArea, string>> = {
  orders: 'READ_ORDERS',
  work: 'READ_ORDERS',
  assignments: 'READ_ORDERS',
  customers: 'READ_CUSTOMERS',
  inventory: 'READ_INVENTORY',
  suppliers: 'READ_SUPPLIERS',
  invoices: 'READ_INVOICES',
  statistics: 'READ_STATISTICS',
  employees: 'READ_EMPLOYEES',
  'access-control': 'READ_ACCESS_CONTROL',
};

export function canAccess(
  names: readonly string[],
  area: WorkspaceArea,
  permissions: readonly string[],
): boolean {
  const permission = readPermissions[area];
  return (
    area === 'account' ||
    (staffKinds(names).some((kind) => areas[kind].includes(area)) &&
      (!permission || permissions.includes(permission)))
  );
}
export function landingPage(names: readonly string[], permissions: readonly string[]): string {
  if (canAccess(names, 'dashboard', permissions)) return '/manage/dashboard';
  if (canAccess(names, 'orders', permissions)) return '/manage/orders';
  if (canAccess(names, 'work', permissions)) return '/employee/work';
  return '/manage/account';
}
