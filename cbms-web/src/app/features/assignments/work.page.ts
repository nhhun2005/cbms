import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Order } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { SessionService } from '../auth/session.service';
import { staffKinds } from '../auth/access-policy';
import { OrderApi } from '../orders/order.api';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-work-page',
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  template: `<header class="page-header">
      <div>
        <h1>{{ title() }}</h1>
        <p>Các đơn hàng được phân công</p>
      </div>
    </header>
    @if (error()) {
      <div class="notice error" role="alert">
        {{ error() }}
        <button class="secondary" (click)="load()" [disabled]="loading()">Tải lại</button>
      </div>
    }
    <section class="card">
      <h2>Đơn hàng của tôi</h2>
      @if (loading()) {
        <p role="status">Đang tải công việc…</p>
      } @else if (!error() && !orders().length) {
        <p class="empty">Bạn chưa có công việc được phân công.</p>
      } @else if (!error()) {
        @for (o of orders(); track o.id) {
          <article class="job">
            <div class="actions spaced">
              <h3>
                <code>{{ o.id.slice(0, 8) }}</code> · {{ o.customer?.name }}
              </h3>
              <app-status-badge [status]="o.status" />
            </div>
            <hr class="divider" />
            <p>{{ o.curtains.length }} hạng mục rèm</p>
            @if (installer()) {
              <p>Địa chỉ: {{ o.customerAddress?.address ?? 'Chưa có địa chỉ' }}</p>
            }
            <div class="actions spaced">
              <p class="muted">Ngày tạo: {{ o.createdAt | date: 'dd/MM/yyyy' : '+0700' }}</p>
              <a class="button secondary" [routerLink]="['/employee/work', o.id]">Xem chi tiết</a>
            </div>
          </article>
        }
        <p class="muted">Tổng cộng {{ orders().length }} đơn hàng</p>
      }
    </section>`,
  styles: [
    `
      .job {
        background: var(--surface-muted);
        border-radius: 14px;
        padding: 24px;
        margin-bottom: 24px;
      }
      .job h3 {
        margin: 0;
        font-size: 21px;
      }
      .job p {
        margin-bottom: 10px;
      }
    `,
  ],
})
export class WorkPage implements OnInit {
  private readonly api = inject(OrderApi);
  readonly session = inject(SessionService);
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly installer = computed(() =>
    staffKinds(this.session.user()?.roles ?? []).includes('installer'),
  );
  readonly title = computed(() =>
    this.installer() ? 'Công việc thợ lắp đặt' : 'Công việc thợ may',
  );
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const id = this.session.user()?.id;
      if (!id) throw new Error('no session');
      const orders = await firstValueFrom(this.api.list({ userId: id }));
      this.orders.set(
        orders.filter((o) => o.assignments.some((a) => a.userId === id && a.role !== 'CREATOR')),
      );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
}
