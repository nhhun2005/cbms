import { SessionService } from '../auth/session.service';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Customer, CustomerAddress } from '../../core/models/domain.models';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonBlank } from '../../shared/validators';
import { CustomerApi } from './customer.api';

@Component({
  selector: 'app-customers-page',
  imports: [ReactiveFormsModule],
  templateUrl: './customers.page.html',
})
export class CustomersPage implements OnInit {
  readonly canWrite = () => this.session.has('WRITE_CUSTOMERS');
  private readonly session = inject(SessionService);
  private readonly api = inject(CustomerApi);
  private readonly confirm = inject(ConfirmationService);
  readonly customers = signal<Customer[]>([]);
  readonly selected = signal<Customer | null>(null);
  readonly opened = signal(false);
  readonly editing = signal<string | null>(null);
  readonly addressOpen = signal(false);
  readonly editingAddress = signal<CustomerAddress | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly query = signal('');
  readonly page = signal(0);
  readonly filtered = computed(() =>
    this.customers().filter((c) =>
      `${c.id} ${c.name} ${c.phone}`
        .toLocaleLowerCase('vi')
        .includes(this.query().toLocaleLowerCase('vi')),
    ),
  );
  readonly visible = computed(() =>
    this.filtered().slice(this.page() * 15, (this.page() + 1) * 15),
  );
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [nonBlank, Validators.minLength(2), Validators.maxLength(100)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^0[0-9]{9}$/)],
    }),
    gender: new FormControl<Customer['gender']>(null),
    address: new FormControl('', { nonNullable: true, validators: Validators.maxLength(255) }),
  });
  readonly addressForm = new FormGroup(
    {
      type: new FormControl<CustomerAddress['type']>('RESIDENTIAL', { nonNullable: true }),
      address: new FormControl('', {
        nonNullable: true,
        validators: [nonBlank, Validators.maxLength(255)],
      }),
      latitude: new FormControl<number | null>(null, [Validators.min(-90), Validators.max(90)]),
      longitude: new FormControl<number | null>(null, [Validators.min(-180), Validators.max(180)]),
    },
    {
      validators: (group) =>
        (group.get('latitude')?.value === null) === (group.get('longitude')?.value === null)
          ? null
          : { coordinatePair: true },
    },
  );
  ngOnInit(): void {
    void this.load();
  }
  search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.page.set(0);
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const customers = await firstValueFrom(this.api.list());
      this.customers.set(customers);
      const selected = this.selected();
      if (selected) this.selected.set(customers.find((c) => c.id === selected.id) ?? null);
      this.page.set(Math.min(this.page(), Math.max(0, Math.ceil(this.filtered().length / 15) - 1)));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  edit(customer?: Customer): void {
    this.editing.set(customer?.id ?? null);
    this.opened.set(true);
    this.form.reset({
      name: customer?.name ?? '',
      phone: customer?.phone ?? '',
      gender: customer?.gender ?? null,
      address: customer?.address ?? '',
    });
  }
  select(customer: Customer): void {
    this.selected.set(customer);
    this.addressOpen.set(false);
  }
  async mutation(action: () => Promise<unknown>, message: string): Promise<void> {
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
  async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const input = { ...value, name: value.name.trim(), address: value.address.trim() || null };
    if (input.name.length < 2) {
      this.form.controls.name.setErrors({ minlength: true });
      return;
    }
    const id = this.editing();
    await this.mutation(async () => {
      await firstValueFrom(id ? this.api.update(id, input) : this.api.create(input));
      this.opened.set(false);
    }, 'Đã lưu khách hàng.');
  }
  async remove(customer: Customer): Promise<void> {
    if (
      await this.confirm.ask(
        'Xóa khách hàng?',
        `Xóa ${customer.name} và thông tin liên quan nếu backend cho phép?`,
        true,
      )
    )
      await this.mutation(() => firstValueFrom(this.api.delete(customer.id)), 'Đã xóa khách hàng.');
  }
  editAddress(address?: CustomerAddress): void {
    this.editingAddress.set(address ?? null);
    this.addressOpen.set(true);
    this.addressForm.reset({
      type: address?.type ?? 'RESIDENTIAL',
      address: address?.address ?? '',
      latitude: address?.latitude ?? null,
      longitude: address?.longitude ?? null,
    });
  }
  async saveAddress(): Promise<void> {
    const customer = this.selected();
    if (!customer) return;
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }
    const address = this.editingAddress();
    const v = this.addressForm.getRawValue();
    const input = {
      ...v,
      address: v.address.trim(),
    };
    await this.mutation(async () => {
      await firstValueFrom(
        address
          ? this.api.updateAddress(customer.id, address.id, input)
          : this.api.addAddress(customer.id, input),
      );
      this.addressOpen.set(false);
    }, 'Đã lưu địa chỉ.');
  }
  async toggleAddress(a: CustomerAddress): Promise<void> {
    const c = this.selected();
    if (!c) return;
    if (
      await this.confirm.ask(a.isActive ? 'Ngừng dùng địa chỉ?' : 'Kích hoạt địa chỉ?', a.address)
    )
      await this.mutation(
        () => firstValueFrom(this.api.addressStatus(c.id, a.id, !a.isActive)),
        'Đã cập nhật trạng thái địa chỉ.',
      );
  }
  async deleteAddress(a: CustomerAddress): Promise<void> {
    const c = this.selected();
    if (!c) return;
    if (await this.confirm.ask('Xóa địa chỉ?', a.address, true))
      await this.mutation(
        () => firstValueFrom(this.api.deleteAddress(c.id, a.id)),
        'Đã xóa địa chỉ.',
      );
  }
}
