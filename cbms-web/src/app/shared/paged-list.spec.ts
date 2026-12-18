import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';
import { PagedList, ListPage } from './paged-list';

type Row = { id: string };
function result(number: number, ids: string[], totalPages = 2): ListPage<Row> {
  return { content: ids.map((id) => ({ id })), number, totalElements: totalPages, totalPages };
}

describe('server pagination', () => {
  it('keeps the latest filter when responses arrive out of order', async () => {
    const delayed = new Subject<ListPage<Row>>();
    const list = TestBed.runInInjectionContext(
      () => new PagedList((_, q) => (q === 'old' ? delayed : of(result(0, ['new'])))),
    );
    const first = list.reload('old');
    await list.reload('new');
    delayed.next(result(0, ['old']));
    await first;
    expect(list.items()).toEqual([{ id: 'new' }]);
  });

  it('appends unique choices and keeps the filter on the next page', async () => {
    const fetch = vi.fn((page: number, _query: string) =>
      of(result(page, page ? ['a', 'b'] : ['a'])),
    );
    const list = TestBed.runInInjectionContext(() => new PagedList(fetch));
    await list.reload('An');
    await list.navigate(1, true);
    expect(fetch).toHaveBeenLastCalledWith(1, 'An');
    expect(list.items().map((row) => row.id)).toEqual(['a', 'b']);
    expect(list.more()).toBe(false);
  });

  it('returns to the last existing page after deleting the final row', async () => {
    const list = TestBed.runInInjectionContext(
      () => new PagedList((page) => of(result(page, page ? [] : ['a'], 1))),
    );
    await list.load(1);
    expect(list.page()).toBe(0);
    expect(list.items()[0].id).toBe('a');
  });
});
