import { API_BASE_URL } from '../api-url';
import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest, UserRole } from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_BASE_URL) + '/auth';
  private readonly storageKey = 'bank_portal_user';

  private userSignal = signal<AuthResponse | null>(this.loadStoredUser());

  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userSignal()?.token);
  readonly userRole = computed<UserRole | null>(() => this.userSignal()?.role ?? null);

  register(payload: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, payload)
      .pipe(tap((res) => this.handleAuthSuccess(res)));
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, payload)
      .pipe(tap((res) => this.handleAuthSuccess(res)));
  }

  logout(): void {
    localStorage.removeItem(this.storageKey);
    this.userSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.userSignal()?.token ?? null;
  }

  private handleAuthSuccess(response: AuthResponse): void {
    localStorage.setItem(this.storageKey, JSON.stringify(response));
    this.userSignal.set(response);

    if (response.role === 'BANKER') {
      this.router.navigate(['/banker/dashboard']);
    } else {
      this.router.navigate(['/customer/dashboard']);
    }
  }

  private loadStoredUser(): AuthResponse | null {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? (JSON.parse(raw) as AuthResponse) : null;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }
}
