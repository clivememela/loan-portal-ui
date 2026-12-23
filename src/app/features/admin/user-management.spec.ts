import { describe, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AdminUsersService, ManagedUser } from '../../core/services/admin-users';
import { UserManagement } from './user-management';
import { EditUserDialogService } from './edit-user-dialog.service';
import { CreateUserDialogService } from './create-user-dialog.service';

describe('UserManagement', () => {
  it('opens the create modal from the Create account button and refreshes after it closes', async () => {
    const created: ManagedUser = {
      id: 13,
      fullName: 'New Customer',
      email: 'new@example.com',
      role: 'CUSTOMER',
    };
    const api = { list: vi.fn().mockReturnValue(of([])) };
    const openCreate = vi.fn(() => of(created));

    await TestBed.configureTestingModule({
      imports: [UserManagement],
      providers: [
        { provide: AdminUsersService, useValue: api },
        { provide: CreateUserDialogService, useValue: { open: openCreate } },
        { provide: EditUserDialogService, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(UserManagement);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const button = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'))
      .find((item) => item.textContent?.trim() === 'Create account');
    expect(button).toBeDefined();
    button?.click();
    fixture.detectChanges();

    expect(openCreate).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.notice()).toBe('Account created.');
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it('opens the edit modal for the selected user and refreshes after it closes', async () => {
    const user: ManagedUser = {
      id: 12,
      fullName: 'Customer Name',
      email: 'customer@example.com',
      role: 'CUSTOMER',
    };
    const api = {
      list: vi.fn().mockReturnValue(of([user])),
      create: vi.fn(),
      update: vi.fn(),
    };
    const open = vi.fn(() => of({ ...user, fullName: 'Updated Name' }));

    await TestBed.configureTestingModule({
      imports: [UserManagement],
      providers: [
        { provide: AdminUsersService, useValue: api },
        { provide: EditUserDialogService, useValue: { open } },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<UserManagement> = TestBed.createComponent(UserManagement);
    const root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(root.querySelectorAll('button'));
    const editButton = buttons.find((button) => button.textContent?.trim() === 'Edit');
    expect(editButton).toBeDefined();
    if (!editButton) throw new Error('Edit button not rendered');
    editButton.click();
    fixture.detectChanges();

    expect(open).toHaveBeenCalledWith(user);
    expect(fixture.componentInstance.notice()).toBe('Account updated.');
    expect(api.list).toHaveBeenCalledTimes(2);
  });
});
