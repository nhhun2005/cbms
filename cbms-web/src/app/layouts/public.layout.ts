import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-public-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <a href="#public-main" class="skip-link">Đến nội dung</a>
    <header class="public-header">
      <div class="header-inner">
        <a class="brand-lockup" routerLink="/tracking">
          <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
          <span>CBMS</span>
        </a>
        <nav aria-label="Khách hàng">
          <a routerLink="/tracking" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Tra cứu đơn hàng</a
          >
          <a routerLink="/preview" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Xem thử rèm</a
          >
        </nav>
        <a class="staff-link" routerLink="/login">Nhân viên</a>
      </div>
    </header>
    <main id="public-main" class="public-main" tabindex="-1"><router-outlet /></main>
    <footer>CBMS · Hệ thống quản lý kinh doanh rèm cửa</footer>
  `,
  styles: `
    :host {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
    }
    .public-header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
    }
    .header-inner {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      width: min(100% - 48px, 1152px);
      margin-inline: auto;
      min-height: 68px;
      gap: 16px;
    }
    .brand-lockup {
      width: fit-content;
      font-size: 1.375rem;
      color: var(--primary-text);
    }
    nav {
      display: flex;
      gap: 28px;
      align-self: stretch;
    }
    nav a,
    .staff-link {
      display: flex;
      align-items: center;
      min-height: 44px;
      font-size: 0.875rem;
      font-weight: 750;
      text-decoration: none;
    }
    nav a {
      padding: 3px 2px 0;
      color: var(--muted);
      border-bottom: 3px solid transparent;
    }
    nav .active {
      color: var(--primary-text);
      border-bottom-color: var(--primary);
    }
    nav a:hover,
    .staff-link:hover {
      color: var(--primary-text);
      text-decoration: underline;
    }
    .staff-link {
      justify-self: end;
    }
    .public-main {
      flex: 1;
      width: min(100% - 48px, 1152px);
      margin-inline: auto;
      padding: 48px 0;
    }
    footer {
      border-top: 1px solid var(--border);
      padding: 20px max(24px, calc((100% - 1152px) / 2));
      color: var(--muted);
      font-size: 0.8125rem;
    }
    @media (max-width: 620px) {
      .header-inner {
        width: calc(100% - 32px);
        grid-template-columns: minmax(0, 1fr) auto;
        min-height: auto;
        row-gap: 0;
        padding-top: 4px;
      }
      nav {
        grid-column: 1 / -1;
        grid-row: 2;
        flex-wrap: wrap;
        gap: 0 22px;
      }
      .public-main {
        width: calc(100% - 32px);
        padding-block: 28px;
      }
      footer {
        padding-inline: 16px;
      }
    }
  `,
})
export class PublicLayout {}
