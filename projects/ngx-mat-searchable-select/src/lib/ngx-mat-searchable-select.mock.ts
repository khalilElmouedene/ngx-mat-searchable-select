import { Observable, of } from 'rxjs';
import { SearchableSelectDataSource, PagedRequest, PagedResponse } from './ngx-mat-searchable-select.model';

/**
 * A ready-made data source backed by a static in-memory array.
 *
 * Use this when you want to demo or test the component without a real API:
 *
 * ```ts
 * const dataSource = new MockSearchableSelectDataSource([
 *   { id: 1, name: 'Paris' },
 *   { id: 2, name: 'London' },
 * ]);
 *
 * this.config = {
 *   dataSource,
 *   option: { ... },
 *   mode: 'create',
 * };
 * ```
 *
 * Search is applied across all string-coercible fields of each item.
 * Pagination uses the `skip` / `take` values from the request.
 */
export class MockSearchableSelectDataSource implements SearchableSelectDataSource {
  constructor(private readonly items: Record<string, unknown>[]) {}

  getAll(request: PagedRequest): Observable<PagedResponse<Record<string, unknown>>> {
    const term = request.searchString?.toLowerCase() ?? '';

    const filtered = term
      ? this.items.filter(item =>
          Object.values(item).some(value =>
            String(value ?? '').toLowerCase().includes(term)
          )
        )
      : this.items;

    const page = filtered.slice(request.skip, request.skip + request.take);

    return of({ data: page, totalCount: filtered.length });
  }
}
