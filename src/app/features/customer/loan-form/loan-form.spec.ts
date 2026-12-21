import { describe, beforeEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LoanForm } from './loan-form';
import { LoanService } from '../../../core/services/loan';
import { NotificationService } from '../../../core/services/notification';
import { LoanApplication } from '../../../core/models/loan.model';

describe('LoanForm', () => {
  let component: LoanForm;
  let fixture: ComponentFixture<LoanForm>;
  let loanServiceSpy: { submitLoan: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    loanServiceSpy = {
      submitLoan: vi.fn().mockReturnValue(of({ id: 1 } as LoanApplication)),
    };

    await TestBed.configureTestingModule({
      imports: [LoanForm],
      providers: [
        provideRouter([{ path: 'customer/dashboard', component: LoanForm }]),
        { provide: LoanService, useValue: loanServiceSpy },
        { provide: NotificationService, useValue: { refreshNow: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoanForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should start with an invalid form and zero existing loans', () => {
    expect(component.loanForm.invalid).toBe(true);
    expect(component.existingLoans.length).toBe(0);
  });

  it('should add and remove existing loans dynamically in the FormArray', () => {
    component.addExistingLoan();
    component.addExistingLoan();
    expect(component.existingLoans.length).toBe(2);

    component.removeExistingLoan(0);
    expect(component.existingLoans.length).toBe(1);
  });

  it('should submit the complete payload including nested existing loans when valid', () => {
    component.loanForm.patchValue({
      idNumber: '9001015000081',
      phoneNumber: '0821234567',
      employmentStatus: 'PERMANENT',
      employerName: 'Titan Dynamix',
      monthlyIncome: 45000,
      loanType: 'HOME_LOAN',
      requestedAmount: 950000,
      tenureMonths: 240,
    });

    component.addExistingLoan();
    component.existingLoans.at(0).patchValue({
      lenderName: 'Standard Bank',
      loanType: 'Auto Loan',
      outstandingBalance: 85000,
      monthlyInstallment: 3200,
    });

    expect(component.loanForm.valid).toBe(true);

    component.onSubmit();

    expect(loanServiceSpy.submitLoan).toHaveBeenCalledTimes(1);
    expect(loanServiceSpy.submitLoan).toHaveBeenCalledWith(
      expect.objectContaining({
        idNumber: '9001015000081',
        existingLoans: [
          {
            lenderName: 'Standard Bank',
            loanType: 'Auto Loan',
            outstandingBalance: 85000,
            monthlyInstallment: 3200,
          },
        ],
      }),
    );
  });
});
