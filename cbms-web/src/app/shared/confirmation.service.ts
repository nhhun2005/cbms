import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  readonly prompt = signal<{ title: string; message: string; danger: boolean } | null>(null);
  private resolve: ((value: boolean) => void) | null = null;
  ask(title: string, message: string, danger = false): Promise<boolean> {
    this.finish(false);
    this.prompt.set({ title, message, danger });
    return new Promise((resolve) => {
      this.resolve = resolve;
    });
  }
  finish(value: boolean): void {
    this.resolve?.(value);
    this.resolve = null;
    this.prompt.set(null);
  }
}
