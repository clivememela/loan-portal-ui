import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  // Landing Page (triggered by clicking Titan Dynamix Loan Portal & icon)
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home/home/home').then((m) => m.Home),
  },

  // Public Auth Routes
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register/register').then((m) => m.Register),
  },

  // Customer Flow
  {
    path: 'customer',
    canActivate: [authGuard],
    data: { role: 'CUSTOMER' },
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/customer/customer-dashboard/customer-dashboard').then(
            (m) => m.CustomerDashboard,
          ),
      },
      {
        path: 'apply',
        loadComponent: () =>
          import('./features/customer/loan-form/loan-form').then((m) => m.LoanForm),
      },
    ],
  },

  // Banker Flow
  {
    path: 'banker',
    canActivate: [authGuard],
    data: { role: 'BANKER' },
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/banker/banker-dashboard/banker-dashboard').then(
            (m) => m.BankerDashboard,
          ),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
