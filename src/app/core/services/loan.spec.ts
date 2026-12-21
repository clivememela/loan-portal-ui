import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../api-url';
import { LoanService } from './loan';

describe('LoanService', () => {
  let http: HttpTestingController;
  let service: LoanService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(LoanService);
  });

  afterEach(() => http.verify());

  it('sends trimmed customer remarks with the resubmission', () => {
    const file = new File(['pdf'], 'payslip.pdf', { type: 'application/pdf' });

    service.uploadAndResubmitDocuments(7, [file], '  Please check my payslip.  ').subscribe();

    const request = http.expectOne('/api/loans/7/resubmit-documents');
    expect(request.request.method).toBe('POST');

    const body = request.request.body as FormData;
    expect(body.get('files')).toBeTruthy();
    expect(body.get('remarks')).toBe('Please check my payslip.');
    request.flush([]);
  });

  it('omits remarks when none are supplied', () => {
    const file = new File(['pdf'], 'payslip.pdf', { type: 'application/pdf' });

    service.uploadAndResubmitDocuments(7, [file]).subscribe();

    const request = http.expectOne('/api/loans/7/resubmit-documents');
    expect((request.request.body as FormData).has('remarks')).toBe(false);
    request.flush([]);
  });
});
