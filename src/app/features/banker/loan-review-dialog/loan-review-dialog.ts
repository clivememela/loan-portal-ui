import { Component, inject, signal, computed } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { CurrencyPipe, DecimalPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LoanApplication, ApplicationStatus, LoanDocument } from '../../../core/models/loan.model';
import { LoanService } from '../../../core/services/loan';
import { NotificationService } from '../../../core/services/notification';

@Component({
  selector: 'app-loan-review-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DecimalPipe,
    DatePipe,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
  ],
  templateUrl: './loan-review-dialog.html',
})
export class LoanReviewDialog {
  readonly data = inject<LoanApplication>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<LoanReviewDialog>);
  private readonly fb = inject(FormBuilder);
  private readonly loanService = inject(LoanService);
  private readonly notifService = inject(NotificationService);
  private readonly snackBar = inject(MatSnackBar);

  documents = signal<LoanDocument[]>([]);
  viewedDocIds = signal<Set<number>>(new Set());
  saving = signal(false);
  hasUnverifiedDocs = computed(() => this.documents().some((d) => !d.verified));
  isRejected = this.data.status === 'REJECTED';

  decisionForm = this.fb.group({
    status: [this.data.status as ApplicationStatus, Validators.required],
    remarks: [this.data.bankerRemarks ?? '', Validators.required],
  });

  constructor() {
    this.loadDocuments();
  }

  loadDocuments(): void {
    this.loanService.getLoanDocuments(this.data.id).subscribe((docs) => this.documents.set(docs));
  }

  hasViewed(docId: number): boolean {
    return this.viewedDocIds().has(docId);
  }

  viewDocument(doc: LoanDocument): void {
    this.loanService.downloadDocumentBlob(doc.id).subscribe((blob) => {
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');

      this.viewedDocIds.update((current) => {
        const next = new Set(current);
        next.add(doc.id);
        return next;
      });
    });
  }

  toggleVerify(doc: LoanDocument, verified: boolean): void {
    if (!this.hasViewed(doc.id)) return;

    this.loanService.verifyDocument(doc.id, verified).subscribe((updated) => {
      this.documents.update((list) => list.map((d) => (d.id === updated.id ? updated : d)));
      this.snackBar.open(
        verified ? `"${doc.fileName}" marked as verified.` : `"${doc.fileName}" unverified.`,
        'Close',
        { duration: 2500 },
      );
    });
  }

  get dtiPercentage(): number {
    if (!this.data.monthlyIncome || this.data.monthlyIncome <= 0) return 0;
    return (this.data.totalExistingMonthlyDebt / this.data.monthlyIncome) * 100;
  }

  saveDecision(): void {
    if (this.decisionForm.invalid || this.saving()) return;

    const payload = {
      status: this.decisionForm.value.status!,
      remarks: this.decisionForm.value.remarks!,
    };

    this.saving.set(true);
    this.loanService.updateStatus(this.data.id, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifService.refreshNow();
        this.snackBar.open('Application workflow updated!', 'Close', { duration: 3000 });
        this.dialogRef.close(true);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        const message =
          error.status === 409
            ? 'This application cannot move to the selected status from its current state. Close and reopen it to refresh.'
            : 'Unable to save the workflow decision. Please try again.';
        this.snackBar.open(message, 'Close', { duration: 6000 });
      },
    });
  }
}
