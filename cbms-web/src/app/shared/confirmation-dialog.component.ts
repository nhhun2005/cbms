import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmationService } from './confirmation.service';

@Component({
  selector: 'app-confirmation-dialog',
  template: `<dialog
    #dialog
    (cancel)="cancel($event)"
    aria-labelledby="confirm-title"
    aria-describedby="confirm-message"
  >
    @if (service.prompt(); as prompt) {
      <h2 id="confirm-title">{{ prompt.title }}</h2>
      <p id="confirm-message">{{ prompt.message }}</p>
      <div class="actions">
        <button type="button" class="secondary" autofocus (click)="service.finish(false)">
          Quay lại</button
        ><button type="button" [class.danger]="prompt.danger" (click)="service.finish(true)">
          Xác nhận
        </button>
      </div>
    }
  </dialog>`,
  styles: [
    `
      dialog {
        margin: auto;
        max-height: calc(100dvh - 40px);
        overflow: auto;
        overflow-wrap: anywhere;
        border: 1px solid var(--border);
        border-radius: var(--radius);
        max-width: 480px;
        width: calc(100% - 40px);
        padding: 28px;
        color: var(--text);
        background: var(--surface);
      }
      h2 {
        margin-top: 0;
      }
      .actions {
        justify-content: flex-end;
        margin-top: 28px;
      }
    `,
  ],
})
export class ConfirmationDialogComponent {
  readonly service = inject(ConfirmationService);
  readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  constructor() {
    effect(() => {
      const element = this.dialog()?.nativeElement;
      if (!element) return;
      if (this.service.prompt() && !element.open) element.showModal();
      if (!this.service.prompt() && element.open) element.close();
    });
  }
  cancel(event: Event): void {
    event.preventDefault();
    this.service.finish(false);
  }
}
