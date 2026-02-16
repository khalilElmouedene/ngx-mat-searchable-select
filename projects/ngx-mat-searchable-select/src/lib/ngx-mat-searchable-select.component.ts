import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule, MatSelectChange } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize, take } from 'rxjs/operators';
import { SearchableSelectConfig, SearchableSelectDataSource, PagedRequest } from './ngx-mat-searchable-select.model';
import { MockSearchableSelectDataSource } from './ngx-mat-searchable-select.mock';
import { MatSelectInfiniteScrollDirective } from './mat-select-infinite-scroll.directive';

const SEARCH_DELAY = 1000;
const INITIAL_BATCH_SIZE = 5;
const SUBSEQUENT_BATCH_SIZE = 10;

@Component({
  selector: 'ngx-mat-searchable-select',
  templateUrl: 'ngx-mat-searchable-select.component.html',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectInfiniteScrollDirective,
  ],
})
export class NgxMatSearchableSelectComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  // Signal-based inputs
  readonly parentForm = input.required<FormGroup>();
  readonly config = input.required<SearchableSelectConfig>();
  /** Optional static item list. When provided, no dataSource or server call is needed. */
  readonly staticItems = input<Record<string, unknown>[]>();

  // Signal-based outputs
  readonly selectionChange = output<MatSelectChange>();
  readonly valueChange = output<unknown>();

  // Internal search form (inline inject — no constructor needed)
  readonly searchForm = inject(FormBuilder).group({ searchTerm: '' });

  // State signals
  readonly items = signal<Record<string, unknown>[]>([]);
  readonly isLoading = signal(false);

  private readonly offset = signal(0);
  private readonly totalItems = signal(0);
  private readonly hasLoaded = signal(false);
  private readonly isItemSelected = signal(false);
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private requestVersion = 0;
  private queryState!: PagedRequest;
  private dataSource!: SearchableSelectDataSource;

  // Computed: true when all pages have been loaded
  readonly isScrollComplete = computed(
    () => this.totalItems() > 0 && this.offset() >= this.totalItems()
  );

  // Computed: true when a fetch completed but returned zero results
  readonly noItemsFound = computed(
    () => this.hasLoaded() && !this.isLoading() && this.items().length === 0
  );

  // Computed: show the pre-selected edit option when it is not in the loaded pages
  readonly showEditOption = computed(() => {
    const cfg = this.config();
    if (cfg.mode !== 'edit') return false;
    if (!cfg.option.currentLabel) return false;
    return !this.items().some(item => item['id'] === cfg.option.currentId);
  });

  ngOnInit(): void {
    const staticData = this.staticItems();
    this.dataSource = staticData
      ? new MockSearchableSelectDataSource(staticData)
      : this.config().dataSource!;

    const filter = this.config().filter;
    this.queryState = {
      take: INITIAL_BATCH_SIZE,
      skip: 0,
      searchString: '',
      ...(filter?.id !== undefined ? { id: filter.id } : {}),
    };
    this.fetchNextPage();
  }

  fetchNextPage(): void {
    if (this.isLoading() || this.isScrollComplete()) return;

    const requestVersion = this.requestVersion;
    this.isLoading.set(true);
    this.dataSource.getAll(this.queryState)
      .pipe(
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (this.requestVersion === requestVersion) {
            this.isLoading.set(false);
          }
        })
      )
      .subscribe({
        next: response => {
          if (this.requestVersion !== requestVersion) return;

          this.items.update(prev => [...prev, ...response.data]);
          this.totalItems.set(response.totalCount);
          this.offset.update(n => n + response.data.length);
          this.queryState = {
            ...this.queryState,
            take: SUBSEQUENT_BATCH_SIZE,
            skip: this.offset(),
          };
          this.hasLoaded.set(true);
        },
      });
  }

  onPanelClosed(): void {
    if (!this.isItemSelected()) {
      this.resetSearch();
    }
  }

  getDisplayLabel(item: Record<string, unknown>): string {
    return String(item[this.config().option.displayName] ?? '');
  }

  onSearchInput(): void {
    this.isItemSelected.set(false);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.applySearch(), SEARCH_DELAY);
  }

  onSelectionChange(event: MatSelectChange): void {
    this.selectionChange.emit(event);
    this.isItemSelected.set(true);
  }

  onValueChange(value: unknown): void {
    this.valueChange.emit(value);
    this.isItemSelected.set(true);
  }

  resetSearch(): void {
    this.searchForm.controls.searchTerm.setValue('');
    this.onSearchInput();
  }

  private applySearch(): void {
    const searchTerm = (this.searchForm.value.searchTerm ?? '').trim();
    this.requestVersion += 1;
    this.isLoading.set(false);
    this.items.set([]);
    this.offset.set(0);
    this.totalItems.set(0);
    this.hasLoaded.set(false);
    this.queryState = {
      ...this.queryState,
      take: SUBSEQUENT_BATCH_SIZE,
      skip: 0,
      searchString: searchTerm,
    };
    this.fetchNextPage();
  }
}
