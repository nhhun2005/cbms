import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Invoice, Order } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { OrderApi } from '../orders/order.api';
import { InvoiceApi } from '../invoices/invoice.api';
import { groupedOrders, monthlyStatistics } from './statistics.utils';

@Component({
  selector: 'app-statistics-page',
  imports: [CurrencyPipe, ReactiveFormsModule],
  templateUrl: './statistics.page.html',
})
export class StatisticsPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly invoiceApi = inject(InvoiceApi);
  readonly orders = signal<Order[]>([]);
  readonly invoices = signal<Invoice[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly year = signal(
    Number(
      new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(
        new Date(),
      ),
    ),
  );
  readonly month = signal(
    Number(
      new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', month: 'numeric' }).format(
        new Date(),
      ),
    ),
  );
  readonly group = signal<'customer' | 'employee'>('customer');
  readonly yearControl = new FormControl(this.year(), {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.min(2000),
      Validators.max(9999),
      Validators.pattern(/^[0-9]{4}$/),
    ],
  });
  readonly rows = computed(() => monthlyStatistics(this.orders(), this.invoices(), this.year()));
  readonly total = computed(() => this.rows().reduce((s, r) => s + r.revenue, 0));
  readonly groups = computed(() =>
    groupedOrders(
      this.orders(),
      `${this.year()}-${String(this.month()).padStart(2, '0')}`,
      this.group(),
    ),
  );
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [orders, invoices] = await Promise.all([
        firstValueFrom(this.api.list()),
        firstValueFrom(this.invoiceApi.list()),
      ]);
      this.orders.set(orders);
      this.invoices.set(invoices);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  applyYear(): void {
    if (this.yearControl.valid) this.year.set(this.yearControl.value);
    else this.yearControl.markAsTouched();
  }
  setMonth(event: Event): void {
    this.month.set(Number((event.target as HTMLSelectElement).value));
  }
  setGroup(event: Event): void {
    this.group.set(
      (event.target as HTMLSelectElement).value === 'employee' ? 'employee' : 'customer',
    );
  }
}
