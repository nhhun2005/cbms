import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { InvoiceRequest, PublicOrder } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmationService } from '../../shared/confirmation.service';
import { PublicOrderSummary, TrackingApi } from './tracking.api';

@Component({
  selector: 'app-tracking-page',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, DecimalPipe, StatusBadgeComponent],
  templateUrl: './tracking.page.html',
  styles: [
    `
      .lookup-form {
        max-width: 640px;
        margin: 40px auto;
        padding: 32px;
      }
      .lookup-form h2 {
        font-size: 24px;
      }
      .lookup-form button {
        width: 100%;
        margin-top: 24px;
      }
      .tracking-heading h1 {
        font-size: 34px;
      }
      .order-card {
        border: 1px solid #d6e0e5;
        background: #fafcfd;
        border-radius: 12px;
        padding: 24px;
        margin: 16px 0;
      }
      .price {
        font-size: 27px;
        font-weight: 700;
        color: #065b53;
      }
      .details {
        max-width: 960px;
      }
      .lookup-icon {
        font-size: 38px;
        color: #08786c;
        margin-bottom: 20px;
      }
      @media (max-width: 650px) {
        .tracking-heading h1 {
          font-size: 28px;
        }
        .lookup-form {
          padding: 24px;
        }
      }
    `,
  ],
})
export class TrackingPage {
  private readonly api = inject(TrackingApi);
  private readonly confirm = inject(ConfirmationService);
  readonly phone = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^0[0-9]{9}$/)],
  });
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly searched = signal(false);
  readonly orders = signal<PublicOrderSummary[]>([]);
  readonly hasNext = signal(false);
  readonly selected = signal<PublicOrder | null>(null);
  readonly invoice = signal<InvoiceRequest | null>(null);
  readonly page = signal(0);
  private lookupPhone = '';
  async search(page = 0): Promise<void> {
    if (this.loading()) return;
    if (this.phone.invalid) {
      this.phone.markAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.selected.set(null);
    this.invoice.set(null);
    try {
      const phone = this.phone.value;
      const result = await firstValueFrom(this.api.lookup(phone, page));
      this.lookupPhone = phone;
      this.orders.set(result.content);
      this.hasNext.set(result.hasNext);
      this.page.set(page);
      this.searched.set(true);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async detail(id: string): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.invoice.set(null);
    try {
      const order = await firstValueFrom(this.api.detail(id, this.lookupPhone));
      this.selected.set(order);
      try {
        this.invoice.set(await firstValueFrom(this.api.requestStatus(id, this.lookupPhone)));
      } catch (e) {
        this.error.set(errorMessage(e));
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async requestInvoice(): Promise<void> {
    const order = this.selected();
    if (
      !order ||
      order.status !== 'COMPLETED' ||
      this.invoice()?.status !== 'NOT_REQUESTED' ||
      this.busy()
    )
      return;
    if (
      !(await this.confirm.ask(
        'Yêu cầu xuất hóa đơn?',
        'Gửi yêu cầu xuất hóa đơn cho đơn hàng này?',
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      const request = await firstValueFrom(this.api.requestInvoice(order.id, this.lookupPhone));
      this.invoice.set(request);
      if (request.status === 'ISSUED') {
        this.success.set('Hóa đơn đã được xuất.');
        this.selected.set(await firstValueFrom(this.api.detail(order.id, this.lookupPhone)));
      } else {
        this.success.set('Đã tiếp nhận yêu cầu xuất hóa đơn.');
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  reset(): void {
    this.lookupPhone = '';
    this.phone.reset();
    this.orders.set([]);
    this.hasNext.set(false);
    this.selected.set(null);
    this.invoice.set(null);
    this.searched.set(false);
    this.error.set('');
    this.success.set('');
    this.page.set(0);
  }
  back(): void {
    this.selected.set(null);
    this.invoice.set(null);
    this.error.set('');
    this.success.set('');
  }
}
