import { apiInterceptor, API_BASE_URL, STAFF_ONLY } from './staff-ui';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { DATE_PIPE_DEFAULT_OPTIONS } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';

export function mobileApiUrl(location: Pick<Location, 'hostname'>): string {
  return 'http://' + location.hostname + ':8080/api/v1';
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withInterceptors([apiInterceptor])),
    { provide: API_BASE_URL, useFactory: () => mobileApiUrl(window.location) },
    { provide: STAFF_ONLY, useValue: true },
    { provide: DATE_PIPE_DEFAULT_OPTIONS, useValue: { timezone: '+0700' } },
  ],
};
