import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminUsersService, ManagedUser, UserMutation } from '../../core/services/admin-users';

@Component({
  selector: 'app-create-user-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Create account</h2>
    <mat-dialog-content>
      @if (error) { <p role="alert" class="text-red-700 mb-3">{{ error }}</p> }
      <form [formGroup]="form" class="grid grid-cols-1 gap-2">
        <mat-form-field appearance="outline">
          <mat-label>Full name</mat-label>
          <input matInput formControlName="fullName" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Email</mat-label>
          <input matInput type="email" formControlName="email" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Account role</mat-label>
          <mat-select formControlName="role">
            <mat-option value="CUSTOMER">Customer</mat-option>
            <mat-option value="BANKER">Banker</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Password (minimum 8 characters)</mat-label>
          <input matInput type="password" formControlName="password" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" type="button" [disabled]="form.invalid || saving" (click)="save()">
        {{ saving ? 'Creating…' : 'Create account' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class CreateUserDialog {
  private readonly fb = inject(FormBuilder);
  private readonly usersApi = inject(AdminUsersService);
  private readonly dialogRef = inject(MatDialogRef<CreateUserDialog, ManagedUser>);
  error = '';
  saving = false;

  form = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    role: ['CUSTOMER' as 'CUSTOMER' | 'BANKER', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  save(): void {
    if (this.form.invalid || this.saving) return;
    this.saving = true;
    const value = this.form.getRawValue();
    const request: UserMutation = {
      fullName: value.fullName,
      email: value.email,
      role: value.role,
      password: value.password,
    };
    this.usersApi.create(request).subscribe({
      next: (created) => this.dialogRef.close(created),
      error: (response) => {
        this.saving = false;
        this.error = response.status === 409 ? 'That email is already in use.' : 'Unable to create account. Check the form and try again.';
      },
    });
  }
}
