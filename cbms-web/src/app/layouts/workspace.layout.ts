import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from '../features/auth/session.service';
import { staffKinds, WorkspaceArea } from '../features/auth/access-policy';
import { PreviewState } from '../features/curtain-preview/preview-state.service';
import { ConfirmationService } from '../shared/confirmation.service';
import { errorMessage } from '../core/error-message';

@Component({
  selector: 'app-workspace-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `<a class="skip-link" href="#workspace-main">Đến nội dung</a>
    <div class="workspace">
      <aside [class.open]="mobileOpen()">
        <a class="brand" [routerLink]="session.landing()">CBMS</a>
        <p class="subtitle">{{ employee() ? 'CÔNG VIỆC NHÂN VIÊN' : 'QUẢN LÝ RÈM CỬA' }}</p>
        <nav aria-label="Nội bộ">
          @for (item of navigation(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="selected"
              (click)="mobileOpen.set(false)"
              >{{ item.label }}</a
            >
          }
        </nav>
        <div class="sidebar-bottom">
          <span>{{ session.user()?.name }}</span>
          <a routerLink="/tracking">Trang khách hàng</a>
          <button class="logout" (click)="logout()" [disabled]="busy()">
            {{ busy() ? 'Đang đăng xuất…' : 'Đăng xuất' }}
          </button>
        </div>
      </aside>
      <div class="workspace-body">
        <header class="workspace-top">
          <button
            class="mobile-toggle secondary"
            (click)="mobileOpen.set(!mobileOpen())"
            [attr.aria-expanded]="mobileOpen()"
          >
            Menu</button
          ><span>{{ session.user()?.name }}</span
          ><a routerLink="/tracking">Trang khách hàng</a>
        </header>
        <main id="workspace-main">
          @if (error()) {
            <p class="notice error" role="alert">{{ error() }}</p>
          }
          <router-outlet />
        </main>
      </div>
    </div>`,
  styleUrl: './workspace.layout.css',
})
export class WorkspaceLayout {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly preview = inject(PreviewState);
  private readonly confirm = inject(ConfirmationService);
  readonly mobileOpen = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly employee = computed(() => {
    const kinds = staffKinds(this.session.user()?.roles ?? []);
    return !kinds.includes('owner') && !kinds.includes('receptionist');
  });
  readonly navigation = computed(() => {
    const items: { label: string; path: string; area: WorkspaceArea }[] = [
      { label: 'Tổng quan', path: '/manage/dashboard', area: 'dashboard' },
      { label: 'Đơn hàng', path: '/manage/orders', area: 'orders' },
      { label: 'Khách hàng', path: '/manage/customers', area: 'customers' },
      { label: 'Phân công', path: '/manage/assignments', area: 'assignments' },
      { label: 'Kho vật tư', path: '/manage/inventory', area: 'inventory' },
      { label: 'Nhập và xuất kho', path: '/manage/stock', area: 'inventory' },
      { label: 'Nhà cung cấp', path: '/manage/suppliers', area: 'suppliers' },
      { label: 'Hóa đơn', path: '/manage/invoices', area: 'invoices' },
      { label: 'Thống kê', path: '/manage/statistics', area: 'statistics' },
      { label: 'Nhân viên', path: '/manage/employees', area: 'employees' },
      { label: 'Vai trò và quyền', path: '/manage/access-control', area: 'access-control' },
      { label: 'Công việc của tôi', path: '/employee/work', area: 'work' },
      {
        label: 'Tài khoản',
        path: this.employee() ? '/employee/account' : '/manage/account',
        area: 'account',
      },
    ];
    return items.filter((item) => this.session.can(item.area));
  });
  async logout(): Promise<void> {
    if (
      this.busy() ||
      !(await this.confirm.ask('Đăng xuất?', 'Bạn muốn kết thúc phiên làm việc hiện tại?'))
    )
      return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.session.logout();
      this.preview.reset();
      await this.router.navigate(['/login']);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
