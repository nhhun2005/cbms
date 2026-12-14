import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SessionService } from '../auth/session.service';
import { OrderApi } from './order.api';
import { EmployeeApi } from '../employees/employee.api';
import { CustomerApi } from '../customers/customer.api';
import { Customer, Order, User } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { StatusBadgeComponent, statusLabels } from '../../shared/status-badge.component';

@Component({
  selector: 'app-orders-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, StatusBadgeComponent],
  templateUrl: './orders.page.html',
  styleUrl: './orders.page.css',
})
export class OrdersPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly customerApi = inject(CustomerApi);
  private readonly staffApi = inject(EmployeeApi);
  readonly orders = signal<Order[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly users = signal<User[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly filterError = signal('');
  readonly filtersLoading = signal(false);
  readonly page = signal(0);
  readonly query = signal('');
  readonly session = inject(SessionService);
  readonly statuses = Object.entries(statusLabels);
  readonly form = new FormGroup({
    query: new FormControl('', { nonNullable: true }),
    status: new FormControl('', { nonNullable: true }),
    customerId: new FormControl('', { nonNullable: true }),
    userId: new FormControl('', { nonNullable: true }),
  });
  readonly filtered = computed(() => {
    const q = this.query().toLocaleLowerCase('vi');
    return this.orders().filter(
      (o) =>
        !q ||
        [o.id, o.customer?.name, o.customer?.phone].some((v) =>
          v?.toLocaleLowerCase('vi').includes(q),
        ),
    );
  });
  readonly visible = computed(() =>
    this.filtered().slice(this.page() * 15, (this.page() + 1) * 15),
  );
  ngOnInit(): void {
    void this.load();
    void this.loadFilters();
  }
  async loadFilters(): Promise<void> {
    if (this.filtersLoading()) return;
    this.filtersLoading.set(true);
    this.filterError.set('');
    try {
      const [customers, staff] = await Promise.allSettled([
        this.session.has('READ_CUSTOMERS')
          ? firstValueFrom(this.customerApi.list())
          : Promise.resolve([]),
        this.session.has('READ_EMPLOYEES')
          ? firstValueFrom(this.staffApi.assignable())
          : Promise.resolve([]),
      ]);
      if (customers.status === 'fulfilled') this.customers.set(customers.value);
      if (staff.status === 'fulfilled') this.users.set(staff.value);
      if (customers.status === 'rejected' || staff.status === 'rejected') {
        this.filterError.set('Một số lựa chọn lọc chưa tải được.');
      }
    } finally {
      this.filtersLoading.set(false);
    }
  }

  clear(): void {
    if (this.loading()) return;
    this.form.reset();
    void this.load();
  }

  async load(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.page.set(0);
    this.query.set(this.form.controls.query.value.trim());
    try {
      const f = this.form.getRawValue();
      this.orders.set(
        await firstValueFrom(
          this.api.list({ status: f.status, customerId: f.customerId, userId: f.userId }),
        ),
      );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
}
