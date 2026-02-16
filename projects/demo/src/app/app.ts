import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { JsonPipe } from '@angular/common';
import {
  NgxMatSearchableSelectComponent,
  SearchableSelectConfig,
  MockSearchableSelectDataSource,
} from 'ngx-mat-searchable-select';

// ── Sample data ────────────────────────────────────────────
const CITIES = [
  { id: 1, name: 'Paris' },
  { id: 2, name: 'London' },
  { id: 3, name: 'Berlin' },
  { id: 4, name: 'Madrid' },
  { id: 5, name: 'Rome' },
  { id: 6, name: 'Vienna' },
  { id: 7, name: 'Warsaw' },
  { id: 8, name: 'Prague' },
  { id: 9, name: 'Amsterdam' },
  { id: 10, name: 'Brussels' },
  { id: 11, name: 'Lisbon' },
  { id: 12, name: 'Athens' },
  { id: 13, name: 'Dublin' },
  { id: 14, name: 'Copenhagen' },
  { id: 15, name: 'Stockholm' },
  { id: 16, name: 'Helsinki' },
  { id: 17, name: 'Oslo' },
  { id: 18, name: 'Zurich' },
  { id: 19, name: 'Budapest' },
  { id: 20, name: 'Bucharest' },
];

const LANGUAGES = [
  { id: 1, name: 'TypeScript' },
  { id: 2, name: 'JavaScript' },
  { id: 3, name: 'Python' },
  { id: 4, name: 'Rust' },
  { id: 5, name: 'Go' },
  { id: 6, name: 'Java' },
  { id: 7, name: 'C#' },
  { id: 8, name: 'Kotlin' },
  { id: 9, name: 'Swift' },
  { id: 10, name: 'Ruby' },
  { id: 11, name: 'PHP' },
  { id: 12, name: 'Dart' },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatTabsModule,
    MatCardModule,
    MatButtonModule,
    JsonPipe,
    NgxMatSearchableSelectComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly fb = inject(FormBuilder);

  // ── Example 1: Static items (simplest) ───────────────────
  readonly staticForm = this.fb.group({ city: [null, Validators.required] });
  readonly staticConfig: SearchableSelectConfig = {
    option: {
      label: 'City',
      formControlName: 'city',
      displayName: 'name',
      isRequired: true,
      fontIcon: 'location_city',
    },
    mode: 'create',
    searchable: true,
  };

  // ── Example 2: MockSearchableSelectDataSource ────────────
  readonly mockForm = this.fb.group({ language: [null] });
  readonly mockConfig: SearchableSelectConfig = {
    dataSource: new MockSearchableSelectDataSource(LANGUAGES),
    option: {
      label: 'Language',
      formControlName: 'language',
      displayName: 'name',
      isRequired: false,
      fontIcon: 'code',
    },
    mode: 'create',
    searchable: true,
  };

  // ── Example 3: Edit mode (pre-selected value) ───────────
  readonly editForm = this.fb.group({ city: [8] }); // Prague pre-selected
  readonly editConfig: SearchableSelectConfig = {
    dataSource: new MockSearchableSelectDataSource(CITIES),
    option: {
      label: 'City',
      formControlName: 'city',
      displayName: 'name',
      isRequired: true,
      fontIcon: 'location_city',
      currentId: 8,
      currentLabel: 'Prague',
    },
    mode: 'edit',
    searchable: true,
  };

  // ── Example 4: Multiple selection ────────────────────────
  readonly multiForm = this.fb.group({ cities: [[]] });
  readonly multiConfig: SearchableSelectConfig = {
    dataSource: new MockSearchableSelectDataSource(CITIES),
    option: {
      label: 'Favorite cities',
      formControlName: 'cities',
      displayName: 'name',
      isRequired: false,
      fontIcon: 'location_city',
    },
    mode: 'create',
    searchable: true,
    multiple: true,
  };

  // ── Example 5: Non-searchable select ─────────────────────
  readonly simpleForm = this.fb.group({ city: [null] });
  readonly simpleConfig: SearchableSelectConfig = {
    option: {
      label: 'City (no search)',
      formControlName: 'city',
      displayName: 'name',
      isRequired: false,
      fontIcon: 'place',
    },
    mode: 'create',
    searchable: false,
  };

  readonly cities = CITIES;

  selectedCity: unknown = null;
  selectedLanguage: unknown = null;

  onCitySelect(event: any): void {
    this.selectedCity = event.value;
  }

  onLanguageSelect(event: any): void {
    this.selectedLanguage = event.value;
  }

  resetAll(): void {
    this.staticForm.reset();
    this.mockForm.reset();
    this.editForm.reset({ city: 8 });
    this.multiForm.reset({ cities: [] as any });
    this.simpleForm.reset();
    this.selectedCity = null;
    this.selectedLanguage = null;
  }
}
