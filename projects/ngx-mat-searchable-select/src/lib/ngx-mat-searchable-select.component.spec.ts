import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideZoneChangeDetection } from '@angular/core';
import { Observable, Subject } from 'rxjs';

import { NgxMatSearchableSelectComponent } from './ngx-mat-searchable-select.component';
import { MockSearchableSelectDataSource } from './ngx-mat-searchable-select.mock';
import { PagedRequest, SearchableSelectConfig, SearchableSelectDataSource } from './ngx-mat-searchable-select.model';

const MOCK_CITIES: Record<string, unknown>[] = [
  { id: 1, name: 'Paris' },
  { id: 2, name: 'London' },
  { id: 3, name: 'Berlin' },
  { id: 4, name: 'Madrid' },
  { id: 5, name: 'Rome' },
  { id: 6, name: 'Vienna' },
  { id: 7, name: 'Warsaw' },
  { id: 8, name: 'Prague' },
];

function buildConfig(overrides: Partial<SearchableSelectConfig> = {}): SearchableSelectConfig {
  return {
    option: {
      isRequired: true,
      displayName: 'name',
      formControlName: 'city',
      label: 'City',
      svgIcon: 'city-icon',
    },
    mode: 'create',
    searchable: true,
    multiple: false,
    ...overrides,
  };
}

