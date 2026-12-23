import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth';
import { AuthResponse } from '../models/auth.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let routerSpy: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    localStorage.clear();
    routerSpy = { navigate: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should keep customers signed out and redirect to login after registration', () => {
    const mockAuth: AuthResponse = {
      token: 'fake-jwt-token',
      email: 'thabo@nexus.co.za',
      fullName: 'Thabo Mokoena',
      role: 'CUSTOMER',
    };

    service
      .register({
        fullName: 'Thabo Mokoena',
        email: 'thabo@nexus.co.za',
        password: 'Password123',
        role: 'CUSTOMER',
      })
      .subscribe();

    const req = httpMock.expectOne('/api/auth/register');
    expect(req.request.method).toBe('POST');
    req.flush(mockAuth);

    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem('bank_portal_user')).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should store JWT, update signals, and open the banker dashboard on login', () => {
    const mockAuth: AuthResponse = {
      token: 'fake-jwt-token',
      email: 'banker@nexus.co.za',
      fullName: 'Sarah Khumalo',
      role: 'BANKER',
    };

    service.login({ email: 'banker@nexus.co.za', password: 'Password123' }).subscribe();

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush(mockAuth);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.userRole()).toBe('BANKER');
    expect(service.getToken()).toBe('fake-jwt-token');
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/banker/dashboard']);
  });

  it('should clear storage and redirect to /login on logout', () => {
    localStorage.setItem('bank_portal_user', JSON.stringify({ token: 'abc', role: 'CUSTOMER' }));
    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });
});
