import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Invoice, InvoiceRequest, Order, Page } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonNegativeNumber } from '../../shared/validators';
import { OrderApi } from '../orders/order.api';
import { InvoiceApi } from './invoice.api';

@Component({
  selector: 'app-invoices-page',
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './invoices.page.html',
})
export class InvoicesPage implements OnInit {
  private readonly api = inject(InvoiceApi);
  private readonly ordersApi = inject(OrderApi);
  private readonly confirm = inject(ConfirmationService);
  readonly invoices = signal<Invoice[]>([]);
  readonly orders = signal<Order[]>([]);
  readonly requests = signal<Page<InvoiceRequest> | null>(null);
  readonly requestPage = signal(0);
  readonly page = signal(0);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly selected = signal<Invoice | null>(null);
  readonly selectedRequest = signal<InvoiceRequest | null>(null);
  readonly editing = signal(false);
  readonly mode = signal<'discount' | 'custom'>('discount');
  readonly query = signal('');
  readonly filtered = computed(() =>
    this.invoices().filter((i) =>
      `${i.id} ${i.orderId} ${i.customerName} ${i.customerPhone}`
        .toLocaleLowerCase('vi')
        .includes(this.query().toLocaleLowerCase('vi')),
    ),
  );
  readonly visible = computed(() =>
    this.filtered().slice(this.page() * 15, (this.page() + 1) * 15),
  );
  readonly discount = new FormControl(0, {
    nonNullable: true,
    validators: [Validators.required, Validators.min(0), Validators.max(100)],
  });
  readonly customPrice = new FormControl<number | null>(null, [
    Validators.required,
    nonNegativeNumber,
  ]);
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [invoices, orders, requests] = await Promise.all([
        firstValueFrom(this.api.list()),
        firstValueFrom(this.ordersApi.list()),
        firstValueFrom(this.api.requests(this.requestPage())),
      ]);
      this.invoices.set(invoices);
      this.orders.set(orders);
      this.requests.set(requests);
      this.page.set(Math.min(this.page(), Math.max(0, Math.ceil(this.filtered().length / 15) - 1)));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.page.set(0);
  }
  orderName(id: string): string {
    const order = this.orders().find((o) => o.id === id);
    return `${id.slice(0, 8)} · ${order?.customer?.name ?? ''}`;
  }
  eligible(request: InvoiceRequest): boolean {
    return (
      request.status === 'PENDING' &&
      !this.invoices().some((i) => i.orderId === request.orderId) &&
      this.orders().some((o) => o.id === request.orderId && o.status === 'COMPLETED')
    );
  }
  canEditInvoice(invoice: Invoice): boolean {
    return this.orders().some(
      (order) => order.id === invoice.orderId && order.status === 'COMPLETED',
    );
  }
  chooseRequest(request: InvoiceRequest): void {
    this.selected.set(null);
    this.selectedRequest.set(request);
    this.editing.set(false);
    this.mode.set('discount');
    this.discount.reset(0);
    this.customPrice.reset();
  }
  detail(invoice: Invoice): void {
    this.selected.set(invoice);
    this.selectedRequest.set(null);
    this.editing.set(false);
    this.discount.reset(invoice.discount);
    this.customPrice.reset(invoice.total);
  }
  async loadQueue(page: number): Promise<void> {
    this.requestPage.set(page);
    await this.load();
  }
  async save(): Promise<void> {
    if (this.busy()) return;
    const control = this.mode() === 'discount' ? this.discount : this.customPrice;
    if (control.invalid) {
      control.markAsTouched();
      return;
    }
    const invoice = this.selected();
    const request = this.selectedRequest();
    if (invoice && !this.canEditInvoice(invoice)) return;
    if (!invoice && (!request || !this.eligible(request))) return;
    if (
      !(await this.confirm.ask(
        invoice ? 'Cập nhật hóa đơn?' : 'Lập hóa đơn?',
        invoice
          ? 'Xác nhận tính lại giá trị hóa đơn với thông tin đã nhập?'
          : 'Xác nhận lập hóa đơn cho yêu cầu của khách hàng?',
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      const discount = this.mode() === 'discount' ? this.discount.value : null;
      const customPrice = this.mode() === 'custom' ? this.customPrice.value : null;
      const result = await firstValueFrom(
        invoice
          ? this.api.update(invoice.id, { discount, customPrice })
          : this.mode() === 'discount'
            ? this.api.create(request!.orderId, discount!)
            : this.api.custom(request!.orderId, customPrice!),
      );
      this.selected.set(result);
      this.selectedRequest.set(null);
      this.editing.set(false);
      this.success.set(invoice ? 'Đã cập nhật hóa đơn.' : 'Đã lập hóa đơn.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
