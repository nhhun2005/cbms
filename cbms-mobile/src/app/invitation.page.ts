import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

export function invitationToken(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/set-password')
      return null;
    const tokens = url.searchParams.getAll('token');
    return tokens.length === 1 && /^[a-f0-9]{64}$/i.test(tokens[0]) ? tokens[0] : null;
  } catch {
    return null;
  }
}

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  template: `<main class="card">
    <h1>Đăng ký tài khoản</h1>
    <p>Dán liên kết được chủ cửa hàng gửi để đặt mật khẩu.</p>
    <form novalidate (submit)="$event.preventDefault(); open()">
      <div class="field">
        <label for="invitation">Liên kết mời</label>
        <input
          id="invitation"
          type="url"
          [formControl]="link"
          autocomplete="off"
          [attr.aria-invalid]="link.touched && link.invalid"
          aria-describedby="link-error"
        />
        <small class="field-error" id="link-error" role="alert">
          @if (link.touched && link.invalid) {
            Vui lòng dán đầy đủ liên kết mời hợp lệ.
          }
        </small>
      </div>
      <div class="actions">
        <button type="submit">Tiếp tục</button>
        <a routerLink="/login">Quay lại đăng nhập</a>
      </div>
    </form>
  </main>`,
  styles: ['main { margin: 24px auto; width: min(440px, 92%); }'],
})
export class InvitationPage {
  private readonly router = inject(Router);
  readonly link = new FormControl('', { nonNullable: true });

  open(): void {
    const token = invitationToken(this.link.value);
    if (!token) {
      this.link.setErrors({ invitation: true });
      this.link.markAsTouched();
      return;
    }
    // Only submit the token to the configured backend, never navigate to pasted URLs.
    void this.router.navigate(['/set-password'], { queryParams: { token }, replaceUrl: true });
  }
}
