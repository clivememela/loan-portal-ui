import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { vi } from 'vitest';
import { API_BASE_URL } from './core/api-url';
import { NotificationService } from './core/services/notification';
import { LoanReviewDialog } from './features/banker/loan-review-dialog/loan-review-dialog';
import { CustomerDashboard } from './features/customer/customer-dashboard/customer-dashboard';

describe('Loan document workflow', () => {
  let http: HttpTestingController;
  const refreshNow = vi.fn(),
    close = vi.fn(),
    open = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: NotificationService, useValue: { refreshNow } },
        { provide: MatSnackBar, useValue: { open } },
        { provide: MatDialogRef, useValue: { close } },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            id: 3,
            status: 'UNDER_REVIEW',
            monthlyIncome: 100,
            totalExistingMonthlyDebt: 25,
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    http.verify();
  });

  it('rejects unsupported files and retains a PDF for retry until resubmission succeeds', () => {
    const page = TestBed.createComponent(CustomerDashboard).componentInstance;
    const list = '/api/loans/my-applications';
    http.expectOne(list).flush([]);
    page.resubmitDocuments(3);
    http.expectNone('/api/loans/3/resubmit-documents');
    function select(type: string) {
      const input = document.createElement('input');
      Object.defineProperty(input, 'files', { value: [new File(['test'], 'proof', { type })] });
      input.onchange = (e) => page.onFilesSelected(3, e);
      input.dispatchEvent(new Event('change'));
    }
    select('text/plain');
    expect(open).toHaveBeenCalled();
    expect(page.selectedFiles()[3]).toBeUndefined();
    select('application/pdf');
    page.onRemarksInput(3, {
      target: { value: 'Please check my documents.' },
    } as unknown as Event);
    const upload = { method: 'POST', url: '/api/loans/3/resubmit-documents' };
    page.resubmitDocuments(3);
    expect(page.uploadingLoanId()).toBe(3);
    http.expectOne(upload).flush(null, { status: 500, statusText: 'Failed' });
    expect(page.uploadingLoanId()).toBeNull();
    expect(page.selectedFiles()[3]).toHaveLength(1);
    page.resubmitDocuments(3);
    const req = http.expectOne(upload);
    expect(req.request.body.get('files').type).toBe('application/pdf');
    req.flush([]);
    http.expectOne(list).flush([{ id: 3 }]);
    expect(page.applications()[0].id).toBe(3);
    expect(page.selectedFiles()[3]).toBeUndefined();
    expect(refreshNow).toHaveBeenCalledOnce();
  });

  it('uses fallback styles for unknown application states', () => {
    const page = TestBed.createComponent(CustomerDashboard).componentInstance;
    http.expectOne('/api/loans/my-applications').flush([]);
    expect(page.getBadgeClass('APPROVED')).not.toBe(page.getBadgeClass('unknown'));
    expect(page.getBorderClass('REJECTED')).not.toBe(page.getBorderClass('unknown'));
  });

  it('requires viewing before verification and remarks before saving a decision', () => {
    const page = TestBed.createComponent(LoanReviewDialog).componentInstance;
    const doc = { id: 4, fileName: 'proof.pdf', verified: false };
    http.expectOne('/api/loans/3/documents').flush([doc, { ...doc, id: 5, verified: true }]);
    expect(page.dtiPercentage).toBe(25);
    expect(page.hasUnverifiedDocs()).toBe(true);
    const proof = page.documents()[0];
    page.toggleVerify(proof, true);
    const verify = '/api/loans/documents/4/verify?verified=true';
    http.expectNone(verify);
    vi.stubGlobal(
      'URL',
      class extends URL {
        static override createObjectURL() {
          return 'blob:proof';
        }
      },
    );
    const preview = vi.spyOn(window, 'open').mockReturnValue(null);
    page.viewDocument(proof);
    http.expectOne('/api/loans/documents/4/download').flush(new Blob());
    expect(preview).toHaveBeenCalledWith('blob:proof', '_blank');
    page.toggleVerify(proof, true);
    http.expectOne(verify).flush({ ...doc, verified: true });
    expect(page.hasUnverifiedDocs()).toBe(false);
    page.saveDecision();
    http.expectNone('/api/loans/3/status');
    const decision = { status: 'APPROVED', remarks: 'Checked' } as const;
    page.decisionForm.setValue(decision);
    page.saveDecision();
    const request = http.expectOne({ method: 'PATCH', url: '/api/loans/3/status' });
    expect(request.request.body).toEqual(decision);
    request.flush({});
    expect(close).toHaveBeenCalledWith(true);
    expect(refreshNow).toHaveBeenCalledOnce();
  });

  it('handles a conflicting status update without crashing', () => {
    const page = TestBed.createComponent(LoanReviewDialog).componentInstance;
    http.expectOne('/api/loans/3/documents').flush([]);
    page.decisionForm.setValue({ status: 'APPROVED', remarks: 'Checked' });

    page.saveDecision();
    expect(page.saving()).toBe(true);
    http
      .expectOne({ method: 'PATCH', url: '/api/loans/3/status' })
      .flush({ message: 'Invalid transition' }, { status: 409, statusText: 'Conflict' });

    expect(page.saving()).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledWith(expect.stringContaining('cannot move'), 'Close', {
      duration: 6000,
    });
  });
});
