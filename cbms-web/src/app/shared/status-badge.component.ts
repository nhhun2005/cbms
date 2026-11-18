import { Component, input } from '@angular/core';
import { OrderStatus } from '../core/models/domain.models';

export const statusLabels: Record<OrderStatus, string> = {
  ORDERED: 'Đã đặt',
  SEWING: 'Đang may',
  SEWN: 'May xong',
  INSTALLING: 'Đang lắp',
  COMPLETED: 'Hoàn thành',
  CANCELED: 'Đã hủy',
};
@Component({
  selector: 'app-status-badge',
  template: '<span class="badge" [class]="status()">{{ labels[status()] }}</span>',
  styles: [
    `
      .badge {
        display: inline-block;
        padding: 8px 14px;
        border-radius: 8px;
        background: #eaf1f9;
        color: #183648;
        white-space: nowrap;
        font-size: 15px;
        font-weight: 600;
      }
      .SEWING,
      .INSTALLING {
        background: #fff0d8;
        color: #78501a;
      }
      .COMPLETED {
        background: #e4f3e8;
        color: #065b53;
      }
      .CANCELED {
        background: #fceceb;
        color: #a23f35;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly status = input.required<OrderStatus>();
  readonly labels = statusLabels;
}
