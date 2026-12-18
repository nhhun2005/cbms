import { PagedList, ListPager } from '../../shared/paged-list';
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
  imports: [ListPager, ReactiveFormsModule, RouterLink],
  templateUrl: './order-create.page.html',
})
export class OrderCreatePage implements OnInit {
  private readonly customersApi = inject(CustomerApi);
  private readonly api = inject(OrderApi);
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  readonly choices = new PagedList((page, query) => this.customersApi.options(page, query));
  readonly customers = this.choices.items;
  readonly customer = signal<Customer | null>(null);
  readonly loadingAddresses = signal(false);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly addresses = computed(() => this.customer()?.addresses.filter((a) => a.isActive) ?? []);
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
      await this.choices.load(0);
      if (this.form.controls.customerId.value) await this.customerChanged();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async customerChanged(): Promise<void> {
    const id = this.form.controls.customerId.value;
    this.customer.set(null);
    this.form.controls.customerAddressId.reset();
    this.error.set('');
    this.loadingAddresses.set(!!id);
    if (!id) return;
    try {
      const customer = await firstValueFrom(this.customersApi.get(id));
      if (id === this.form.controls.customerId.value) this.customer.set(customer);
    } catch (e) {
      if (id === this.form.controls.customerId.value) this.error.set(errorMessage(e));
    } finally {
      if (id === this.form.controls.customerId.value) this.loadingAddresses.set(false);
    }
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
