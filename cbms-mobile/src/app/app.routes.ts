import { staffRoutes, SessionService } from './staff-ui';
import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router, Routes } from '@angular/router';

const openWorkspace: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  try {
    await session.refresh();
    if (!session.authenticated()) return router.parseUrl('/login');
    return new RedirectCommand(router.parseUrl(session.landing()), {
      info: session.checkedLanding,
    });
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
