import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Invoice, InvoiceRequest, Order, Page } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonNegativeNumber } from '../../shared/validators';
import { OrderApi } from '../orders/order.api';
import { SessionService } from '../auth/session.service';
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
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(SessionService);
  private readonly injector = inject(Injector);
  private readonly detailHeading = viewChild<ElementRef<HTMLHeadingElement>>('detailHeading');
  private readonly editorHeading = viewChild<ElementRef<HTMLHeadingElement>>('editorHeading');
  readonly canWrite = computed(() => this.session.has('WRITE_INVOICES'));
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
  readonly issuanceOrderId = signal<string | null>(null);
  readonly orderChoice = new FormControl('', { nonNullable: true });
  readonly eligibleOrders = computed(() => {
    const issued = new Set(this.invoices().map((invoice) => invoice.orderId));
    return this.orders().filter((order) => order.status === 'COMPLETED' && !issued.has(order.id));
  });
  private initialOrderId: string | null = null;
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
    this.initialOrderId = this.route.snapshot.queryParamMap.get('orderId');
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [invoices, orders, requests] = await Promise.all([
        firstValueFrom(this.api.list()),
        this.session.has('READ_ORDERS')
          ? firstValueFrom(this.ordersApi.list({ status: 'COMPLETED' }))
          : Promise.resolve([]),
        firstValueFrom(this.api.requests(this.requestPage())),
      ]);
      this.invoices.set(invoices);
      this.orders.set(orders);
      this.requests.set(requests);
      if (this.initialOrderId) {
        const orderId = this.initialOrderId;
        this.initialOrderId = null;
        const invoice = invoices.find((item) => item.orderId === orderId);
        if (invoice) this.detail(invoice);
        else this.chooseOrder(orderId);
      }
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
      this.canWrite() &&
      request.status === 'PENDING' &&
      !this.invoices().some((i) => i.orderId === request.orderId)
    );
  }
  canEditInvoice(invoice: Invoice): boolean {
    return this.canWrite() && this.invoices().some((item) => item.id === invoice.id);
  }
  chooseRequest(request: InvoiceRequest): void {
    if (this.eligible(request)) this.chooseOrder(request.orderId);
  }
  chooseOrder(orderId: string): void {
    const pending = this.requests()?.content.some(
      (request) => request.orderId === orderId && this.eligible(request),
    );
    if (
      !this.canWrite() ||
      (!pending && !this.eligibleOrders().some((order) => order.id === orderId))
    )
      return;
    this.selected.set(null);
    this.issuanceOrderId.set(orderId);
    this.editing.set(false);
    this.mode.set('discount');
    this.discount.reset(0);
    this.customPrice.reset();
    this.focusHeading(this.editorHeading);
  }
  detail(invoice: Invoice): void {
    this.selected.set(invoice);
    this.issuanceOrderId.set(null);
    this.editing.set(false);
    this.discount.reset(invoice.discount);
    this.customPrice.reset(invoice.total);
    this.focusHeading(this.detailHeading);
  }
  toggleEditing(): void {
    this.editing.update((editing) => !editing);
    this.focusHeading(this.editing() ? this.editorHeading : this.detailHeading);
  }
  private focusHeading(heading: () => ElementRef<HTMLHeadingElement> | undefined): void {
    afterNextRender(() => heading()?.nativeElement.focus(), { injector: this.injector });
  }
  async loadQueue(page: number): Promise<void> {
    this.requestPage.set(page);
    await this.load();
  }
  async save(): Promise<void> {
    if (this.busy() || !this.canWrite()) return;
    const control = this.mode() === 'discount' ? this.discount : this.customPrice;
    if (control.invalid) {
      control.markAsTouched();
      return;
    }
    const invoice = this.selected();
    const orderId = this.issuanceOrderId();
    if (invoice && !this.canEditInvoice(invoice)) return;
    if (!invoice && !orderId) return;
    if (
      !(await this.confirm.ask(
        invoice ? 'Cập nhật hóa đơn?' : 'Lập hóa đơn?',
        invoice
          ? 'Xác nhận điều chỉnh giảm giá hoặc tổng tiền? Ngày phát hành, tiền vật tư và thuế suất được giữ nguyên.'
          : 'Xác nhận lập hóa đơn cho đơn hàng đã hoàn thành?',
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
            ? this.api.create(orderId!, discount!)
            : this.api.custom(orderId!, customPrice!),
      );
      this.selected.set(result);
      this.issuanceOrderId.set(null);
      this.editing.set(false);
      this.success.set(invoice ? 'Đã cập nhật hóa đơn.' : 'Đã lập hóa đơn.');
      this.focusHeading(this.detailHeading);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
