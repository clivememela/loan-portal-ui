import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthResponse } from '../../../core/models/auth.model';
import {
  ApplicationStatus,
  LoanApplication,
  LoanAuditEntry,
} from '../../../core/models/loan.model';
import { AuthService } from '../../../core/services/auth';
import { ApplicationWorkflow } from './application-workflow';

describe('ApplicationWorkflow', () => {
  let currentUser: WritableSignal<AuthResponse | null>;

  beforeEach(() => {
    currentUser = signal<AuthResponse | null>(null);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { currentUser } }],
    });
  });

  function workflowFor(status: ApplicationStatus, auditTrail?: LoanAuditEntry[]) {
    const fixture = TestBed.createComponent(ApplicationWorkflow);
    fixture.componentRef.setInput('application', {
      status,
      auditTrail,
    } as LoanApplication);
    return fixture.componentInstance;
  }

  it('highlights the stage matching the application status', () => {
    const current = workflowFor('UNDER_REVIEW')
      .steps()
      .filter((step) => step.state === 'current');
    expect(current.map((step) => step.label)).toEqual(['Under Review']);

    const docs = workflowFor('DOCS_REQUIRED').steps();
    expect(docs.find((step) => step.label === 'Docs Required')?.state).toBe('current');
  });

  it('skips the documents stage for rejected applications and completes it for approvals', () => {
    const rejected = workflowFor('REJECTED').steps();
    expect(rejected.find((step) => step.label === 'Docs Required')?.state).toBe('skipped');
    expect(rejected.find((step) => step.label === 'Rejected')?.state).toBe('complete');

    expect(
      workflowFor('APPROVED')
        .steps()
        .every((step) => step.state === 'complete'),
    ).toBe(true);
  });

  it('shows the latest audit actor as the last actioned by', () => {
    const workflow = workflowFor('UNDER_REVIEW', [
      {
        id: 1,
        actorName: 'Mike Banker',
        actorRole: 'BANKER',
        actionSummary: 'Placed application under review',
        createdAt: '2026-01-01T08:00:00Z',
      },
      {
        id: 2,
        actorName: 'Sarah Banker',
        actorRole: 'BANKER',
        actionSummary: 'Requested supporting documents',
        createdAt: '2026-01-02T08:00:00Z',
      },
    ]);

    expect(workflow.lastActionedBy()).toBe('Sarah Banker');
    expect(workflowFor('SUBMITTED').lastActionedBy()).toBe('Awaiting assignment');
  });

  it('renders the combined last action and next action message', () => {
    const fixture = TestBed.createComponent(ApplicationWorkflow);
    fixture.componentRef.setInput('application', {
      status: 'UNDER_REVIEW',
      auditTrail: [
        {
          id: 1,
          actorName: 'Banker 1',
          actorRole: 'BANKER',
          actionSummary: 'Placed application under review',
          createdAt: '2026-01-01T08:00:00Z',
        },
      ],
    } as LoanApplication);
    fixture.detectChanges();

    const text = (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');
    expect(text).toContain('Last actioned by Banker 1');
    expect(text).toContain('and action is required by Banker');
  });

  it('shows who must act next and clears the action once a decision is made', () => {
    expect(workflowFor('SUBMITTED').actionRequiredBy()).toBe('Banker');
    expect(workflowFor('UNDER_REVIEW').actionRequiredBy()).toBe('Banker');
    expect(workflowFor('DOCS_REQUIRED').actionRequiredBy()).toBe('Customer/Applicant');
    expect(workflowFor('APPROVED').actionRequiredBy()).toBeNull();
    expect(workflowFor('REJECTED').actionRequiredBy()).toBeNull();
  });

  it('addresses the logged-in customer as You when they owe the action', () => {
    currentUser.set({ role: 'CUSTOMER', fullName: 'Thabo Mokoena' } as AuthResponse);

    expect(workflowFor('DOCS_REQUIRED').actionRequiredBy()).toBe('You - Thabo Mokoena');
    expect(workflowFor('UNDER_REVIEW').actionRequiredBy()).toBe('Banker');
  });

  it('addresses the logged-in banker as You when they owe the action', () => {
    currentUser.set({ role: 'BANKER', fullName: 'Nadia Naidoo' } as AuthResponse);

    expect(workflowFor('UNDER_REVIEW').actionRequiredBy()).toBe('You - Nadia Naidoo');
    expect(workflowFor('DOCS_REQUIRED').actionRequiredBy()).toBe('Customer/Applicant');
  });

  it('maps each step state to a style and icon', () => {
    const workflow = workflowFor('SUBMITTED');
    expect(workflow.stepClass('complete')).toContain('bg-emerald-100');
    expect(workflow.stepClass('current')).toContain('bg-blue-600');
    expect(workflow.stepClass('upcoming')).toContain('bg-slate-100');
    expect(workflow.stepClass('skipped')).toContain('line-through');
    expect(workflow.stepIcon('complete')).toBe('check');
    expect(workflow.stepIcon('current')).toBe('schedule');
    expect(workflow.stepIcon('upcoming')).toBe('radio_button_unchecked');
    expect(workflow.stepIcon('skipped')).toBe('remove');
  });
});
