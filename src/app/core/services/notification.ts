import { API_BASE_URL } from '../api-url';
import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { Subscription, EMPTY, interval, startWith, switchMap, catchError } from 'rxjs';
import { AuthService } from './auth';
import { LoanService } from './loan';
import { LoanReviewDialog } from '../../features/banker/loan-review-dialog/loan-review-dialog';

export interface AppNotification {
  id: number;
  loanApplicationId: number;
  applicationNumber: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly loanService = inject(LoanService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_BASE_URL) + '/notifications';
  private readonly cachePrefix = 'nexus_unactioned_notifs_';

  private pollSub: Subscription | null = null;
  private notificationsSignal = signal<AppNotification[]>([]);

  readonly notifications = this.notificationsSignal.asReadonly();
  readonly unreadCount = computed(() => this.notificationsSignal().length);

  constructor() {
    effect(() => {
      const user = this.auth.currentUser();
      if (user?.token && user.role !== 'SUPER_USER') {
        this.notificationsSignal.set(this.loadCache(user.email));
        this.startPolling(user.email);
      } else {
        this.stopPolling();
        this.notificationsSignal.set([]);
      }
    });
  }

  refreshNow(): void {
    const email = this.auth.currentUser()?.email;
    if (!email) return;

    this.http.get<AppNotification[]>(`${this.apiUrl}/unread`).subscribe({
      next: (data) => this.syncNotifications(email, data),
    });
  }

  confirmCustomerRead(notification: AppNotification): void {
    const email = this.auth.currentUser()?.email;
    this.http.patch<void>(`${this.apiUrl}/${notification.id}/confirm-read`, {}).subscribe({
      next: () => {
        const remaining = this.notificationsSignal().filter((n) => n.id !== notification.id);
        if (email) {
          this.syncNotifications(email, remaining);
        } else {
          this.notificationsSignal.set(remaining);
        }
        void this.router.navigate(['/customer/dashboard']);
      },
    });
  }

  // Navigates to Banker Dashboard AND opens the exact LoanReviewDialog for that notification
  openLoanForBanker(notification: AppNotification): void {
    void this.router.navigate(['/banker/dashboard']);

    this.loanService.getAssignedApplications().subscribe({
      next: (apps) => {
        const target = apps.find((a) => a.id === notification.loanApplicationId);
        if (target) {
          const ref = this.dialog.open(LoanReviewDialog, { width: '650px', data: target });
          ref.afterClosed().subscribe((updated: boolean | undefined) => {
            if (updated) {
              this.refreshNow();
            }
          });
        }
      },
    });
  }

  private startPolling(email: string): void {
    this.stopPolling();
    this.pollSub = interval(8000)
      .pipe(
        startWith(0),
        switchMap(() =>
          this.http.get<AppNotification[]>(`${this.apiUrl}/unread`).pipe(catchError(() => EMPTY)),
        ),
      )
      .subscribe({
        next: (data) => this.syncNotifications(email, data),
      });
  }

  private stopPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }

  private syncNotifications(email: string, list: AppNotification[]): void {
    this.notificationsSignal.set(list);
    localStorage.setItem(this.cachePrefix + email, JSON.stringify(list));
  }

  private loadCache(email: string): AppNotification[] {
    try {
      const raw = localStorage.getItem(this.cachePrefix + email);
      return raw ? (JSON.parse(raw) as AppNotification[]) : [];
    } catch {
      return [];
    }
  }
}