describe('NgxMatSearchableSelectComponent', () => {
  let fixture: ComponentFixture<NgxMatSearchableSelectComponent>;
  let component: NgxMatSearchableSelectComponent;
  const fb = new FormBuilder();

  function createFixture(config: SearchableSelectConfig, staticItems?: Record<string, unknown>[]) {
    fixture = TestBed.createComponent(NgxMatSearchableSelectComponent);
    component = fixture.componentInstance;

    const parentForm = fb.group({ city: [null, Validators.required] });

    fixture.componentRef.setInput('parentForm', parentForm);
    fixture.componentRef.setInput('config', config);
    if (staticItems) {
      fixture.componentRef.setInput('staticItems', staticItems);
    }

    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgxMatSearchableSelectComponent, ReactiveFormsModule, NoopAnimationsModule],
      providers: [provideZoneChangeDetection()],
    }).compileComponents();
  });

  describe('with staticItems', () => {
    beforeEach(() => {
      createFixture(buildConfig(), MOCK_CITIES);
    });

    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should load the first page from staticItems on init', () => {
      expect(component.items().length).toBeGreaterThan(0);
    });

    it('should not show a loading indicator after items are loaded', () => {
      expect(component.isLoading()).toBeFalse();
    });

    it('isScrollComplete should be false when not all items are loaded', () => {
      expect(component.isScrollComplete()).toBeFalse();
    });
  });

  describe('with MockSearchableSelectDataSource', () => {
    beforeEach(() => {
      const config = buildConfig({ dataSource: new MockSearchableSelectDataSource(MOCK_CITIES) });
      createFixture(config);
    });

    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should load the initial page on init', () => {
      expect(component.items().length).toBe(5);
      expect(component.isLoading()).toBeFalse();
    });

    it('should accumulate items on fetchNextPage', () => {
      component.fetchNextPage();
      fixture.detectChanges();
      expect(component.items().length).toBe(8);
    });

    it('isScrollComplete should be true when offset reaches totalCount', () => {
      component.fetchNextPage();
      fixture.detectChanges();
      expect(component.isScrollComplete()).toBeTrue();
    });

    it('should not fetch again when isScrollComplete is true', () => {
      component.fetchNextPage();
      fixture.detectChanges();
      const itemsBefore = component.items().length;

      component.fetchNextPage();
      fixture.detectChanges();
      expect(component.items().length).toBe(itemsBefore);
    });

    it('should unsubscribe page fetch after first emission', () => {
      const source$ = new Subject<{ data: Record<string, unknown>[]; totalCount: number }>();
      let unsubscribeCount = 0;
      const tracked$ = new Observable<{ data: Record<string, unknown>[]; totalCount: number }>(subscriber => {
        const sub = source$.subscribe(subscriber);
        return () => {
          unsubscribeCount += 1;
          sub.unsubscribe();
        };
      });
      const dataSource = {
        getAll: () => tracked$,
      };

      createFixture(buildConfig({ dataSource }));
      expect(unsubscribeCount).toBe(0);

      source$.next({ data: [{ id: 1, name: 'Paris' }], totalCount: 1 });
      expect(component.items().length).toBe(1);
      expect(unsubscribeCount).toBe(1);
    });

    it('should ignore stale in-flight response after a new search starts', fakeAsync(() => {
      const initial$ = new Subject<{ data: Record<string, unknown>[]; totalCount: number }>();
      const search$ = new Subject<{ data: Record<string, unknown>[]; totalCount: number }>();
      const dataSource: SearchableSelectDataSource = {
        getAll: (request: PagedRequest) => (request.searchString ? search$ : initial$),
      };

      createFixture(buildConfig({ dataSource }));

      component.searchForm.controls.searchTerm.setValue('par');
      component.onSearchInput();
      tick(1000);

      initial$.next({ data: [{ id: 2, name: 'London' }], totalCount: 1 });
      fixture.detectChanges();
      expect(component.items()).toEqual([]);

      search$.next({ data: [{ id: 1, name: 'Paris' }], totalCount: 1 });
      fixture.detectChanges();
      expect(component.items().length).toBe(1);
      expect(component.items()[0]['name']).toBe('Paris');
    }));
  });

  describe('search', () => {
    beforeEach(() => {
      createFixture(buildConfig(), MOCK_CITIES);
    });

    it('should filter items after search debounce', fakeAsync(() => {
      component.searchForm.controls.searchTerm.setValue('par');
      component.onSearchInput();
      tick(1000);
      fixture.detectChanges();

      expect(component.items().length).toBe(1);
      expect(component.items()[0]['name']).toBe('Paris');
    }));

    it('should restore all items after resetSearch', fakeAsync(() => {
      component.searchForm.controls.searchTerm.setValue('par');
      component.onSearchInput();
      tick(1000);
      fixture.detectChanges();

      component.resetSearch();
      tick(1000);
      fixture.detectChanges();

      expect(component.items().length).toBe(5);
    }));
  });

  describe('showEditOption', () => {
    it('should be false in create mode', () => {
      createFixture(buildConfig({ mode: 'create' }), MOCK_CITIES);
      expect(component.showEditOption()).toBeFalse();
    });

    it('should be false in edit mode when currentLabel is not set', () => {
      createFixture(buildConfig({ mode: 'edit' }), MOCK_CITIES);
      expect(component.showEditOption()).toBeFalse();
    });

    it('should be false when currentId is already in the loaded items', () => {
      createFixture(
        buildConfig({
          mode: 'edit',
          option: {
            isRequired: true,
            displayName: 'name',
            formControlName: 'city',
            label: 'City',
            svgIcon: 'city-icon',
            currentId: 1,
            currentLabel: 'Paris',
          },
        }),
        MOCK_CITIES
      );
      expect(component.showEditOption()).toBeFalse();
    });

    it('should be true when currentId is NOT in the loaded items', () => {
      createFixture(
        buildConfig({
          mode: 'edit',
          option: {
            isRequired: true,
            displayName: 'name',
            formControlName: 'city',
            label: 'City',
            svgIcon: 'city-icon',
            currentId: 99,
            currentLabel: 'Unknown City',
          },
        }),
        MOCK_CITIES
      );
      expect(component.showEditOption()).toBeTrue();
    });
  });

  describe('outputs', () => {
    beforeEach(() => {
      createFixture(buildConfig(), MOCK_CITIES);
    });

    it('should emit selectionChange when onSelectionChange is called', () => {
      const emitted: unknown[] = [];
      component.selectionChange.subscribe(e => emitted.push(e));

      const mockEvent = { value: 1 } as any;
      component.onSelectionChange(mockEvent);

      expect(emitted.length).toBe(1);
      expect(emitted[0]).toEqual(mockEvent);
    });

    it('should emit valueChange when onValueChange is called', () => {
      const emitted: unknown[] = [];
      component.valueChange.subscribe(e => emitted.push(e));

      component.onValueChange(42);

      expect(emitted.length).toBe(1);
      expect(emitted[0]).toBe(42);
    });
  });
});
