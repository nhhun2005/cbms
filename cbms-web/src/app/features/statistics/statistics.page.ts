import { ListPage, ListPager, PagedList } from '../../shared/paged-list';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';
import { errorMessage } from '../../core/error-message';
interface Report {
  months: { month: number; orderCount: number; revenue: number }[];
  groups: { id: string; name: string; count: number }[];
}

@Component({
  selector: 'app-statistics-page',
  imports: [ListPager, CurrencyPipe, ReactiveFormsModule],
  templateUrl: './statistics.page.html',
})
export class StatisticsPage implements OnInit {
  private readonly api = inject(ApiClient);
  private requestVersion = 0;
  readonly rows = signal<Report['months']>([]);
  readonly groupList = new PagedList((page) =>
    this.api.get<ListPage<Report['groups'][number]>>('/statistics/groups/page', {
      year: this.year(),
      month: this.month(),
      group: this.group().toUpperCase(),
      page,
    }),
  );
  readonly groups = this.groupList.items;
  readonly loading = signal(true);
  readonly error = signal('');
  readonly year = signal(
    Number(
      new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(
        new Date(),
      ),
    ),
  );
  readonly month = signal(
    Number(
      new Intl.DateTimeFormat('en', { timeZone: 'Asia/Ho_Chi_Minh', month: 'numeric' }).format(
        new Date(),
      ),
    ),
  );
  readonly group = signal<'customer' | 'employee'>('customer');
  readonly yearControl = new FormControl(this.year(), {
    nonNullable: true,
    validators: [
      Validators.required,
      Validators.min(2000),
      Validators.max(9999),
      Validators.pattern(/^[0-9]{4}$/),
    ],
  });
  readonly total = computed(() => this.rows().reduce((sum, row) => sum + row.revenue, 0));
  ngOnInit(): void {
    void this.load();
  }
  async load(): Promise<void> {
    const version = ++this.requestVersion;
    this.loading.set(true);
    this.error.set('');
    try {
      const [months] = await Promise.all([
        firstValueFrom(this.api.get<Report['months']>('/statistics/months', { year: this.year() })),
        this.groupList.load(0),
      ]);
      if (version === this.requestVersion) this.rows.set(months);
    } catch (error) {
      if (version === this.requestVersion) this.error.set(errorMessage(error));
    } finally {
      if (version === this.requestVersion) this.loading.set(false);
    }
  }
  applyYear(): void {
    if (this.yearControl.valid) {
      this.year.set(this.yearControl.value);
      void this.load();
    } else this.yearControl.markAsTouched();
  }
  setMonth(event: Event): void {
    this.month.set(Number((event.target as HTMLSelectElement).value));
    void this.groupList.reload();
  }
  setGroup(event: Event): void {
    this.group.set(
      (event.target as HTMLSelectElement).value === 'employee' ? 'employee' : 'customer',
    );
    void this.groupList.reload();
  }
}
