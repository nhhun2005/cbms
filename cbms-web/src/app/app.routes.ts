import { Routes } from '@angular/router';
import { staffRoutes } from './staff.routes';

export const routes: Routes = [
  ...staffRoutes,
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
