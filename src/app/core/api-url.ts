import { InjectionToken } from '@angular/core';

/**
 * Base URL for backend API calls.
 *
 * Defaults to '/api' so the app works behind the nginx reverse-proxy in Docker
 * and with the Angular dev-server proxy in local development.
 * Override by providing API_BASE_URL in app config if needed.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',
});
