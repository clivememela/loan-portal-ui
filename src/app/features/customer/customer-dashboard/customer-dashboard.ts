import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LoanService } from '../../../core/services/loan';
import { NotificationService } from '../../../core/services/notification';
import { LoanApplication } from '../../../core/models/loan.model';
import { ApplicationWorkflow } from '../../../shared/components/application-workflow/application-workflow';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    CurrencyPipe,
    DatePipe,
    TitleCasePipe,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    ApplicationWorkflow,
  ],
  templateUrl: './customer-dashboard.html',
})
export class CustomerDashboard {
  private readonly loanService = inject(LoanService);
  private readonly notifService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);

  applications = signal<LoanApplication[]>([]);
  selectedFiles = signal<Record<number, File[]>>({});
  customerRemarks = signal<Record<number, string>>({});
  remarkDrafts = signal<Record<number, string>>({});
  uploadingLoanId = signal<number | null>(null);
  remarkSubmittingId = signal<number | null>(null);

  private readonly allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/tiff'];

  constructor() {
    this.loadApplications();
  }

  loadApplications(): void {
    this.loanService.getMyApplications().subscribe((data) => this.applications.set(data));
  }

  onFilesSelected(loanId: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    const files = Array.from(input.files);
    const invalid = files.find((f) => !this.allowedTypes.includes(f.type));
    if (invalid) {
      this.snackBar.open(
        `Invalid file "${invalid.name}". Only PDF, PNG, JPEG, and TIFF files are accepted.`,
        'Dismiss',
        { duration: 5000 },
      );
      input.value = '';
      return;
    }

    this.selectedFiles.update((current) => ({ ...current, [loanId]: files }));
  }

  onRemarksInput(loanId: number, event: Event): void {
    const remarks = (event.target as HTMLTextAreaElement).value;
    this.customerRemarks.update((current) => ({ ...current, [loanId]: remarks }));
  }

  onRemarkDraftInput(loanId: number, event: Event): void {
    const remarks = (event.target as HTMLTextAreaElement).value;
    this.remarkDrafts.update((current) => ({ ...current, [loanId]: remarks }));
  }

  canAddRemark(loanId: number): boolean {
    return !!this.remarkDrafts()[loanId]?.trim() && this.remarkSubmittingId() !== loanId;
  }

  addRemark(loanId: number): void {
    const remarks = this.remarkDrafts()[loanId]?.trim();
    if (!remarks) return;

    this.remarkSubmittingId.set(loanId);
    this.loanService.addCustomerRemark(loanId, remarks).subscribe({
      next: () => {
        this.remarkSubmittingId.set(null);
        this.remarkDrafts.update((current) => {
          const copy = { ...current };
          delete copy[loanId];
          return copy;
        });
        this.notifService.refreshNow();
        this.snackBar.open('Remark added successfully.', 'Close', { duration: 3000 });
        this.loadApplications();
      },
      error: () => {
        this.remarkSubmittingId.set(null);
      },
    });
  }

  resubmitDocuments(loanId: number): void {
    const files = this.selectedFiles()[loanId];
    const remarks = this.customerRemarks()[loanId]?.trim();
    if (!files?.length || !remarks) return;

    this.uploadingLoanId.set(loanId);
    this.loanService.uploadAndResubmitDocuments(loanId, files, remarks).subscribe({
      next: () => {
        this.uploadingLoanId.set(null);
        this.selectedFiles.update((current) => {
          const copy = { ...current };
          delete copy[loanId];
          return copy;
        });
        this.customerRemarks.update((current) => {
          const copy = { ...current };
          delete copy[loanId];
          return copy;
        });
        this.notifService.refreshNow();
        this.snackBar.open('Documents uploaded and application resubmitted!', 'Close', {
          duration: 4000,
        });
        this.loadApplications();
      },
      error: () => {
        this.uploadingLoanId.set(null);
      },
    });
  }

  getBadgeClass(status: string): string {
    const map: Record<string, string> = {
      SUBMITTED: 'bg-blue-100 text-blue-800',
      UNDER_REVIEW: 'bg-amber-100 text-amber-800',
      DOCS_REQUIRED: 'bg-purple-100 text-purple-800',
      APPROVED: 'bg-emerald-100 text-emerald-800',
      REJECTED: 'bg-red-100 text-red-800',
    };
    return map[status] ?? 'bg-slate-100 text-slate-800';
  }

  getBorderClass(status: string): string {
    const map: Record<string, string> = {
      APPROVED: 'border-emerald-500',
      REJECTED: 'border-red-500',
      UNDER_REVIEW: 'border-amber-500',
      DOCS_REQUIRED: 'border-purple-500',
    };
    return map[status] ?? 'border-blue-500';
  }
}
