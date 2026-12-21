import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from './auth';
import { NotificationService } from './notification';
import { API_BASE_URL } from '../api-url';
import { LoanReviewDialog } from '../../features/banker/loan-review-dialog/loan-review-dialog';

describe('Notifications', () => {
  const email = 'customer@example.com';
  const cache = 'nexus_unactioned_notifs_' + email;
  const user = signal<{ email: string; token: string } | null>(null);
  const unread = '/api/notifications/unread';
  const item = {
    id: 2,
    loanApplicationId: 7,
    applicationNumber: 'A',
    message: 'Update',
    isRead: false,
    createdAt: '2026-01-01',
  };
  const navigate = vi.fn(),
    open = vi.fn();
  let http: HttpTestingController;
  let service: NotificationService;
  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
        { provide: AuthService, useValue: { currentUser: user } },
        { provide: Router, useValue: { navigate } },
        { provide: MatDialog, useValue: { open } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(NotificationService);
    user.set({ email, token: 'test' });
  });
  afterEach(() => {
    user.set(null);
    TestBed.tick();
    localStorage.removeItem(cache);
    http.verify();
  });
  it('restores cached alerts and removes confirmed items from storage', () => {
    localStorage.setItem(cache, JSON.stringify([item]));
    TestBed.tick();
    expect(service.unreadCount()).toBe(1);
    http.expectOne(unread).flush([item]);
    service.confirmCustomerRead(item);
    http.expectOne({ method: 'PATCH', url: '/api/notifications/2/confirm-read' }).flush(null);
    expect(service.unreadCount()).toBe(0);
    expect(localStorage.getItem(cache)).toBe('[]');
    expect(navigate).toHaveBeenCalledWith(['/customer/dashboard']);
  });
  it('recovers from invalid cache and a failed poll, then stops on logout', () => {
    localStorage.setItem(cache, '{');
    TestBed.tick();
    http.expectOne(unread).flush(null, { status: 503, statusText: 'Unavailable' });
    service.refreshNow();
    http.expectOne(unread).flush([item]);
    expect(service.notifications()).toEqual([item]);
    user.set(null);
    TestBed.tick();
    service.refreshNow();
    http.expectNone(unread);
    expect(service.unreadCount()).toBe(0);
  });
  it('opens only the assigned loan and refreshes after an update', () => {
    TestBed.tick();
    http.expectOne(unread).flush([item]);
    service.openLoanForBanker(item);
    http.expectOne('/api/loans/assigned').flush([{ id: 1 }]);
    expect(open).not.toHaveBeenCalled();
    open.mockReturnValue({ afterClosed: () => of(true) });
    service.openLoanForBanker(item);
    http.expectOne('/api/loans/assigned').flush([{ id: 1 }, { id: 7 }]);
    expect(open).toHaveBeenCalledWith(
      LoanReviewDialog,
      expect.objectContaining({ data: { id: 7 } }),
    );
    http.expectOne(unread).flush([]);
    expect(service.unreadCount()).toBe(0);
  });
});
