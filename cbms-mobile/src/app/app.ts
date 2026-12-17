import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { ConfirmationDialogComponent, ConfirmationService, SessionService } from './staff-ui';

@Component({
  imports: [RouterOutlet, ConfirmationDialogComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  host: {
    '(window:cbms-back)': 'back($event)',
    '(window:cbms-resume)': 'resume()',
  },
})
export class App {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly confirmation = inject(ConfirmationService);

  back(event: Event): void {
    if (this.confirmation.prompt()) {
      event.preventDefault();
      this.confirmation.finish(false);
      return;
    }
    const menu = document.querySelector<HTMLDetailsElement>('.mobile-menu[open]');
    if (menu) {
      event.preventDefault();
      menu.open = false;
      menu.querySelector('summary')?.focus();
      return;
    }
    const path = this.router.url.split('?')[0];
    const home = this.session.authenticated() ? this.session.landing() : '/login';
    if (path === home || path === '/login') return;
    event.preventDefault();
    const parent = path.startsWith('/manage/orders/')
      ? '/manage/orders'
      : path.startsWith('/employee/work/')
        ? '/employee/work'
        : home;
    void this.router.navigateByUrl(parent, { replaceUrl: true });
  }

  async resume(): Promise<void> {
    const previous = this.session.user();
    if (!previous || !this.session.authenticated()) return;
    const page = this.router.url;
    try {
      await this.session.refresh();
      const current = this.session.user();
      if (!current || !this.session.authenticated()) {
        this.confirmation.finish(false);
        await this.router.navigate(['/login'], {
          queryParams: { returnUrl: page },
          replaceUrl: true,
        });
      } else if (
        previous.id !== current.id ||
        previous.roles.some((role) => !current.roles.includes(role)) ||
        previous.permissions.some((permission) => !current.permissions.includes(permission))
      ) {
        this.confirmation.finish(false);
        const home = this.session.landing();
        if (home === this.router.url) window.location.reload();
        else await this.router.navigateByUrl(home, { replaceUrl: true });
      }
    } catch {
      this.session.expire();
      this.confirmation.finish(false);
      await this.router.navigate(['/login'], {
        queryParams: { reason: 'connection' },
        replaceUrl: true,
      });
    }
  }
}
