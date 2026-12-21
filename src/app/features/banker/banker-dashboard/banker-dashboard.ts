import { Component, inject, signal, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { LoanService } from '../../../core/services/loan';
import { AuthService } from '../../../core/services/auth';
import { LoanApplication } from '../../../core/models/loan.model';
import { LoanReviewDialog } from '../loan-review-dialog/loan-review-dialog';
import { ApplicationWorkflow } from '../../../shared/components/application-workflow/application-workflow';

@Component({
  selector: 'app-banker-dashboard',
  standalone: true,
  imports: [
    MatTableModule,
    MatButtonModule,
    MatChipsModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    CurrencyPipe,
    ApplicationWorkflow,
  ],
  templateUrl: './banker-dashboard.html',
})
export class BankerDashboard {
  private readonly loanService = inject(LoanService);
  private readonly dialog = inject(MatDialog);
  auth = inject(AuthService);

  applications = signal<LoanApplication[]>([]);
  searchQuery = signal('');
  statusFilter = signal('ALL');
  displayedColumns = ['appNumber', 'customer', 'amount', 'dti', 'status', 'actions'];

  filteredApplications = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();

    return this.applications().filter((app) => {
      const matchesStatus = status === 'ALL' || app.status === status;
      const matchesQuery =
        !query ||
        app.applicationNumber.toLowerCase().includes(query) ||
        app.customerName.toLowerCase().includes(query) ||
        app.loanType.toLowerCase().includes(query);

      return matchesStatus && matchesQuery;
    });
  });

  constructor() {
    this.loadAssigned();
  }

  loadAssigned(): void {
    this.loanService.getAssignedApplications().subscribe((data: LoanApplication[]) => {
      this.applications.set(data);
    });
  }

  calculateTotalInstallments(app: LoanApplication): number {
    return app.existingLoans?.reduce((sum, l) => sum + l.monthlyInstallment, 0) ?? 0;
  }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      SUBMITTED: 'bg-blue-100 text-blue-800',
      UNDER_REVIEW: 'bg-amber-100 text-amber-800',
      DOCS_REQUIRED: 'bg-purple-100 text-purple-800',
      APPROVED: 'bg-emerald-100 text-emerald-800',
      REJECTED: 'bg-red-100 text-red-800',
    };
    return map[status] ?? 'bg-slate-100 text-slate-800';
  }

  openReviewDialog(app: LoanApplication): void {
    const ref = this.dialog.open(LoanReviewDialog, { width: '650px', data: app });
    ref.afterClosed().subscribe((updated: boolean | undefined) => {
      if (updated) {
        this.loadAssigned();
      }
    });
  }
}
