import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { beforeEach, afterEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { areaGuard, authenticatedGuard } from './auth.guards';
@Component({ template: '' })
class GuardTestPage {}
describe('authenticated route guards', () => {
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  const state = { url: '/manage/employees' } as RouterStateSnapshot;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: GuardTestPage }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });
  it('redirects anonymous users and retains a local return URL', async () => {
    const result = TestBed.runInInjectionContext(() =>
      authenticatedGuard(new ActivatedRouteSnapshot(), state),
    );
    http
      .expectOne(`${base}/auth/me`)
      .flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    const target = (await result) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(target)).toBe(
      '/login?returnUrl=%2Fmanage%2Femployees',
    );
  });
  it('redirects a sewer away from owner-only modules using server roles', async () => {
    const route = new ActivatedRouteSnapshot();
    route.data = { area: 'employees' };
    const result = TestBed.runInInjectionContext(() => areaGuard(route, state));
    http.expectOne(`${base}/auth/me`).flush({
      data: {
        id: 'worker',
        name: 'Thợ',
        phone: '0000000000',
        status: 'WORKING',
        roles: ['SEWER'],
        permissions: ['READ_ORDERS'],
      },
    });
    const target = (await result) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(target)).toBe('/employee/work');
  });
});
