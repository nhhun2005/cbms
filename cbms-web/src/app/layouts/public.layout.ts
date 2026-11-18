import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
@Component({
  selector: 'app-public-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `<a href="#public-main" class="skip-link">Đến nội dung</a>
    <header class="public-header">
      <a class="brand" routerLink="/tracking">CBMS</a
      ><span class="tagline">RÈM MAY ĐO CHO MỌI KHÔNG GIAN</span>
      <nav aria-label="Khách hàng">
        <a routerLink="/tracking" routerLinkActive="active">Tra cứu đơn hàng</a
        ><a routerLink="/preview" routerLinkActive="active">Xem thử rèm</a
        ><a routerLink="/login">Nhân viên</a>
      </nav>
    </header>
    <main id="public-main" class="public-main"><router-outlet /></main>
    <footer>CBMS · Hệ thống quản lý kinh doanh rèm cửa</footer>`,
  styles: [
    `
      .public-header {
        display: flex;
        align-items: center;
        gap: 24px;
        min-height: 90px;
        padding: 20px max(24px, calc((100vw - 1232px) / 2));
        background: #fff;
      }
      .brand {
        font-size: 30px;
        color: #065b53;
        font-weight: 750;
        text-decoration: none;
      }
      .tagline {
        color: #536674;
        font-size: 16px;
        white-space: nowrap;
      }
      nav {
        display: flex;
        gap: 30px;
        margin-left: auto;
        align-items: center;
      }
      nav a {
        font-weight: 600;
        color: #203240;
        text-decoration: none;
        padding: 12px 0;
        white-space: nowrap;
      }
      nav .active {
        color: #065b53;
        text-decoration: underline;
      }
      .public-main {
        max-width: 1280px;
        margin: 0 auto;
        padding: 36px 24px 52px;
        min-height: calc(100dvh - 145px);
      }
      :host {
        display: block;
        background: #f7f8f7;
        min-height: 100dvh;
      }
      footer {
        padding: 18px max(24px, calc((100vw - 1232px) / 2));
        background: #183648;
        color: #fff;
        font-size: 14px;
      }
      .skip-link {
        position: absolute;
        left: 12px;
        top: -100px;
        background: white;
        padding: 12px;
        z-index: 20;
      }
      .skip-link:focus {
        top: 10px;
      }
      @media (max-width: 1050px) {
        .tagline {
          display: none;
        }
        .public-header {
          padding: 18px 24px;
        }
      }
      @media (max-width: 650px) {
        .public-header {
          flex-wrap: wrap;
          gap: 12px;
        }
        nav {
          margin: 0;
          width: 100%;
          gap: 20px;
          flex-wrap: wrap;
        }
        nav a {
          padding: 6px 0;
        }
        .public-main {
          padding: 28px 16px;
        }
      }
    `,
  ],
})
export class PublicLayout {}
