import { STAFF_ONLY } from '../core/staff-only';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from '../features/auth/session.service';
import { staffKinds, WorkspaceArea } from '../features/auth/access-policy';
import { PreviewState } from '../features/curtain-preview/preview-state.service';
import { ConfirmationService } from '../shared/confirmation.service';
import { errorMessage } from '../core/error-message';

@Component({
  selector: 'app-workspace-layout',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <a class="skip-link" href="#workspace-main">Đến nội dung</a>
    <ng-template #brand>
      <a class="brand-lockup" [routerLink]="session.landing()">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        <span>CBMS</span>
      </a>
    </ng-template>
    <ng-template #menu>
      <nav aria-label="Nội bộ">
        @for (group of navigation(); track group.label) {
          <div class="nav-group">
            <span class="nav-label">{{ group.label }}</span>
            @for (item of group.items; track item.path) {
              <a
                [routerLink]="item.path"
                routerLinkActive="selected"
                ariaCurrentWhenActive="page"
                (click)="mobileMenu.open = false"
                >{{ item.label }}</a
              >
            }
          </div>
        }
      </nav>
      <div class="sidebar-account">
        <span class="account-initial" aria-hidden="true">{{
          session.user()?.name?.trim()?.charAt(0)
        }}</span>
        <span class="account-name">{{ session.user()?.name }}</span>
        <button type="button" [disabled]="busy()" (click)="logout()">
          {{ busy() ? 'Đang đăng xuất…' : 'Đăng xuất' }}
        </button>
      </div>
    </ng-template>
    <div class="workspace">
      <aside class="workspace-sidebar">
        <ng-container [ngTemplateOutlet]="brand" />
        <ng-container [ngTemplateOutlet]="menu" />
      </aside>
      <div class="workspace-body">
        <header class="workspace-top">
          <div class="workspace-identity">
            <ng-container [ngTemplateOutlet]="brand" />
          </div>
          <span class="workspace-label">{{
            employee() ? 'Không gian nhân viên' : 'Quản lý cửa hàng'
          }}</span>
          @if (!staffOnly) {
            <a routerLink="/tracking">Trang khách hàng</a>
          }
          <details
            #mobileMenu
            class="mobile-menu"
            (keydown.escape)="closeMenu(mobileMenu, menuToggle)"
          >
            <summary #menuToggle>Menu</summary>
            <div class="mobile-panel"><ng-container [ngTemplateOutlet]="menu" /></div>
          </details>
        </header>
        <main id="workspace-main" tabindex="-1">
          @if (error()) {
            <p class="notice error" role="alert">{{ error() }}</p>
          }
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styleUrl: './workspace.layout.css',
})
export class WorkspaceLayout {
  readonly staffOnly = inject(STAFF_ONLY);
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly preview = inject(PreviewState);
  private readonly confirm = inject(ConfirmationService);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly employee = computed(() => {
    const kinds = staffKinds(this.session.user()?.roles ?? []);
    return !kinds.includes('owner') && !kinds.includes('receptionist');
  });
  readonly navigation = computed(() => {
    const groups: {
      label: string;
      items: { label: string; path: string; area: WorkspaceArea }[];
    }[] = [
      {
        label: 'Cửa hàng',
        items: [
          { label: 'Tổng quan', path: '/manage/dashboard', area: 'dashboard' },
          { label: 'Đơn hàng', path: '/manage/orders', area: 'orders' },
          { label: 'Khách hàng', path: '/manage/customers', area: 'customers' },
          { label: 'Phân công', path: '/manage/assignments', area: 'assignments' },
          { label: 'Công việc của tôi', path: '/employee/work', area: 'work' },
        ],
      },
      {
        label: 'Vật tư',
        items: [
          { label: 'Kho vật tư', path: '/manage/inventory', area: 'inventory' },
          { label: 'Nhập và xuất kho', path: '/manage/stock', area: 'inventory' },
          { label: 'Nhà cung cấp', path: '/manage/suppliers', area: 'suppliers' },
        ],
      },
      {
        label: 'Tài chính',
        items: [
          { label: 'Hóa đơn', path: '/manage/invoices', area: 'invoices' },
          { label: 'Thống kê', path: '/manage/statistics', area: 'statistics' },
        ],
      },
      {
        label: 'Tổ chức',
        items: [
          { label: 'Nhân viên', path: '/manage/employees', area: 'employees' },
          { label: 'Vai trò và quyền', path: '/manage/access-control', area: 'access-control' },
          {
            label: 'Tài khoản',
            path: this.employee() ? '/employee/account' : '/manage/account',
            area: 'account',
          },
        ],
      },
    ];
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => this.session.can(item.area)),
      }))
      .filter((group) => group.items.length);
  });

  closeMenu(menu: HTMLDetailsElement, toggle: HTMLElement): void {
    if (!menu.open) return;
    menu.open = false;
    toggle.focus();
  }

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
