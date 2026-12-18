import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { SessionService } from '../auth/session.service';
import { AssignmentsPage } from '../assignments/assignments.page';
import { OrdersPage } from './orders.page';

describe('staff filters for order history', () => {
  let http: HttpTestingController;
  const base = environment.apiBaseUrl;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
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

  for (const role of ['OWNER', 'RECEPTIONIST']) {
    it('uses the authorized employee directory for ' + role, async () => {
      TestBed.inject(SessionService).user.set({
        id: 'staff',
        name: 'Nhân viên',
        phone: '0900000000',
        status: 'WORKING',
        roles: [role],
        permissions: ['READ_EMPLOYEES', 'READ_ORDERS'],
      });
      const orders = TestBed.createComponent(OrdersPage).componentInstance;
      const assignments = TestBed.createComponent(AssignmentsPage).componentInstance;
      const endpoint = role === 'OWNER' ? '/users' : '/users/assignable';
      const employee =
        role === 'OWNER'
          ? { id: 'retired', name: 'An', status: 'INACTIVE' }
          : { id: 'working', name: 'Bình', status: 'WORKING' };
      const filters = orders.loadFilters();
      http
        .expectOne(base + endpoint + '/page?page=0')
        .flush({ data: { content: [employee], number: 0, totalElements: 1, totalPages: 1 } });
      await filters;
      expect(orders.users()[0].id).toBe(employee.id);
      assignments.ngOnInit();
      http
        .expectOne(base + '/orders/assignments/page?page=0')
        .flush({ data: { content: [], number: 0, totalElements: 0, totalPages: 0 } });
      http
        .expectOne(base + endpoint + '/page?page=0')
        .flush({ data: { content: [employee], number: 0, totalElements: 1, totalPages: 1 } });
      await Promise.resolve();
      assignments.userId.setValue(employee.id);
      const load = assignments.load();
      http
        .expectOne(base + '/orders/assignments/page?page=0&userId=' + employee.id)
        .flush({ data: { content: [], number: 0, totalElements: 0, totalPages: 0 } });
      await load;
      expect(assignments.users()[0].id).toBe(employee.id);
    });
  }
});
