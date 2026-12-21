import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { LoanApplication } from '../../../core/models/loan.model';
import { LoanService } from '../../../core/services/loan';
import { NotificationService } from '../../../core/services/notification';
import { CustomerDashboard } from './customer-dashboard';

describe('CustomerDashboard', () => {
  const uploadAndResubmitDocuments = vi.fn().mockReturnValue(of([]));
  const addCustomerRemark = vi.fn().mockReturnValue(of({}));
  const getMyApplications = vi.fn().mockReturnValue(of([]));
  const refreshNow = vi.fn();
  const open = vi.fn();
  let fixture: ComponentFixture<CustomerDashboard>;

  beforeEach(() => {
    vi.clearAllMocks();
    getMyApplications.mockReturnValue(of([]));
    addCustomerRemark.mockReturnValue(of({}));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: LoanService,
          useValue: {
            getMyApplications,
            uploadAndResubmitDocuments,
            addCustomerRemark,
          },
        },
        { provide: NotificationService, useValue: { refreshNow } },
        { provide: MatSnackBar, useValue: { open } },
      ],
    });
    fixture = TestBed.createComponent(CustomerDashboard);
    fixture.detectChanges();
  });

  function showDocsRequiredApplication(): void {
    fixture.componentInstance.applications.set([
      {
        id: 7,
        applicationNumber: 'LN-7',
        customerName: 'Thabo Mokoena',
        customerEmail: 'thabo@example.com',
        status: 'DOCS_REQUIRED',
        loanType: 'PERSONAL',
        requestedAmount: 10000,
        tenureMonths: 12,
        existingLoans: [],
        createdAt: '2026-01-01T08:00:00Z',
      } as unknown as LoanApplication,
    ]);
    fixture.detectChanges();
  }

  it('submits the customer remarks with the uploaded documents and clears them on success', () => {
    showDocsRequiredApplication();

    const file = new File(['pdf'], 'payslip.pdf', { type: 'application/pdf' });
    const fileInput = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(fileInput, 'files', { value: [file] });
    fileInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Please check my payslip.';
    textarea.dispatchEvent(new Event('input'));

    fixture.componentInstance.resubmitDocuments(7);

    expect(uploadAndResubmitDocuments).toHaveBeenCalledWith(7, [file], 'Please check my payslip.');
    expect(fixture.componentInstance.customerRemarks()[7]).toBeUndefined();
  });

  it('enables remarks only after files are chosen and disables them while uploading', () => {
    showDocsRequiredApplication();

    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);

    const file = new File(['pdf'], 'payslip.pdf', { type: 'application/pdf' });
    const fileInput = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(fileInput, 'files', { value: [file] });
    fileInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(textarea.disabled).toBe(false);

    fixture.componentInstance.uploadingLoanId.set(7);
    fixture.detectChanges();

    expect(textarea.disabled).toBe(true);
  });

  it('blocks submit when remarks are empty and enables it when remarks are provided', () => {
    showDocsRequiredApplication();

    const file = new File(['pdf'], 'payslip.pdf', { type: 'application/pdf' });
    const fileInput = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(fileInput, 'files', { value: [file] });
    fileInput.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const submit = fixture.nativeElement.querySelector(
      'button[mat-raised-button]',
    ) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(fixture.componentInstance.resubmitDocuments(7)).toBeUndefined();
    expect(uploadAndResubmitDocuments).not.toHaveBeenCalled();

    const textarea = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    textarea.value = 'Please check my payslip.';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(submit.disabled).toBe(false);
  });

  it('lets a customer add a remark after submission', () => {
    getMyApplications.mockReturnValueOnce(
      of([
        {
          id: 7,
          applicationNumber: 'LN-7',
          customerName: 'Thabo Mokoena',
          customerEmail: 'thabo@example.com',
          status: 'SUBMITTED',
          loanType: 'PERSONAL',
          requestedAmount: 10000,
          tenureMonths: 12,
          existingLoans: [],
          createdAt: '2026-01-01T08:00:00Z',
        } as unknown as LoanApplication,
      ]),
    );
    fixture = TestBed.createComponent(CustomerDashboard);
    fixture.detectChanges();

    const textarea = fixture.nativeElement.querySelector(
      'textarea#customer-remark-7',
    ) as HTMLTextAreaElement;
    textarea.value = 'Please prioritize this application.';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const button = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b) =>
      (b as HTMLButtonElement).textContent?.includes('Send Remark'),
    ) as HTMLButtonElement;
    button.click();

    expect(addCustomerRemark).toHaveBeenCalledWith(7, 'Please prioritize this application.');
    expect(fixture.componentInstance.remarkDrafts()[7]).toBeUndefined();
  });
});
