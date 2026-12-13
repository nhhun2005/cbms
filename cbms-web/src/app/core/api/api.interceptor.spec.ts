import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { apiInterceptor } from './api.interceptor';
import { SessionService } from '../../features/auth/session.service';
describe('API session boundary', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => {
    try {
      http.verify();
    } finally {
      TestBed.resetTestingModule();
      vi.restoreAllMocks();
    }
  });
  it('does not send credentials to a third-party image host or a similar API prefix', async () => {
    for (const url of ['https://images.example.test/room.png', `${base}0/orders`]) {
      const response = firstValueFrom(client.get(url));
      const request = http.expectOne(url);
      expect(request.request.withCredentials).toBe(false);
      request.flush({});
      await response;
    }
  });
  it('sends a CSRF header with internal mutations and clears a session rejected by the server', async () => {
    TestBed.inject(SessionService).user.set({
      id: 'session',
      name: 'Test',
      phone: '0000000000',
      status: 'WORKING',
      roles: ['OWNER'],
      permissions: [],
    });
    const mutation = firstValueFrom(client.post(`${base}/orders`, {}));
    const assertion = expect(mutation).rejects.toMatchObject({ status: 401 });
    http
      .expectOne(`${base}/auth/csrf`)
      .flush({ data: { token: 'token', headerName: 'X-XSRF-TOKEN' } });
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    const request = http.expectOne(`${base}/orders`);
    expect(request.request.headers.get('X-XSRF-TOKEN')).toBe('token');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });
    await assertion;
    expect(TestBed.inject(SessionService).user()).toBeNull();
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/login'], expect.any(Object));
  });
  it('leaves public phone lookup independent of employee sessions', async () => {
    const response = firstValueFrom(
      client.post(`${base}/public/orders/lookup`, { phone: '0000000000' }),
    );
    http.expectNone(`${base}/auth/csrf`);
    const request = http.expectOne(`${base}/public/orders/lookup`);
    request.flush({ data: [] });
    await response;
  });
});
