import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { InvoiceRequest, Order } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { SessionService } from '../auth/session.service';
import { OrderApi } from '../orders/order.api';
import { InvoiceApi } from '../invoices/invoice.api';
import { monthKey } from '../statistics/statistics.utils';
import { StatusBadgeComponent, statusLabels } from '../../shared/status-badge.component';

@Component({
  selector: 'app-dashboard-page',
  imports: [DatePipe, RouterLink, StatusBadgeComponent],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.css',
})
export class DashboardPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly invoiceApi = inject(InvoiceApi);
  readonly session = inject(SessionService);
  readonly canReadOrders = computed(() => this.session.can('orders'));
  readonly canReadInvoices = computed(() => this.session.can('invoices'));
  readonly orders = signal<Order[]>([]);
  readonly requests = signal<InvoiceRequest[]>([]);
  readonly ordersLoading = signal(false);
  readonly invoicesLoading = signal(false);
  readonly ordersError = signal('');
  readonly invoicesError = signal('');
  readonly today = new Date();
  readonly currentMonth = monthKey(this.today.toISOString());
  readonly stages = computed(() => {
    const counts = new Map<string, number>();
    for (const order of this.orders()) {
      counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    }
    return Object.entries(statusLabels).map(([status, label]) => {
      const count = counts.get(status) ?? 0;
      return {
        status,
        label,
        count,
        share: this.orders().length ? (count / this.orders().length) * 100 : 0,
      };
    });
  });
  readonly monthly = computed(() =>
    this.orders().filter((o) => monthKey(o.createdAt) === this.currentMonth),
  );
  readonly ongoing = computed(() =>
    this.orders()
      .filter((o) => o.status !== 'COMPLETED' && o.status !== 'CANCELED')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  );
  readonly completed = computed(
    () => this.monthly().filter((o) => o.status === 'COMPLETED').length,
  );
  readonly pending = computed(() => this.requests().filter((r) => r.status === 'PENDING').length);
  ngOnInit(): void {
    if (this.canReadOrders()) void this.loadOrders();
    if (this.canReadInvoices()) void this.loadInvoices();
  }

  async loadOrders(): Promise<void> {
    if (this.ordersLoading()) return;
    this.ordersLoading.set(true);
    this.ordersError.set('');
    try {
      this.orders.set(await firstValueFrom(this.api.list()));
    } catch (e) {
      this.ordersError.set(errorMessage(e));
    } finally {
      this.ordersLoading.set(false);
    }
  }

  async loadInvoices(): Promise<void> {
    if (this.invoicesLoading()) return;
    this.invoicesLoading.set(true);
    this.invoicesError.set('');
    try {
      const first = await firstValueFrom(this.invoiceApi.requests(0, 100));
      const requests = [...first.content];
      for (let page = 1; page < first.totalPages; page++) {
        requests.push(...(await firstValueFrom(this.invoiceApi.requests(page, 100))).content);
      }
      this.requests.set(requests);
    } catch (e) {
      this.invoicesError.set(errorMessage(e));
    } finally {
      this.invoicesLoading.set(false);
    }
  }
}
