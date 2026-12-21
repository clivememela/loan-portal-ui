import { HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { API_BASE_URL } from './core/api-url';
import { authGuard } from './core/guards/auth-guard';
import { AuthService } from './core/services/auth';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';

describe('Portal access', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => {
    localStorage.removeItem('bank_portal_user');
    http.verify();
  });

  it('resolves the lazy screens for each portal path', async () => {
    const screens = Object.fromEntries(
      await Promise.all(
        routes
          .flatMap((r) => r.children?.map((c) => ({ ...c, path: r.path + '/' + c.path })) ?? [r])
          .filter((r) => r.loadComponent)
          .map(async (r) => [r.path, await r.loadComponent!()]),
      ),
    );
    expect(screens).toMatchObject({
      '': expect.any(Function),
      login: Login,
      register: Register,
      'customer/apply': expect.any(Function),
      'customer/dashboard': expect.any(Function),
      'banker/dashboard': expect.any(Function),
    });
  });

  it.each([
    [null, 'BANKER', '/login'],
    ['BANKER', 'CUSTOMER', '/banker/dashboard'],
    ['CUSTOMER', 'BANKER', '/customer/dashboard'],
    ['CUSTOMER', 'CUSTOMER', 'allowed'],
  ])('checks %s access to %s', (role, expected, path) => {
    if (role) localStorage.setItem('bank_portal_user', JSON.stringify({ role, token: 'test' }));
    const state = TestBed.inject(Router).routerState.snapshot;
    state.root.data = { role: expected };
    const result = TestBed.runInInjectionContext(() => authGuard(state.root, state));
    expect(result === true ? 'allowed' : String(result)).toBe(path);
  });

  it('clears an expired session after an unauthorized response', () => {
    localStorage.setItem('bank_portal_user', JSON.stringify({ token: 'test' }));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const error = vi.fn();
    TestBed.inject(HttpClient).get('/api/private').subscribe({ error });
    const req = http.expectOne('/api/private');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test');
    req.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(error).toHaveBeenCalledOnce();
    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('discards malformed storage and reports invalid credentials', () => {
    localStorage.setItem('bank_portal_user', '{');
    const page = TestBed.createComponent(Login).componentInstance;
    expect(localStorage.getItem('bank_portal_user')).toBeNull();
    page.onSubmit();
    http.expectNone('/api/auth/login');
    page.loginForm.setValue({ email: 'test@example.com', password: 'invalid' });
    page.onSubmit();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(null, { status: 400, statusText: 'Invalid' });
    expect(page.errorMessage()).toContain('Invalid');
    expect(page.isLoading()).toBe(false);
  });

  it.each([
    [409, 'already exists'],
    [500, 'Registration failed'],
  ] as const)('reports registration error %i', (status, message) => {
    const page = TestBed.createComponent(Register).componentInstance;
    page.onSubmit();
    http.expectNone('/api/auth/register');
    page.registerForm.patchValue({
      fullName: 'Test Person',
      email: 'test@example.com',
      password: 'abcdefgh',
    });
    page.onSubmit();
    const request = http.expectOne('/api/auth/register');
    expect(request.request.body.role).toBe('CUSTOMER');
    request.flush(null, { status, statusText: 'Failed' });
    expect(page.errorMessage()).toContain(message);
    expect(page.isLoading()).toBe(false);
  });
});
