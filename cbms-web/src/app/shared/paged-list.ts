import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { Page } from '../core/models/domain.models';
import { errorMessage } from '../core/error-message';

export type ListPage<T> = Pick<Page<T>, 'content' | 'number' | 'totalPages' | 'totalElements'>;

export class PagedList<T extends { id: string }> {
  readonly items = signal<T[]>([]);
  readonly page = signal(0);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly more = computed(() => this.page() + 1 < this.pages());
  private version = 0;
  private searchTimer?: ReturnType<typeof setTimeout>;
  private query = '';

  constructor(private readonly fetch: (page: number, query: string) => Observable<ListPage<T>>) {
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.searchTimer);
      this.version++;
    });
  }

  async load(page = this.page(), query = this.query, append = false): Promise<void> {
    clearTimeout(this.searchTimer);
    const version = ++this.version;
    this.loading.set(true);
    this.error.set('');
    try {
      let result = await firstValueFrom(this.fetch(page, query));
      if (version !== this.version) return;
      if (page > 0 && !result.content.length && !append) {
        result = await firstValueFrom(this.fetch(Math.max(0, result.totalPages - 1), query));
      }
      if (version !== this.version) return;
      this.query = query;
      const rows = append ? [...this.items(), ...result.content] : result.content;
      this.items.set([...new Map(rows.map((row) => [row.id, row])).values()]);
      this.total.set(result.totalElements);
      this.pages.set(result.totalPages);
      this.page.set(result.number);
    } catch (e) {
      if (version !== this.version) return;
      this.error.set(errorMessage(e));
      throw e;
    } finally {
      if (version === this.version) this.loading.set(false);
    }
  }

  search(event: Event): void {
    const query = (event.target as HTMLInputElement).value;
    clearTimeout(this.searchTimer);
    this.version++;
    this.loading.set(true);
    this.searchTimer = setTimeout(() => void this.reload(query), 250);
  }

  async reload(query = ''): Promise<void> {
    try {
      await this.load(0, query);
    } catch {
      // Keep the input and display the error at the list.
    }
  }

  async navigate(page: number, append = false): Promise<void> {
    if (this.loading()) return;
    try {
      await this.load(page, this.query, append);
    } catch {
      // The pager displays the request error and leaves the previous page available.
    }
  }
}

@Component({
  selector: 'app-list-pager',
  template: `
    @if (list().loading()) {
      <span role="status">Đang tải…</span>
    }
    @if (list().error()) {
      <p class="notice error" role="alert">{{ list().error() }}</p>
    }
    @if (append()) {
      @if (list().more()) {
        <button
          type="button"
          class="secondary"
          [disabled]="list().loading()"
          (click)="list().navigate(list().page() + 1, true)"
        >
          Tải thêm {{ label() }}
        </button>
      }
    } @else if (list().pages() > 1) {
      <div class="actions spaced">
        <button
          type="button"
          class="secondary"
          [disabled]="list().loading() || !list().page()"
          (click)="list().navigate(list().page() - 1)"
        >
          Trước
        </button>
        <span aria-live="polite"
          >Trang {{ list().page() + 1 }}/{{ list().pages() }} · {{ list().total() }}
          {{ label() }}</span
        >
        <button
          type="button"
          class="secondary"
          [disabled]="list().loading() || !list().more()"
          (click)="list().navigate(list().page() + 1)"
        >
          Sau
        </button>
      </div>
    }
  `,
})
export class ListPager<T extends { id: string }> {
  readonly list = input.required<PagedList<T>>();
  readonly label = input.required<string>();
  readonly append = input(false);
}
