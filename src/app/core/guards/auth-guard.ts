import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';
import { UserRole } from '../models/auth.model';

export const authGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const expectedRole = route.data?.['role'] as UserRole | undefined;
  const actualRole = authService.userRole();

  if (expectedRole && actualRole !== expectedRole) {
    const destinations: Record<UserRole, string> = {
      CUSTOMER: '/customer/dashboard',
      BANKER: '/banker/dashboard',
      SUPER_USER: '/admin/users',
    };
    return router.createUrlTree([destinations[actualRole ?? 'CUSTOMER']]);
  }

  return true;
};
