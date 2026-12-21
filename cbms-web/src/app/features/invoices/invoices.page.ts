import { PagedList, ListPager } from '../../shared/paged-list';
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
import { Invoice, InvoiceRequest, Page } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonNegativeNumber } from '../../shared/validators';
import { OrderApi } from '../orders/order.api';
import { SessionService } from '../auth/session.service';
import { InvoiceApi } from './invoice.api';

@Component({
  selector: 'app-invoices-page',
  imports: [ListPager, ReactiveFormsModule, CurrencyPipe, DatePipe, DecimalPipe],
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
  readonly canSelectOrder = computed(() => this.canWrite() && this.session.has('READ_ORDERS'));
  readonly canWrite = computed(() => this.session.has('WRITE_INVOICES'));
  readonly list = new PagedList((page, query) => this.api.list(page, query));
  readonly invoices = this.list.items;
  readonly choices = new PagedList((page, query) => this.ordersApi.billable(page, query));
  readonly orders = this.choices.items;
  readonly requests = signal<Page<InvoiceRequest> | null>(null);
  readonly requestPage = signal(0);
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
      const [, , requests] = await Promise.all([
        this.list.load(),
        this.canSelectOrder() ? this.choices.load(0) : Promise.resolve(),
        firstValueFrom(this.api.requests(this.requestPage())),
      ]);
      const invoices = this.invoices();
      this.requests.set(requests);
      if (this.initialOrderId) {
        const orderId = this.initialOrderId;
        this.initialOrderId = null;
        let invoice = invoices.find((item) => item.orderId === orderId);
        if (!invoice) {
          const matches = await firstValueFrom(this.api.list(0, orderId));
          invoice = matches.content.find((item) => item.orderId === orderId);
        }
        if (!invoice && this.canSelectOrder() && !this.orders().some((o) => o.id === orderId)) {
          const match = await firstValueFrom(this.ordersApi.billable(0, orderId));
          this.orders.update((rows) => [...rows, ...match.content.filter((o) => o.id === orderId)]);
        }
        if (invoice) this.detail(invoice);
        else this.chooseOrder(orderId);
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  search(event: Event): void {
    this.list.search(event);
  }
  orderName(id: string): string {
    const order = this.orders().find((o) => o.id === id);
    const customer =
      order?.customerName ?? this.requests()?.content.find((r) => r.orderId === id)?.customerName;
    return customer ? `${id.slice(0, 8)} · ${customer}` : id.slice(0, 8);
  }
  eligible(request: InvoiceRequest): boolean {
    return (
      this.canWrite() &&
      request.status === 'PENDING' &&
      !this.invoices().some((i) => i.orderId === request.orderId)
    );
  }
  canEditInvoice(invoice: Invoice): boolean {
    return (
      this.canWrite() &&
      (this.selected()?.id === invoice.id || this.invoices().some((item) => item.id === invoice.id))
    );
  }
  chooseRequest(request: InvoiceRequest): void {
    if (this.eligible(request)) this.chooseOrder(request.orderId);
  }
  clearOrder(): void {
    this.orderChoice.reset();
    this.issuanceOrderId.set(null);
  }
  chooseOrder(orderId: string): void {
    if (!orderId) return this.clearOrder();
    if (this.issuanceOrderId() === orderId) {
      this.focusHeading(this.editorHeading);
      return;
    }
    const pending = this.requests()?.content.some(
      (request) => request.orderId === orderId && this.eligible(request),
    );
    if (
      !this.canWrite() ||
      (!pending && !this.eligibleOrders().some((order) => order.id === orderId))
    )
      return;
    this.selected.set(null);
    this.orderChoice.setValue(this.eligibleOrders().some((o) => o.id === orderId) ? orderId : '');
    this.issuanceOrderId.set(orderId);
    this.editing.set(false);
    this.mode.set('discount');
    this.discount.reset(0);
    this.customPrice.reset();
    this.focusHeading(this.editorHeading);
  }
  detail(invoice: Invoice): void {
    this.selected.set(invoice);
    this.clearOrder();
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
    this.loading.set(true);
    this.error.set('');
    try {
      this.requests.set(await firstValueFrom(this.api.requests(page)));
      this.requestPage.set(page);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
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
    this.orderChoice.disable();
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
      this.clearOrder();
      this.editing.set(false);
      this.success.set(invoice ? 'Đã cập nhật hóa đơn.' : 'Đã lập hóa đơn.');
      this.focusHeading(this.detailHeading);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.orderChoice.enable();
      this.busy.set(false);
    }
  }
}
