import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, defer, switchMap, throwError, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionService } from '../../features/auth/session.service';

export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  const base = environment.apiBaseUrl.replace(/\/$/, '');
  if (!(request.url === base || request.url.startsWith(`${base}/`))) return next(request);
  const session = inject(SessionService);
  const router = inject(Router);
  const authenticatedRequest =
    !request.url.startsWith(`${base}/auth/`) &&
    !request.url.startsWith(`${base}/public/`) &&
    request.url !== `${base}/invitations/verify` &&
    request.url !== `${base}/invitations/accept`;
  const send = () => next(request.clone({ withCredentials: true }));
  const response = authenticatedRequest
    ? defer(() => session.refresh()).pipe(
        switchMap(() => {
          if (!session.authenticated())
            return throwError(
              () =>
                new HttpErrorResponse({
                  status: 401,
                  statusText: 'Unauthorized',
                  url: request.url,
                }),
            );
          return send();
        }),
      )
    : send();
  return response.pipe(
    timeout(15_000),
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !request.url.startsWith(`${base}/auth/`)
      ) {
        session.expire();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
