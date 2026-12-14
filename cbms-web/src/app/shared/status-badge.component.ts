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
        padding: 4px 8px;
        border-radius: 6px;
        background: var(--surface-muted);
        color: var(--text);
        white-space: nowrap;
        font-size: 0.75rem;
        font-weight: 750;
      }
      .SEWING,
      .INSTALLING {
        background: #fff0d8;
        color: #78501a;
      }
      .COMPLETED {
        background: var(--accent-wash);
        color: var(--primary-text);
      }
      .CANCELED {
        background: var(--danger-wash);
        color: var(--danger);
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly status = input.required<OrderStatus>();
  readonly labels = statusLabels;
}
