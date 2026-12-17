import { SessionService } from '../auth/session.service';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Supplier } from '../../core/models/domain.models';
import { InventoryApi } from '../inventory/inventory.api';
import { errorMessage } from '../../core/error-message';
import { ConfirmationService } from '../../shared/confirmation.service';
import { nonBlank } from '../../shared/validators';

// Keep the same dot-separated local part and DNS labels as Supplier.CONTACT_PATTERN.
const supplierContact = /^(?:0[0-9]{9}|(?=[^@]{1,64}@)[a-zA-Z0-9_%+-]+(?:\.[a-zA-Z0-9_%+-]+)*@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63})$/;

@Component({
  selector: 'app-suppliers-page',
  imports: [ReactiveFormsModule],
  template: `<header class="page-header">
      <div>
        <h1>Nhà cung cấp</h1>
        <p>Thông tin và liên hệ nhà cung cấp vật tư</p>
      </div>
      <button (click)="edit()" [disabled]="!canWrite() || busy()">Thêm nhà cung cấp</button>
    </header>
    @if (error()) {
      <p class="notice error" role="alert">
        {{ error() }}
        <button class="secondary" (click)="load()" [disabled]="loading()">Tải lại</button>
      </p>
    }
    @if (success()) {
      <p class="notice success" role="status">{{ success() }}</p>
    }
    @if (opened()) {
      <form class="card" [formGroup]="form" (ngSubmit)="save()">
        <h2>{{ editing() ? 'Sửa nhà cung cấp' : 'Thêm nhà cung cấp' }}</h2>
        <div class="form-grid">
          <div class="field">
            <label for="supplier-name">Tên nhà cung cấp *</label
            ><input id="supplier-name" formControlName="name" maxlength="100" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <small class="field-error">Nhập tên, tối đa 100 ký tự.</small>
            }
          </div>
          <div class="field">
            <label for="supplier-contact">Số điện thoại hoặc email *</label
            ><input id="supplier-contact" formControlName="contact" maxlength="100" />
            @if (form.controls.contact.touched && form.controls.contact.invalid) {
              <small class="field-error">Nhập email hợp lệ hoặc 10 chữ số bắt đầu bằng 0.</small>
            }
          </div>
        </div>
        <div class="actions" style="margin-top:20px">
          <button type="submit" [disabled]="busy()">Lưu nhà cung cấp</button
          ><button type="button" class="secondary" (click)="opened.set(false)" [disabled]="busy()">
            Đóng
          </button>
        </div>
      </form>
    }
    <section class="card">
      <div class="field">
        <label for="supplier-search">Tìm kiếm nhà cung cấp</label
        ><input id="supplier-search" type="search" (input)="search($event)" />
      </div>
      @if (loading()) {
        <p role="status">Đang tải nhà cung cấp…</p>
      } @else if (!error()) {
        <div class="table-wrap" tabindex="0" style="margin-top:24px">
          <table>
            <thead>
              <tr>
                <th>Tên nhà cung cấp</th>
                <th>Liên hệ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              @for (s of filtered(); track s.id) {
                <tr>
                  <td>{{ s.name }}</td>
                  <td>{{ s.contact }}</td>
                  <td>
                    <div class="actions">
                      <button class="secondary" (click)="selectedSupplier.set(s)">Chi tiết</button>
                      <button
                        class="secondary"
                        (click)="edit(s)"
                        [disabled]="!canWrite() || busy()"
                      >
                        Sửa</button
                      ><button
                        class="ghost"
                        (click)="remove(s)"
                        [disabled]="!canWrite() || busy() || usedSupplierIds().has(s.id)"
                        [title]="
                          usedSupplierIds().has(s.id)
                            ? 'Nhà cung cấp đã có giao dịch'
                            : 'Xóa nhà cung cấp'
                        "
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (!filtered().length) {
          <p class="empty">Không có nhà cung cấp phù hợp.</p>
        }
      }
    </section>
    @if (selectedSupplier(); as supplier) {
      <section class="card">
        <div class="page-header">
          <h2>{{ supplier.name }}</h2>
          <button class="secondary" (click)="selectedSupplier.set(null)">Đóng</button>
        </div>
        <p>
          Mã nhà cung cấp <code>{{ supplier.id }}</code>
        </p>
        <p>Liên hệ {{ supplier.contact }}</p>
      </section>
    }`,
})
export class SuppliersPage implements OnInit {
  readonly canWrite = () => this.session.has('WRITE_SUPPLIERS');
  private readonly session = inject(SessionService);
  private readonly api = inject(InventoryApi);
  private readonly confirm = inject(ConfirmationService);
  readonly suppliers = signal<Supplier[]>([]);
  readonly usedSupplierIds = signal(new Set<string>());
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly opened = signal(false);
  readonly editing = signal<string | null>(null);
  readonly selectedSupplier = signal<Supplier | null>(null);
  readonly query = signal('');
  readonly filtered = computed(() =>
    this.suppliers().filter((s) =>
      `${s.name} ${s.contact}`
        .toLocaleLowerCase('vi')
        .includes(this.query().toLocaleLowerCase('vi')),
    ),
  );
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [nonBlank, Validators.maxLength(100)],
    }),
    contact: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(supplierContact),
      ],
    }),
  });
  ngOnInit(): void {
    void this.load();
  }
  search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [suppliers, movements] = await Promise.all([
        firstValueFrom(this.api.suppliers()),
        this.session.can('inventory') ? firstValueFrom(this.api.history()) : Promise.resolve([]),
      ]);
      this.suppliers.set(suppliers);
      this.usedSupplierIds.set(
        new Set(movements.flatMap((m) => (m.supplierId ? [m.supplierId] : []))),
      );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  edit(s?: Supplier): void {
    this.editing.set(s?.id ?? null);
    this.opened.set(true);
    this.form.reset({ name: s?.name ?? '', contact: s?.contact ?? '' });
  }
  async save(): Promise<void> {
    if (this.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const v = this.form.getRawValue();
      await firstValueFrom(
        this.api.saveSupplier(
          { name: v.name.trim(), contact: v.contact.trim() },
          this.editing() ?? undefined,
        ),
      );
      this.opened.set(false);
      this.success.set('Đã lưu nhà cung cấp.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
  async remove(s: Supplier): Promise<void> {
    if (this.busy() || this.usedSupplierIds().has(s.id)) return;
    if (
      !(await this.confirm.ask(
        'Xóa nhà cung cấp?',
        `Xóa ${s.name}? Nhà cung cấp có giao dịch sẽ không thể xóa.`,
        true,
      ))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      await firstValueFrom(this.api.deleteSupplier(s.id));
      this.success.set('Đã xóa nhà cung cấp.');
      await this.load();
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
