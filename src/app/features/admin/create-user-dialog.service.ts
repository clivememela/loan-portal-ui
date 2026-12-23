import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { ManagedUser } from '../../core/services/admin-users';
import { CreateUserDialog } from './create-user-dialog';

@Injectable({ providedIn: 'root' })
export class CreateUserDialogService {
  private readonly dialog = inject(MatDialog);

  open(): Observable<ManagedUser | undefined> {
    return this.dialog
      .open<CreateUserDialog, void, ManagedUser>(CreateUserDialog, {
        width: 'min(560px, 95vw)',
        maxWidth: '95vw',
      })
      .afterClosed();
  }
}
