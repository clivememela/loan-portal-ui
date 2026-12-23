import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule } from '@angular/material/dialog';
import { AdminUsersService, ManagedUser } from '../../core/services/admin-users';
import { CreateUserDialogService } from './create-user-dialog.service';
import { EditUserDialogService } from './edit-user-dialog.service';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatDialogModule],
  templateUrl: './user-management.html',
})
export class UserManagement {
  private readonly usersApi = inject(AdminUsersService);
  private readonly createDialog = inject(CreateUserDialogService);
  private readonly editDialog = inject(EditUserDialogService);
  users = signal<ManagedUser[]>([]);
  error = signal('');
  notice = signal('');

  constructor() {
    this.reload();
  }

  reload(): void {
    this.usersApi.list().subscribe({
      next: (items) => this.users.set(items),
      error: () => this.error.set('Unable to load accounts. Please sign in again or contact support.'),
    });
  }

  create(): void {
    this.notice.set('');
    this.error.set('');
    this.createDialog.open().subscribe((created: ManagedUser | undefined) => {
      if (created) {
        this.notice.set('Account created.');
        this.reload();
      }
    });
  }

  edit(user: ManagedUser): void {
    this.notice.set('');
    this.error.set('');
    this.editDialog.open(user).subscribe((updated: ManagedUser | undefined) => {
      if (updated) {
        this.notice.set('Account updated.');
        this.reload();
      }
    });
  }
}
