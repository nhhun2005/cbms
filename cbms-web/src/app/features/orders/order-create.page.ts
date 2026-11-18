import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Customer } from '../../core/models/domain.models';
import { CustomerApi } from '../customers/customer.api';
import { SessionService } from '../auth/session.service';
import { OrderApi } from './order.api';
import { errorMessage } from '../../core/error-message';
import { positiveNumber } from '../../shared/validators';

@Component({
  selector: 'app-order-create',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './order-create.page.html',
})
export class OrderCreatePage implements OnInit {
  private readonly customersApi = inject(CustomerApi);
  private readonly api = inject(OrderApi);
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  readonly customers = signal<Customer[]>([]);
  readonly customerId = signal('');
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly addresses = computed(
    () =>
      this.customers()
        .find((c) => c.id === this.customerId())
        ?.addresses.filter((a) => a.isActive) ?? [],
  );
  readonly curtains = new FormArray([this.curtainForm()]);
  readonly form = new FormGroup({
    customerId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    customerAddressId: new FormControl('', { nonNullable: true, validators: Validators.required }),
    curtains: this.curtains,
  });
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.customers.set(await firstValueFrom(this.customersApi.list()));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  customerChanged(): void {
    this.customerId.set(this.form.controls.customerId.value);
    this.form.controls.customerAddressId.setValue('');
  }
  curtainForm() {
    return new FormGroup({
      width: new FormControl<number | null>(null, [Validators.required, positiveNumber]),
      height: new FormControl<number | null>(null, [Validators.required, positiveNumber]),
    });
  }
  addCurtain(): void {
    this.curtains.push(this.curtainForm());
  }
  async submit(): Promise<void> {
    if (this.busy()) return;
    if (this.form.invalid || !this.session.user() || !this.curtains.length) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const value = this.form.getRawValue();
      if (!this.addresses().some((a) => a.id === value.customerAddressId))
        throw new Error('address');
      const order = await firstValueFrom(
        this.api.create({
          customerId: value.customerId,
          customerAddressId: value.customerAddressId,
          creatorUserId: this.session.user()!.id,
          curtains: value.curtains.map((c) => ({ width: c.width!, height: c.height! })),
        }),
      );
      await this.router.navigate(['/manage/orders', order.id]);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
