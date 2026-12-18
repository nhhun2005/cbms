import { inject } from '@angular/core';
import { CanActivateChildFn, Router } from '@angular/router';
import { SessionService } from './session.service';
import { WorkspaceArea } from './access-policy';

export const areaGuard: CanActivateChildFn = async (route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);
  try {
    if (router.currentNavigation()?.extras.info !== session.checkedLanding) {
      await session.refresh();
    }
  } catch {
    return router.createUrlTree(['/login'], { queryParams: { reason: 'connection' } });
  }
  if (!session.authenticated())
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  const area = route.data['area'] as WorkspaceArea | undefined;
  const permissions = (route.data['permissions'] as string[] | undefined) ?? [];
  return (
    ((!area || session.can(area)) && permissions.every((permission) => session.has(permission))) ||
    router.createUrlTree([session.landing()])
  );
};

export function safeReturnUrl(url: string | null): string | null {
  return url && /^\/(manage|employee)(\/[^\\]*)?$/.test(url) && !url.includes('//') ? url : null;
}
