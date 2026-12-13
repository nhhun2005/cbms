import { Component, OnInit, computed, inject, signal } from '@angular/core';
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
  imports: [RouterLink, StatusBadgeComponent],
  template: `<header class="page-header">
      <div>
        <h1>Tổng quan cửa hàng</h1>
        <p>Theo dõi công việc và đơn hàng hôm nay</p>
      </div>
      @if (canReadOrders() && session.has('WRITE_ORDERS') && session.has('READ_CUSTOMERS')) {
        <a class="button" routerLink="/manage/orders/new">Tạo đơn hàng</a>
      }
    </header>
    @if (error()) {
      <p class="notice error" role="alert">
        {{ error() }}
        <button class="secondary" (click)="load()" [disabled]="loading()">Tải lại</button>
      </p>
    }
    @if (loading()) {
      <p role="status">Đang tải tổng quan…</p>
    } @else if (!error()) {
      <div class="summary-grid">
        @if (canReadOrders()) {
          <article class="card">
            <h2>Đơn hàng trong tháng</h2>
            <p class="metric">{{ monthly().length }} đơn</p>
            <p class="muted">{{ ongoing().length }} đơn đang thực hiện</p>
          </article>
          <article class="card">
            <h2>Đơn đã hoàn thành</h2>
            <p class="metric">{{ completed() }} đơn</p>
            <p class="muted">Trong tháng hiện tại</p>
          </article>
        }
        @if (canReadInvoices()) {
          <article class="card">
            <h2>Yêu cầu hóa đơn</h2>
            <p class="metric">{{ pending() }} yêu cầu</p>
            <a routerLink="/manage/invoices">Cần xử lý</a>
          </article>
        }
      </div>
      @if (canReadOrders()) {
        <section class="card">
          <h2>Công việc cần ưu tiên</h2>
          @for (order of ongoing().slice(0, 5); track order.id) {
            <div
              class="actions spaced"
              style="padding:16px;background:#f9fbfc;margin:8px 0;border-radius:8px"
            >
              <strong>{{ order.id.slice(0, 8) }} · {{ order.customer?.name }}</strong>
              <div class="actions">
                <app-status-badge [status]="order.status" /><a
                  class="button secondary"
                  [routerLink]="['/manage/orders', order.id]"
                  >Xem chi tiết</a
                >
              </div>
            </div>
          }
          @if (!ongoing().length) {
            <p class="empty">Chưa có công việc đang thực hiện.</p>
          }
        </section>
        <section class="card">
          <h2>Tiến độ xử lý đơn hàng</h2>
          <div class="summary-grid">
            @for (status of statuses; track status[0]) {
              <div style="padding:16px;background:#fafcfd;border-radius:10px">
                <p>{{ status[1] }}</p>
                <p class="metric">{{ countStatus(status[0]) }}</p>
              </div>
            }
          </div>
        </section>
      }
      @if (!canReadOrders() && !canReadInvoices()) {
        <p class="empty">Tài khoản chưa có quyền xem dữ liệu tổng quan.</p>
      }
    }`,
})
export class DashboardPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly invoiceApi = inject(InvoiceApi);
  readonly session = inject(SessionService);
  readonly canReadOrders = computed(() => this.session.can('orders'));
  readonly canReadInvoices = computed(() => this.session.can('invoices'));
  readonly orders = signal<Order[]>([]);
  readonly requests = signal<InvoiceRequest[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly statuses = Object.entries(statusLabels);
  readonly currentMonth = monthKey(new Date().toISOString());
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
    void this.load();
  }
  countStatus(status: string): number {
    return this.orders().filter((o) => o.status === status).length;
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [orders, first] = await Promise.all([
        this.canReadOrders() ? firstValueFrom(this.api.list()) : Promise.resolve([]),
        this.canReadInvoices()
          ? firstValueFrom(this.invoiceApi.requests(0, 100))
          : Promise.resolve(null),
      ]);
      const requests = [...(first?.content ?? [])];
      for (let page = 1; first && page < first.totalPages; page++) {
        requests.push(...(await firstValueFrom(this.invoiceApi.requests(page, 100))).content);
      }
      this.orders.set(orders);
      this.requests.set(requests);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
}
