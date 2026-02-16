import { TestBed } from '@angular/core/testing';

import { MatListSharedService } from './mat-list-shared.service';

describe('MatListSharedService', () => {
  let service: MatListSharedService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MatListSharedService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
