import { PagedList, ListPager } from '../../shared/paged-list';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { Curtain, Order, OrderStatus, User } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { StatusBadgeComponent } from '../../shared/status-badge.component';
import { ConfirmationService } from '../../shared/confirmation.service';
import { positiveNumber } from '../../shared/validators';
import { SessionService } from '../auth/session.service';
import { staffKinds } from '../auth/access-policy';
import { InventoryApi } from '../inventory/inventory.api';
import { EmployeeApi } from '../employees/employee.api';
import { OrderApi } from './order.api';
import {
  actionLabels,
  canChangeAddress,
  canEditOrder,
  employeeTransition,
  nextStatus,
} from './order-policy';

@Component({
  selector: 'app-order-detail',
  imports: [
    ListPager,
    DatePipe,
    DecimalPipe,
    RouterLink,
    ReactiveFormsModule,
    StatusBadgeComponent,
  ],
  templateUrl: './order-detail.page.html',
})
export class OrderDetailPage implements OnInit {
  private readonly api = inject(OrderApi);
  private readonly staffApi = inject(EmployeeApi);
  private readonly inventory = inject(InventoryApi);
  readonly materialChoices = new PagedList((page, query) => this.inventory.materials(page, query));
  readonly issueForm = new FormGroup({
    materialId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    quantity: new FormControl<number | null>(null, [Validators.required, positiveNumber]),
  });
  readonly issuedMaterials = new PagedList((page) => this.inventory.issuedMaterials(this.id, page));
  readonly canViewMaterials = computed(
    () =>
      !this.employee &&
      this.session.managesOrders() &&
      this.session.can('inventory') &&
      this.session.has('READ_ORDERS'),
  );
  readonly canIssue = computed(() => {
    const order = this.order();
    return (
      !!order &&
      order.status !== 'COMPLETED' &&
      order.status !== 'CANCELED' &&
      this.canViewMaterials() &&
      this.session.has('WRITE_INVENTORY')
    );
  });
  readonly session = inject(SessionService);
  private readonly confirm = inject(ConfirmationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly employee = this.route.snapshot.data['employee'] === true;
  readonly canManage = computed(() => !this.employee && this.session.has('WRITE_ORDERS'));
  readonly canAssign = computed(() => this.canManage() && this.session.has('READ_EMPLOYEES'));
  readonly canOpenInvoice = computed(() => !this.employee && this.session.can('invoices'));
  readonly order = signal<Order | null>(null);
  readonly choices = new PagedList((page, query) => this.staffApi.assignable(page, query));
  readonly users = this.choices.items;
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly deletable = signal(false);
  readonly editingCurtain = signal<string | null>(null);
  readonly curtainOpen = signal(false);
  readonly labels = actionLabels;
  readonly canEdit = canEditOrder;
  readonly changeAddress = canChangeAddress;
  readonly transition = computed(() => {
    const order = this.order();
    return order && this.session.has('WRITE_ORDERS')
      ? this.employee
        ? employeeTransition(order, this.session.user()?.id ?? '')
        : nextStatus[order.status]
      : undefined;
  });
  readonly curtainForm = new FormGroup({
    width: new FormControl<number | null>(null, [Validators.required, positiveNumber]),
    height: new FormControl<number | null>(null, [Validators.required, positiveNumber]),
  });
  readonly assignment = new FormGroup({
    userId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    role: new FormControl<'SEWER' | 'INSTALLER'>('SEWER', { nonNullable: true }),
  });
  readonly addressControl = new FormControl('', {
    nonNullable: true,
    validators: Validators.required,
  });
  private id = '';
  private requestVersion = 0;
  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.assignment.controls.userId.reset();
      this.id = params.get('id') ?? '';
      void this.load();
    });
  }
  async load(): Promise<void> {
    const version = ++this.requestVersion;
    this.loading.set(true);
    this.error.set('');
    this.order.set(null);
    this.deletable.set(false);
    try {
      const order = await firstValueFrom(this.api.get(this.id));
      if (version !== this.requestVersion) return;
      if (
        this.employee &&
        !order.assignments.some((a) => a.userId === this.session.user()?.id && a.role !== 'CREATOR')
      ) {
        this.error.set('Đơn hàng này không được phân công cho bạn.');
        return;
      }
      this.order.set(order);
      this.issueForm.reset();
      if (this.canViewMaterials() && order.status !== 'CANCELED') {
        this.issuedMaterials.items.set([]);
        void this.issuedMaterials.reload();
      }
      if (this.canIssue()) {
        this.materialChoices.items.set([]);
        void this.materialChoices.reload();
      }
      this.addressControl.setValue(order.customerAddress?.id ?? '');
      const [, deletable] = await Promise.all([
        this.canAssign() ? this.choices.load(0) : Promise.resolve([]),
        this.canManage() && order.status === 'ORDERED'
          ? firstValueFrom(this.api.deletionEligibility(order.id))
          : Promise.resolve(false),
      ]);
      if (version !== this.requestVersion) return;
      if (!this.canAssign()) this.users.set([]);
      this.deletable.set(deletable);
    } catch (e) {
      if (version === this.requestVersion) this.error.set(errorMessage(e));
    } finally {
      if (version === this.requestVersion) this.loading.set(false);
    }
  }
  async mutate(action: () => Promise<unknown>, message: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      await action();
      this.success.set(message);
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async status(status: OrderStatus): Promise<void> {
    if (
      !(await this.confirm.ask(
        status === 'CANCELED' ? 'Hủy đơn hàng?' : 'Cập nhật tiến độ?',
        status === 'CANCELED'
          ? 'Đơn hàng sẽ bị hủy và vật tư đã xuất sẽ được hoàn lại kho.'
          : 'Xác nhận chuyển đơn hàng sang bước tiếp theo?',
        status === 'CANCELED',
      ))
    )
      return;
    await this.mutate(
      () => firstValueFrom(this.api.status(this.id, status)),
      'Đã cập nhật trạng thái.',
    );
  }
  editCurtain(curtain?: Curtain): void {
    this.editingCurtain.set(curtain?.id ?? null);
    this.curtainOpen.set(true);
    this.curtainForm.reset({ width: curtain?.width ?? null, height: curtain?.height ?? null });
  }
  async saveCurtain(): Promise<void> {
    if (this.curtainForm.invalid) {
      this.curtainForm.markAllAsTouched();
      return;
    }
    const raw = this.curtainForm.getRawValue();
    const value = { width: raw.width!, height: raw.height! };
    const id = this.editingCurtain();
    await this.mutate(async () => {
      await firstValueFrom(
        id ? this.api.updateCurtain(id, value) : this.api.addCurtain(this.id, value),
      );
      this.curtainOpen.set(false);
    }, 'Đã lưu hạng mục rèm.');
  }
  async deleteCurtain(id: string): Promise<void> {
    if (await this.confirm.ask('Xóa hạng mục rèm?', 'Hạng mục này sẽ bị xóa khỏi đơn hàng.', true))
      await this.mutate(() => firstValueFrom(this.api.deleteCurtain(id)), 'Đã xóa rèm.');
  }
  async issueMaterial(): Promise<void> {
    const order = this.order();
    if (!order || !this.canIssue() || this.busy() || this.materialChoices.loading()) return;
    this.issueForm.markAllAsTouched();
    const { materialId, quantity } = this.issueForm.getRawValue();
    const material = this.materialChoices.items().find((m) => m.id === materialId);
    if (this.issueForm.invalid || !material || quantity === null) return;
    if (quantity > material.quantity) {
      this.issueForm.controls.quantity.setErrors({ insufficient: true });
      return;
    }
    if (
      !(await this.confirm.ask(
        'Xác nhận xuất kho',
        `Xuất ${quantity} ${material.unit} ${material.name} cho đơn ${order.id.slice(0, 8)}?`,
      ))
    )
      return;
    if (order !== this.order() || !this.canIssue()) return;
    await this.mutate(
      () => firstValueFrom(this.inventory.stockOut(materialId, order.id, quantity)),
      'Đã xuất vật tư cho đơn hàng.',
    );
  }
  eligibleUsers(): User[] {
    const kind = this.assignment.controls.role.value === 'SEWER' ? 'sewer' : 'installer';
    return this.users().filter((user) => staffKinds(user.roles ?? []).includes(kind));
  }
  incompatibleUser(): User | undefined {
    const id = this.assignment.controls.userId.value;
    return id && !this.eligibleUsers().some((user) => user.id === id)
      ? this.users().find((user) => user.id === id)
      : undefined;
  }
  async assign(): Promise<void> {
    if (
      this.assignment.invalid ||
      !this.eligibleUsers().some((user) => user.id === this.assignment.controls.userId.value)
    ) {
      this.assignment.markAllAsTouched();
      return;
    }
    const value = this.assignment.getRawValue();
    await this.mutate(
      () => firstValueFrom(this.api.assign(this.id, value.userId, value.role)),
      'Đã phân công nhân viên.',
    );
  }
  async removeAssignment(id: string): Promise<void> {
    if (
      await this.confirm.ask(
        'Gỡ phân công?',
        'Nhân viên sẽ không còn được phân công công việc này.',
        true,
      )
    )
      await this.mutate(
        () => firstValueFrom(this.api.removeAssignment(this.id, id)),
        'Đã gỡ phân công.',
      );
  }
  async saveAddress(): Promise<void> {
    if (this.addressControl.invalid) return;
    await this.mutate(
      () => firstValueFrom(this.api.address(this.id, this.addressControl.value)),
      'Đã cập nhật địa chỉ.',
    );
  }
  async deleteOrder(): Promise<void> {
    if (
      this.busy() ||
      !this.deletable() ||
      !(await this.confirm.ask(
        'Xóa đơn hàng?',
        'Đơn hàng sẽ bị xóa vĩnh viễn. Thao tác này khác với hủy đơn hàng.',
        true,
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.api.delete(this.id));
      await this.router.navigate(['/manage/orders']);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
