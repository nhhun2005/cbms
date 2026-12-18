import { PagedList, ListPager } from '../../shared/paged-list';
import { Component, OnInit, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SessionService } from '../auth/session.service';
import { staffKinds } from '../auth/access-policy';
import { OrderApi } from '../orders/order.api';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-work-page',
  imports: [ListPager, RouterLink, DatePipe, StatusBadgeComponent],
  template: `<header class="page-header">
      <div>
        <h1>{{ title() }}</h1>
        <p>Các đơn hàng được phân công</p>
      </div>
    </header>
    @if (error()) {
      <div>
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
                <code>{{ o.id.slice(0, 8) }}</code> · {{ o.customerName }}
              </h3>
              <app-status-badge [status]="o.status" />
            </div>
            <hr class="divider" />
            <p>{{ o.curtainCount }} hạng mục rèm</p>
            @if (installer()) {
              <p>Địa chỉ: {{ o.address ?? 'Chưa có địa chỉ' }}</p>
            }
            <div class="actions spaced">
              <p class="muted">Ngày tạo: {{ o.createdAt | date: 'dd/MM/yyyy' : '+0700' }}</p>
              <a class="button secondary" [routerLink]="['/employee/work', o.id]">Xem chi tiết</a>
            </div>
          </article>
        }
        <p class="muted">Tổng cộng {{ list.total() }} đơn hàng</p>
      }
      <app-list-pager [list]="list" label="đơn hàng" />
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
  readonly list = new PagedList((page) => this.api.work(page));
  readonly orders = this.list.items;
  readonly loading = this.list.loading;
  readonly error = this.list.error;
  readonly installer = computed(() =>
    staffKinds(this.session.user()?.roles ?? []).includes('installer'),
  );
  readonly title = computed(() =>
    this.installer() ? 'Công việc thợ lắp đặt' : 'Công việc thợ may',
  );
  ngOnInit(): void {
    void this.load();
  }
  load(): void {
    void this.list.navigate(0);
  }
}
