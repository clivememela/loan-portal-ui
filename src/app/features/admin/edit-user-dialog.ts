import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AdminUsersService, ManagedUser, UserMutation } from '../../core/services/admin-users';

@Component({
  selector: 'app-edit-user-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>Edit account</h2>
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
          <mat-label>New password (leave blank to keep current)</mat-label>
          <input matInput type="password" formControlName="password" />
        </mat-form-field>
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancel</button>
      <button mat-raised-button color="primary" type="button" [disabled]="form.invalid || saving" (click)="save()">
        {{ saving ? 'Saving…' : 'Save changes' }}
      </button>
    </mat-dialog-actions>
  `,
})
export class EditUserDialog {
  private readonly fb = inject(FormBuilder);
  private readonly usersApi = inject(AdminUsersService);
  private readonly dialogRef = inject(MatDialogRef<EditUserDialog, ManagedUser>);
  readonly user = inject<ManagedUser>(MAT_DIALOG_DATA);
  error = '';
  saving = false;

  form = this.fb.nonNullable.group({
    fullName: [this.user.fullName, Validators.required],
    email: [this.user.email, [Validators.required, Validators.email]],
    role: [this.user.role as 'CUSTOMER' | 'BANKER', Validators.required],
    password: ['', Validators.minLength(8)],
  });

  save(): void {
    if (this.form.invalid || this.saving) return;
    this.saving = true;
    const value = this.form.getRawValue();
    const request: UserMutation = {
      fullName: value.fullName,
      email: value.email,
      role: value.role,
      ...(value.password ? { password: value.password } : {}),
    };
    this.usersApi.update(this.user.id, request).subscribe({
      next: (updated) => this.dialogRef.close(updated),
      error: (response) => {
        this.saving = false;
        this.error = response.status === 409 ? 'That email is already in use.' : 'Unable to save account. Check the form and try again.';
      },
    });
  }
}
