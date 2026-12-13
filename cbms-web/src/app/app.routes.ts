import { Routes } from '@angular/router';
import { areaGuard, authenticatedGuard } from './features/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Đăng nhập · CBMS',
    loadComponent: () => import('./features/auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'set-password',
    loadComponent: () =>
      import('./features/auth/pages/set-password/set-password.component').then(
        (m) => m.SetPasswordComponent,
      ),
  },
  {
    path: 'manage',
    canActivate: [authenticatedGuard],
    canActivateChild: [areaGuard],
    loadComponent: () => import('./layouts/workspace.layout').then((m) => m.WorkspaceLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        data: { area: 'dashboard' },
        title: 'Tổng quan · CBMS',
        loadComponent: () =>
          import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'orders/new',
        data: { area: 'orders', permissions: ['WRITE_ORDERS', 'READ_CUSTOMERS'] },
        title: 'Tạo đơn hàng · CBMS',
        loadComponent: () =>
          import('./features/orders/order-create.page').then((m) => m.OrderCreatePage),
      },
      {
        path: 'orders/:id',
        data: { area: 'orders' },
        title: 'Chi tiết đơn hàng · CBMS',
        loadComponent: () =>
          import('./features/orders/order-detail.page').then((m) => m.OrderDetailPage),
      },
      {
        path: 'orders',
        data: { area: 'orders' },
        title: 'Đơn hàng · CBMS',
        loadComponent: () => import('./features/orders/orders.page').then((m) => m.OrdersPage),
      },
      {
        path: 'customers',
        data: { area: 'customers' },
        title: 'Khách hàng · CBMS',
        loadComponent: () =>
          import('./features/customers/customers.page').then((m) => m.CustomersPage),
      },
      {
        path: 'assignments',
        data: { area: 'assignments' },
        title: 'Phân công · CBMS',
        loadComponent: () =>
          import('./features/assignments/assignments.page').then((m) => m.AssignmentsPage),
      },
      {
        path: 'inventory',
        data: { area: 'inventory' },
        title: 'Kho vật tư · CBMS',
        loadComponent: () =>
          import('./features/inventory/materials.page').then((m) => m.MaterialsPage),
      },
      {
        path: 'stock',
        data: { area: 'inventory' },
        title: 'Nhập xuất kho · CBMS',
        loadComponent: () => import('./features/inventory/stock.page').then((m) => m.StockPage),
      },
      {
        path: 'suppliers',
        data: { area: 'suppliers' },
        title: 'Nhà cung cấp · CBMS',
        loadComponent: () =>
          import('./features/suppliers/suppliers.page').then((m) => m.SuppliersPage),
      },
      {
        path: 'invoices',
        data: { area: 'invoices' },
        title: 'Hóa đơn · CBMS',
        loadComponent: () =>
          import('./features/invoices/invoices.page').then((m) => m.InvoicesPage),
      },
      {
        path: 'statistics',
        data: { area: 'statistics' },
        title: 'Thống kê · CBMS',
        loadComponent: () =>
          import('./features/statistics/statistics.page').then((m) => m.StatisticsPage),
      },
      {
        path: 'employees',
        data: { area: 'employees' },
        title: 'Nhân viên · CBMS',
        loadComponent: () =>
          import('./features/employees/employees.page').then((m) => m.EmployeesPage),
      },
      {
        path: 'access-control',
        data: { area: 'access-control' },
        title: 'Vai trò và quyền · CBMS',
        loadComponent: () =>
          import('./features/access-control/access-control.page').then((m) => m.AccessControlPage),
      },
      {
        path: 'account',
        data: { area: 'account' },
        title: 'Tài khoản · CBMS',
        loadComponent: () => import('./features/auth/account.page').then((m) => m.AccountPage),
      },
    ],
  },
  {
    path: 'employee',
    canActivate: [authenticatedGuard],
    canActivateChild: [areaGuard],
    loadComponent: () => import('./layouts/workspace.layout').then((m) => m.WorkspaceLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'work' },
      {
        path: 'work',
        data: { area: 'work' },
        title: 'Công việc của tôi · CBMS',
        loadComponent: () => import('./features/assignments/work.page').then((m) => m.WorkPage),
      },
      {
        path: 'work/:id',
        data: { area: 'work', employee: true },
        title: 'Chi tiết công việc · CBMS',
        loadComponent: () =>
          import('./features/orders/order-detail.page').then((m) => m.OrderDetailPage),
      },
      {
        path: 'account',
        data: { area: 'account' },
        title: 'Tài khoản · CBMS',
        loadComponent: () => import('./features/auth/account.page').then((m) => m.AccountPage),
      },
    ],
  },
  {
    path: '',
    loadComponent: () => import('./layouts/public.layout').then((m) => m.PublicLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tracking' },
      {
        path: 'tracking',
        title: 'Tra cứu đơn hàng · CBMS',
        loadComponent: () =>
          import('./features/public-order-tracking/tracking.page').then((m) => m.TrackingPage),
      },
      {
        path: 'preview',
        title: 'Xem thử rèm · CBMS',
        loadComponent: () =>
          import('./features/curtain-preview/curtain-preview.page').then(
            (m) => m.CurtainPreviewPage,
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'tracking' },
];
