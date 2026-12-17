import { STAFF_ONLY } from '../../core/staff-only';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { SessionService } from './session.service';
import { safeReturnUrl } from './auth.guards';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.page.html',
  styleUrl: './login.page.css',
})
export class LoginPage {
  readonly staffOnly = inject(STAFF_ONLY);
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly busy = signal(false);
  readonly visible = signal(false);
  readonly error = signal(
    this.route.snapshot.queryParamMap.get('reason') === 'connection'
      ? 'Không thể kiểm tra phiên đăng nhập. Vui lòng kiểm tra kết nối và thử lại.'
      : '',
  );
  readonly form = new FormGroup({
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^0[0-9]{9}$/)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6), Validators.maxLength(50)],
    }),
  });
  async submit(): Promise<void> {
    if (this.busy()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const value = this.form.getRawValue();
      await this.session.login(value.phone, value.password);
      this.form.controls.password.reset();
      await this.router.navigateByUrl(
        safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl')) ?? this.session.landing(),
      );
    } catch (error) {
      this.error.set(
        error instanceof HttpErrorResponse && error.status === 401
          ? 'Số điện thoại hoặc mật khẩu không hợp lệ.'
          : 'Không thể đăng nhập. Vui lòng kiểm tra kết nối và thử lại.',
      );
    } finally {
      this.busy.set(false);
    }
  }
}
