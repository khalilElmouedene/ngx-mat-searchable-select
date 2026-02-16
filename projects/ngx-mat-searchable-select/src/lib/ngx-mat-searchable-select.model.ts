import { Observable } from 'rxjs';

export interface SearchableSelectConfig {
  dataSource?: SearchableSelectDataSource;
  option: SearchableSelectOption;
  mode: 'create' | 'edit';
  filter?: { id?: number };
  searchable?: boolean;
  multiple?: boolean;
}

export interface SearchableSelectDataSource {
  getAll(request: PagedRequest): Observable<PagedResponse<Record<string, unknown>>>;
}

export interface SearchableSelectOption {
  isRequired: boolean;
  displayName: string;
  formControlName: string;
  label: string;
  /** Material SVG icon name (requires MatIconRegistry setup). */
  svgIcon?: string;
  /** Material font icon name — used when svgIcon is not provided. */
  fontIcon?: string;
  currentId?: number;
  currentLabel?: string;
}

export interface PagedRequest {
  skip: number;
  take: number;
  sort?: string;
  searchString: string;
  id?: number;
}

export interface PagedResponse<T> {
  data: T[];
  totalCount: number;
}
