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
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Material, Movement, Order, Supplier } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { positiveNumber } from '../../shared/validators';
import { OrderApi } from '../orders/order.api';
import { InventoryApi } from './inventory.api';
import { SessionService } from '../auth/session.service';

@Component({
  selector: 'app-stock-page',
  imports: [ReactiveFormsModule, DatePipe, DecimalPipe],
  templateUrl: './stock.page.html',
})
export class StockPage implements OnInit {
  private readonly api = inject(InventoryApi);
  private readonly orderApi = inject(OrderApi);
  private readonly confirm = inject(ConfirmationService);
  private readonly session = inject(SessionService);
  private readonly injector = inject(Injector);
  private readonly movementFeedback = viewChild<ElementRef<HTMLElement>>('movementFeedback');
  private detailTrigger: HTMLElement | null = null;
  readonly materials = signal<Material[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  private readonly historicalSuppliers = signal<Pick<Supplier, 'id' | 'name'>[]>([]);
  readonly historySuppliers = computed(() =>
    this.canSeeSuppliers() ? this.suppliers() : this.historicalSuppliers(),
  );
  readonly orders = signal<Order[]>([]);
  readonly movements = signal<Movement[]>([]);
  readonly selectedMovement = signal<Movement | null>(null);
  readonly movementDetailLoading = signal(false);
  readonly movementDetailError = signal('');
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly canManage = computed(
    () => this.session.managesOrders() && this.session.has('WRITE_INVENTORY'),
  );
  readonly canSeeSuppliers = computed(() => this.session.can('suppliers'));
  readonly canReceive = computed(() => this.canManage() && this.canSeeSuppliers());
  readonly canIssue = computed(
    () =>
      (this.canManage() || this.session.isSewer()) &&
      this.session.has('WRITE_INVENTORY') &&
      this.session.has('READ_ORDERS'),
  );
  readonly mode = signal<'IN' | 'OUT'>('IN');
  readonly page = signal(0);
  readonly activeOrders = computed(() =>
    this.orders().filter(
      (o) =>
        o.status !== 'COMPLETED' &&
        o.status !== 'CANCELED' &&
        (this.canManage() ||
          o.assignments.some((a) => a.role === 'SEWER' && a.userId === this.session.user()?.id)),
    ),
  );
  readonly visible = computed(() =>
    this.movements().slice(this.page() * 20, (this.page() + 1) * 20),
  );
  readonly form = new FormGroup({
    materialId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    supplierId: new FormControl('', { nonNullable: true }),
    orderId: new FormControl('', { nonNullable: true }),
    quantity: new FormControl<number | null>(null, [Validators.required, positiveNumber]),
  });
  readonly filters = new FormGroup(
    {
      type: new FormControl('', { nonNullable: true }),
      materialId: new FormControl('', { nonNullable: true }),
      supplierId: new FormControl('', { nonNullable: true }),
      from: new FormControl('', { nonNullable: true }),
      to: new FormControl('', { nonNullable: true }),
    },
    {
      validators: (group) => {
        const { from, to } = group.value;
        return from && to && from > to ? { dateRange: true } : null;
      },
    },
  );
  ngOnInit(): void {
    if (!this.canReceive()) this.mode.set('OUT');
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [materials, suppliers, orders] = await Promise.all([
        firstValueFrom(this.api.materials()),
        this.canSeeSuppliers() ? firstValueFrom(this.api.suppliers()) : Promise.resolve([]),
        this.session.has('READ_ORDERS')
          ? firstValueFrom(this.orderApi.list())
          : Promise.resolve([]),
      ]);
      this.materials.set(materials);
      this.suppliers.set(suppliers);
      this.orders.set(orders);
      await this.history();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async history(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    const f = this.filters.getRawValue();
    if (this.filters.invalid) {
      this.loading.set(false);
      return;
    }
    try {
      const movements = await firstValueFrom(
        this.api.history({
          type: f.type,
          materialId: f.materialId,
          supplierId: f.supplierId,
          from: f.from ? new Date(`${f.from}T00:00:00+07:00`).toISOString() : undefined,
          to: f.to ? `${f.to}T23:59:59.999999+07:00` : undefined,
        }),
      );
      this.movements.set(movements);
      // Keep all choices when narrowing the history. No supplier directory access is needed.
      if (!this.canSeeSuppliers() && !Object.values(f).some(Boolean)) {
        const names = new Map<string, string>();
        for (const movement of movements) {
          if (movement.supplierId && movement.supplierName) {
            names.set(movement.supplierId, movement.supplierName);
          }
        }
        this.historicalSuppliers.set(
          Array.from(names, ([id, name]) => ({ id, name })).sort((a, b) =>
            a.name.localeCompare(b.name, 'vi'),
          ),
        );
      }
      this.page.set(0);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async submit(): Promise<void> {
    if (this.busy() || (this.mode() === 'IN' ? !this.canReceive() : !this.canIssue())) return;
    const v = this.form.getRawValue();
    if (this.form.invalid || !(this.mode() === 'IN' ? v.supplierId : v.orderId)) {
      this.form.markAllAsTouched();
      this.error.set(
        this.mode() === 'IN'
          ? 'Vui lòng chọn vật tư, nhà cung cấp và số lượng hợp lệ.'
          : 'Vui lòng chọn vật tư, đơn hàng và số lượng hợp lệ.',
      );
      return;
    }
    const material = this.materials().find((m) => m.id === v.materialId);
    if (this.mode() === 'OUT' && material && v.quantity! > material.quantity) {
      this.error.set('Số lượng xuất vượt quá tồn kho hiện tại.');
      return;
    }
    if (
      !(await this.confirm.ask(
        this.mode() === 'IN' ? 'Xác nhận nhập kho?' : 'Xác nhận xuất kho?',
        `${this.mode() === 'IN' ? 'Nhập' : 'Xuất'} ${v.quantity} ${material?.unit ?? ''} ${material?.name ?? ''}?`,
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      await firstValueFrom(
        this.mode() === 'IN'
          ? this.api.stockIn(v.materialId, v.supplierId, v.quantity!)
          : this.api.stockOut(v.materialId, v.orderId, v.quantity!),
      );
      this.form.controls.quantity.reset();
      this.success.set('Đã ghi nhận biến động kho.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async showMovement(id: string, event?: Event): Promise<void> {
    if (this.movementDetailLoading()) return;
    this.detailTrigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    this.selectedMovement.set(null);
    this.movementDetailLoading.set(true);
    this.movementDetailError.set('');
    try {
      this.selectedMovement.set(await firstValueFrom(this.api.movement(id)));
    } catch (error) {
      this.movementDetailError.set(errorMessage(error));
    } finally {
      this.movementDetailLoading.set(false);
      afterNextRender(() => this.movementFeedback()?.nativeElement.focus(), {
        injector: this.injector,
      });
    }
  }

  closeMovement(): void {
    this.selectedMovement.set(null);
    this.detailTrigger?.focus();
    this.detailTrigger = null;
  }
  canDelete(m: Movement): boolean {
    if (!this.canManage() || m.type === 'ADJUSTMENT' || m.voidedAt) return false;
    if (
      m.type === 'IN' &&
      !this.materials().some(
        (material) => material.id === m.materialId && material.quantity >= m.quantity,
      )
    )
      return false;
    return (
      !m.orderId ||
      this.orders().some(
        (o) => o.id === m.orderId && o.status !== 'COMPLETED' && o.status !== 'CANCELED',
      )
    );
  }
  async remove(m: Movement): Promise<void> {
    if (
      this.busy() ||
      !this.canDelete(m) ||
      !(await this.confirm.ask(
        'Đảo giao dịch kho?',
        'Thao tác này đảo lại ảnh hưởng số lượng của giao dịch. Kiểm tra đúng giao dịch cần sửa sai.',
        true,
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.api.deleteMovement(m.id));
      this.success.set('Đã đảo giao dịch kho.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
