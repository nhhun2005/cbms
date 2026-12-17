import { staffRoutes, SessionService } from './staff-ui';
import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';

const openWorkspace: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  try {
    await session.refresh();
    return router.parseUrl(session.authenticated() ? session.landing() : '/login');
  } catch {
    return router.parseUrl('/login?reason=connection');
  }
};

export const routes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [openWorkspace], children: [] },
  ...staffRoutes,
  {
    path: 'invitation',
    title: 'Đăng ký tài khoản · CBMS',
    loadComponent: () => import('./invitation.page').then((m) => m.InvitationPage),
  },
  { path: '**', redirectTo: '' },
];
