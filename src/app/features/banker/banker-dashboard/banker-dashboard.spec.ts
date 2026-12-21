import { describe, beforeEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { of } from 'rxjs';
import { BankerDashboard } from './banker-dashboard';
import { LoanService } from '../../../core/services/loan';
import { LoanApplication } from '../../../core/models/loan.model';

describe('BankerDashboard', () => {
  let component: BankerDashboard;
  let fixture: ComponentFixture<BankerDashboard>;

  const mockLoans: LoanApplication[] = [
    {
      id: 1,
      applicationNumber: 'LN-1001',
      customerName: 'Thabo Mokoena',
      customerEmail: 'thabo@test.com',
      assignedBankerName: 'Sarah Khumalo',
      idNumber: '9001015000081',
      phoneNumber: '0821112222',
      employmentStatus: 'PERMANENT',
      employerName: 'Acme Corp',
      monthlyIncome: 40000,
      loanType: 'HOME_LOAN',
      requestedAmount: 900000,
      tenureMonths: 240,
      status: 'SUBMITTED',
      bankerRemarks: null,
      totalExistingMonthlyDebt: 4500,
      existingLoans: [
        {
          id: 10,
          lenderName: 'FNB',
          loanType: 'Auto',
          outstandingBalance: 90000,
          monthlyInstallment: 4500,
        },
      ],
      createdAt: '2026-12-18T10:00:00',
    },
    {
      id: 2,
      applicationNumber: 'LN-1002',
      customerName: 'Lerato Dlamini',
      customerEmail: 'lerato@test.com',
      assignedBankerName: 'Sarah Khumalo',
      idNumber: '9205050000082',
      phoneNumber: '0833334444',
      employmentStatus: 'PERMANENT',
      employerName: 'TechCo',
      monthlyIncome: 55000,
      loanType: 'PERSONAL_LOAN',
      requestedAmount: 50000,
      tenureMonths: 36,
      status: 'APPROVED',
      bankerRemarks: 'Approved',
      totalExistingMonthlyDebt: 0,
      existingLoans: [],
      createdAt: '2026-12-18T11:00:00',
    },
  ];

  beforeEach(async () => {
    const loanServiceMock = {
      getAssignedApplications: vi.fn().mockReturnValue(of(mockLoans)),
    };

    await TestBed.configureTestingModule({
      imports: [BankerDashboard],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: LoanService, useValue: loanServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BankerDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load all applications initially', () => {
    expect(component.filteredApplications().length).toBe(2);
  });

  it('should filter applications by status signal', () => {
    component.statusFilter.set('APPROVED');
    expect(component.filteredApplications().length).toBe(1);
    expect(component.filteredApplications()[0].applicationNumber).toBe('LN-1002');
  });

  it('should filter applications by applicant name or app number search query', () => {
    component.searchQuery.set('thabo');
    expect(component.filteredApplications().length).toBe(1);
    expect(component.filteredApplications()[0].applicationNumber).toBe('LN-1001');
  });

  it('should accurately sum monthly installments from existing loans', () => {
    expect(component.calculateTotalInstallments(mockLoans[0])).toBe(4500);
    expect(component.calculateTotalInstallments(mockLoans[1])).toBe(0);
  });
});
