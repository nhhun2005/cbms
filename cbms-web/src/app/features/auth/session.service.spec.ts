import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, beforeEach, afterEach, it, expect } from 'vitest';
import { SessionService, SessionUser } from './session.service';
import { environment } from '../../../environments/environment';

describe('cookie session integration', () => {
  let service: SessionService;
  let http: HttpTestingController;
  const base = `${environment.apiBaseUrl}/auth`;
  const user: SessionUser = {
    id: 'real-user-id',
    name: 'Nhân viên',
    phone: '0901234567',
    status: 'WORKING',
    roles: ['SEWER'],
    permissions: ['READ_ORDERS'],
  };
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
    }
  });

  it('restores from server session and does not make duplicate parallel requests', async () => {
    const first = service.restore();
    const second = service.restore();
    const request = http.expectOne(`${base}/me`);
    expect(request.request.withCredentials).toBe(true);
    request.flush({ data: user, message: 'ok' });
    await Promise.all([first, second]);
    expect(service.user()).toEqual(user);
    expect(service.ready()).toBe(true);
  });

  it('treats 401 as anonymous but propagates connection failures', async () => {
    const restoration = service.restore();
    http
      .expectOne(`${base}/me`)
      .flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    await restoration;
    expect(service.user()).toBeNull();
    expect(service.ready()).toBe(true);
  });

  it('does not mistake server failures for a signed-out session', async () => {
    const restoration = service.restore();
    const result = expect(restoration).rejects.toMatchObject({ status: 503 });
    http
      .expectOne(`${base}/me`)
      .flush({ message: 'unavailable' }, { status: 503, statusText: 'Unavailable' });
    await result;
    expect(service.ready()).toBe(false);
  });

  it('fetches a CSRF token before sending login credentials, then uses server identity', async () => {
    const login = service.login(user.phone, 'test-pass');
    http
      .expectOne(`${base}/csrf`)
      .flush({ data: { token: 'csrf-test', headerName: 'X-XSRF-TOKEN' }, message: 'ok' });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const request = http.expectOne(`${base}/login`);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('csrf-test');
    expect(request.request.body).toEqual({ phone: user.phone, password: 'test-pass' });
    expect(request.request.withCredentials).toBe(true);
    request.flush({ data: user, message: 'ok' });
    await login;
    expect(service.landing()).toBe('/employee/work');
  });

  it('retains identity when logout fails rather than claiming success', async () => {
    service.user.set(user);
    const logout = service.logout();
    const result = expect(logout).rejects.toMatchObject({ status: 500 });
    http.expectOne(`${base}/csrf`).flush({ data: { token: 'token', headerName: 'X-XSRF-TOKEN' } });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    http.expectOne(`${base}/logout`).flush({}, { status: 500, statusText: 'error' });
    await result;
    expect(service.user()).toEqual(user);
  });
});
