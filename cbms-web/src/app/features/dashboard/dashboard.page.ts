import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/error-message';
import { SessionService } from '../auth/session.service';
import { OrderApi, OrderDashboard } from '../orders/order.api';
import { InvoiceApi } from '../invoices/invoice.api';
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
  readonly dashboard = signal<OrderDashboard | null>(null);
  readonly pending = signal(0);
  readonly ordersLoading = signal(false);
  readonly invoicesLoading = signal(false);
  readonly ordersError = signal('');
  readonly invoicesError = signal('');
  readonly today = new Date();
  readonly totalOrders = computed(
    () => this.dashboard()?.stages.reduce((total, stage) => total + stage.total, 0) ?? 0,
  );
  readonly stages = computed(() => {
    const counts = new Map<string, number>(
      this.dashboard()?.stages.map((stage) => [stage.status, stage.total]),
    );
    const total = this.totalOrders();
    return Object.entries(statusLabels).map(([status, label]) => {
      const count = counts.get(status) ?? 0;
      return {
        status,
        label,
        count,
        share: total ? (count / total) * 100 : 0,
      };
    });
  });
  readonly ongoing = computed(() => this.dashboard()?.ongoing ?? []);
  ngOnInit(): void {
    if (this.canReadOrders()) void this.loadOrders();
    if (this.canReadInvoices()) void this.loadInvoices();
  }

  async loadOrders(): Promise<void> {
    if (this.ordersLoading()) return;
    this.ordersLoading.set(true);
    this.ordersError.set('');
    try {
      this.dashboard.set(await firstValueFrom(this.api.dashboard()));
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
      this.pending.set(await firstValueFrom(this.invoiceApi.pendingRequestCount()));
    } catch (e) {
      this.invoicesError.set(errorMessage(e));
    } finally {
      this.invoicesLoading.set(false);
    }
  }
}
