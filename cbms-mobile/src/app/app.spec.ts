import { App } from './app';
import { SessionService, ConfirmationService } from './staff-ui';
import { InvitationPage, invitationToken } from './invitation.page';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { appConfig, mobileApiUrl } from './app.config';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from './app.routes';

describe('Android staff entry', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
  });

  it('keeps the API on the WebView host for SameSite cookies', () => {
    expect(mobileApiUrl(new URL('http://100.64.0.1:4200'))).toBe('http://100.64.0.1:8080/api/v1');
  });

  it('offers only staff routes, including the protected employee workflows', () => {
    expect(routes.find((r) => r.path === 'manage')?.children?.map((r) => r.path)).toEqual(
      expect.arrayContaining([
        'dashboard',
        'orders',
        'customers',
        'assignments',
        'inventory',
        'stock',
        'suppliers',
        'invoices',
        'statistics',
        'employees',
        'access-control',
        'account',
      ]),
    );
    expect(routes.find((r) => r.path === 'employee')?.children?.map((r) => r.path)).toContain(
      'work/:id',
    );
    expect(routes.find((r) => r.path === 'manage')?.canActivateChild).toHaveLength(1);
    expect(routes.find((r) => r.path === 'employee')?.canActivateChild).toHaveLength(1);
  });

  it('checks the session once and loads a bounded work list on Android startup', async () => {
    const harness = await RouterTestingHarness.create();
    const http = TestBed.inject(HttpTestingController);
    const navigation = harness.navigateByUrl('/');
    await new Promise((resolve) => setTimeout(resolve, 0));
    const base = 'http://localhost:8080/api/v1';
    http.expectOne(base + '/auth/me').flush({
      data: {
        id: 'worker',
        name: 'An',
        status: 'WORKING',
        roles: ['Thợ may'],
        permissions: ['READ_ORDERS'],
      },
    });
    await navigation;
    harness.detectChanges();
    http.expectOne(base + '/orders/work?page=0').flush({
      data: { content: [], number: 0, totalElements: 0, totalPages: 0 },
    });
    expect(TestBed.inject(Router).url).toBe('/employee/work');
    http.verify();
  });

  it('shows login for an expired session without a customer link', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/');
    const http = TestBed.inject(HttpTestingController);
    await new Promise((resolve) => setTimeout(resolve, 0));
    http
      .expectOne('http://localhost:8080/api/v1/auth/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    await navigation;
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement?.querySelector('#login-phone')).toBeTruthy();
    expect(harness.routeNativeElement?.querySelector('a[href="/tracking"]')).toBeNull();
    http.verify();
  });
});

describe('Android local application', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
  });

  it('distinguishes connection failure from an expired session', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/');
    const http = TestBed.inject(HttpTestingController);
    await new Promise((resolve) => setTimeout(resolve, 0));
    http.expectOne('http://localhost:8080/api/v1/auth/me').error(new ProgressEvent('error'));
    await navigation;
    expect(harness.routeNativeElement?.querySelector('[role=alert]')?.textContent).toContain(
      'kết nối',
    );
    http.verify();
  });

  it('sends the session cookie and CSRF header to the local API', async () => {
    const http = TestBed.inject(HttpTestingController);
    const login = TestBed.inject(SessionService).login('0900000000', 'password');
    const csrf = http.expectOne('http://localhost:8080/api/v1/auth/csrf');
    expect(csrf.request.withCredentials).toBe(true);
    csrf.flush({ data: { headerName: 'X-XSRF-TOKEN', token: 'csrf' } });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const request = http.expectOne('http://localhost:8080/api/v1/auth/login');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf');
    request.flush({
      data: { status: 'WORKING', roles: ['Thợ may'], permissions: ['READ_ORDERS'] },
    });
    await login;
    expect(TestBed.inject(SessionService).landing()).toBe('/employee/work');
    http.verify();
  });

  it.each(['expired', 'offline', 'role change'])(
    'rechecks a resumed session on %s',
    async (reason) => {
      const session = TestBed.inject(SessionService);
      const user = {
        id: '1',
        name: 'An',
        phone: '0900000000',
        status: 'WORKING' as const,
        roles: ['Thợ may'],
        permissions: ['READ_ORDERS'],
      };
      session.user.set(user);
      session.ready.set(true);
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
      const redirect = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      TestBed.createComponent(App).detectChanges();
      window.dispatchEvent(new Event('cbms-resume'));
      const http = TestBed.inject(HttpTestingController);
      const me = http.expectOne('http://localhost:8080/api/v1/auth/me');
      if (reason === 'offline') me.error(new ProgressEvent('error'));
      else if (reason === 'expired') me.flush(null, { status: 401, statusText: 'Unauthorized' });
      else me.flush({ data: { ...user, roles: ['Thợ lắp đặt'] } });
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (reason === 'role change') {
        expect(redirect).toHaveBeenCalledWith('/employee/work', { replaceUrl: true });
      } else {
        expect(session.authenticated()).toBe(false);
        expect(navigate).toHaveBeenCalledWith(['/login'], {
          queryParams: reason === 'offline' ? { reason: 'connection' } : { returnUrl: '/' },
          replaceUrl: true,
        });
      }
      http.verify();
    },
  );

  it('cancels an open confirmation before leaving the page', async () => {
    const app = TestBed.createComponent(App);
    const confirm = TestBed.inject(ConfirmationService);
    const result = confirm.ask('Hủy đơn?', 'Xác nhận');
    const back = new Event('cbms-back', { cancelable: true });
    app.componentInstance.back(back);
    expect(back.defaultPrevented).toBe(true);
    expect(await result).toBe(false);
  });

  it('submits the pasted invitation through the form button', () => {
    const fixture = TestBed.createComponent(InvitationPage);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const token = '1'.repeat(64);
    fixture.componentInstance.link.setValue('http://localhost:4200/set-password?token=' + token);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button[type=submit]').click();
    expect(navigate).toHaveBeenCalledWith(['/set-password'], {
      queryParams: { token },
      replaceUrl: true,
    });
  });

  it('extracts a single token without visiting the pasted invitation host', () => {
    const token = 'a'.repeat(64);
    const url = 'http://localhost:4200/set-password?token=' + token;
    expect(invitationToken(url)).toBe(token);
    expect(invitationToken(url + '&token=' + token)).toBeNull();
    expect(invitationToken(url.replace('set-password', 'login'))).toBeNull();
    expect(invitationToken('javascript:alert(1)')).toBeNull();
    expect(invitationToken('http://localhost/set-password?token=short')).toBeNull();
  });
});
