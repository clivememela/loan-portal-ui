import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { ManagedUser } from '../../core/services/admin-users';
import { EditUserDialog } from './edit-user-dialog';

@Injectable({ providedIn: 'root' })
export class EditUserDialogService {
  private readonly dialog = inject(MatDialog);

  open(user: ManagedUser): Observable<ManagedUser | undefined> {
    return this.dialog
      .open<EditUserDialog, ManagedUser, ManagedUser>(EditUserDialog, {
        width: 'min(560px, 95vw)',
        maxWidth: '95vw',
        data: user,
      })
      .afterClosed();
  }
}
