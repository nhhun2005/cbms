import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { EmployeeApi } from '../employees/employee.api';
import { errorMessage } from '../../core/error-message';
import { nonBlank } from '../../shared/validators';
import { SessionService } from './session.service';
import { staffKinds } from './access-policy';

@Component({
  selector: 'app-account-page',
  imports: [ReactiveFormsModule],
  template: `<header class="page-header"><h1>Tài khoản của tôi</h1></header>
    @if (error()) {
      <p class="notice error" role="alert">{{ error() }}</p>
    }
    @if (success()) {
      <p class="notice success" role="status">{{ success() }}</p>
    }
    @if (session.user(); as user) {
      <section class="card">
        <h2>{{ user.name }}</h2>
        <p>Số điện thoại: {{ user.phone }}</p>
        <p>Vai trò: {{ user.roles.join(', ') || 'Chưa được gán' }}</p>
        @if (!knownRole()) {
          <p class="notice">
            Tài khoản chưa có vai trò sử dụng ứng dụng. Vui lòng liên hệ chủ cửa hàng.
          </p>
        }
      </section>
      <form class="card" [formGroup]="form" (ngSubmit)="save()">
        <h2>Cập nhật họ tên</h2>
        <div class="form-grid">
          <div class="field">
            <label for="my-name">Họ và tên</label
            ><input id="my-name" formControlName="name" maxlength="50" />
            @if (form.controls.name.touched && form.controls.name.invalid) {
              <small class="field-error">Họ tên có từ 2 đến 50 ký tự.</small>
            }
          </div>
          <div class="field">
            <label for="my-password">Mật khẩu hiện tại</label
            ><input
              id="my-password"
              type="password"
              autocomplete="current-password"
              formControlName="password"
            />
            @if (form.controls.password.touched && form.controls.password.invalid) {
              <small class="field-error">Mật khẩu có từ 6 đến 50 ký tự.</small>
            }
          </div>
        </div>
        <button type="submit" style="margin-top:24px" [disabled]="busy()">
          {{ busy() ? 'Đang lưu…' : 'Lưu họ tên' }}
        </button>
      </form>
    }`,
})
export class AccountPage {
  readonly session = inject(SessionService);
  private readonly api = inject(EmployeeApi);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly form = new FormGroup({
    name: new FormControl(this.session.user()?.name ?? '', {
      nonNullable: true,
      validators: [nonBlank, Validators.minLength(2), Validators.maxLength(50)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6), Validators.maxLength(50)],
    }),
  });
  knownRole(): boolean {
    return staffKinds(this.session.user()?.roles ?? []).length > 0;
  }
  async save(): Promise<void> {
    const user = this.session.user();
    if (!user || this.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const v = this.form.getRawValue();
      await firstValueFrom(this.api.updateName(user.id, v.name.trim(), v.password));
      this.session.user.set({ ...user, name: v.name.trim() });
      this.form.controls.password.reset();
      this.success.set('Đã cập nhật họ tên.');
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
