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
  const path = request.url.slice(base.length).split('?')[0];
  const publicRequest =
    path.startsWith('/public/') || path === '/invitations/verify' || path === '/invitations/accept';
  const sessionEndpoint =
    path === '/auth/csrf' || path === '/auth/login' || path === '/auth/logout';
  const protectedWrite =
    !publicRequest && !sessionEndpoint && !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
  const send = request.clone({ withCredentials: true });
  const response = protectedWrite
    ? defer(() => session.csrfHeaders()).pipe(
        switchMap((headers) => {
          let authorized = send.headers;
          for (const name of headers.keys()) authorized = authorized.set(name, headers.get(name)!);
          return next(send.clone({ headers: authorized }));
        }),
      )
    : next(send);
  return response.pipe(
    timeout(15_000),
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !publicRequest &&
        !path.startsWith('/auth/')
      ) {
        session.expire();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
