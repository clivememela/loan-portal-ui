import { Component, inject } from '@angular/core';
import {
  NonNullableFormBuilder,
  FormArray,
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { Router } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LoanService } from '../../../core/services/loan';
import { NotificationService } from '../../../core/services/notification';
import { LoanRequest } from '../../../core/models/loan.model';

interface ExistingLoanForm {
  lenderName: FormControl<string>;
  loanType: FormControl<string>;
  outstandingBalance: FormControl<number>;
  monthlyInstallment: FormControl<number>;
}

@Component({
  selector: 'app-loan-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
  ],
  templateUrl: './loan-form.html',
})
export class LoanForm {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly loanService = inject(LoanService);
  private readonly notifService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  loanForm = this.fb.group({
    idNumber: ['', Validators.required],
    phoneNumber: ['', Validators.required],
    employmentStatus: ['PERMANENT', Validators.required],
    employerName: ['', Validators.required],
    monthlyIncome: [0, [Validators.required, Validators.min(1000)]],
    loanType: ['PERSONAL_LOAN', Validators.required],
    requestedAmount: [0, [Validators.required, Validators.min(5000)]],
    tenureMonths: [24, [Validators.required, Validators.min(6)]],
    existingLoans: this.fb.array<FormGroup<ExistingLoanForm>>([]),
  });

  get existingLoans(): FormArray<FormGroup<ExistingLoanForm>> {
    return this.loanForm.controls.existingLoans;
  }

  addExistingLoan(): void {
    this.existingLoans.push(
      this.fb.group<ExistingLoanForm>({
        lenderName: this.fb.control('', Validators.required),
        loanType: this.fb.control('', Validators.required),
        outstandingBalance: this.fb.control(0, [Validators.required, Validators.min(0)]),
        monthlyInstallment: this.fb.control(0, [Validators.required, Validators.min(0)]),
      }),
    );
  }

  removeExistingLoan(index: number): void {
    this.existingLoans.removeAt(index);
  }

  onSubmit(): void {
    if (this.loanForm.invalid) return;

    const payload: LoanRequest = this.loanForm.getRawValue();
    this.loanService.submitLoan(payload).subscribe({
      next: () => {
        this.notifService.refreshNow();
        this.snackBar.open('Loan application submitted successfully!', 'Close', { duration: 3000 });
        void this.router.navigate(['/customer/dashboard']);
      },
    });
  }
}
