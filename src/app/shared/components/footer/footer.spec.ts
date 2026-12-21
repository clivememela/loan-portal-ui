import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/services/auth';
import { Footer } from './footer';

it('shows the sign-in link only while signed out', () => {
  const isAuthenticated = signal(false);
  TestBed.configureTestingModule({
    imports: [Footer],
    providers: [provideRouter([]), { provide: AuthService, useValue: { isAuthenticated } }],
  });
  const fixture = TestBed.createComponent(Footer);
  const signIn = () => fixture.nativeElement.querySelector('a[href="/login"]');

  fixture.detectChanges();
  expect(signIn()).toBeTruthy();
  isAuthenticated.set(true);
  fixture.detectChanges();
  expect(signIn()).toBeNull();
  isAuthenticated.set(false);
  fixture.detectChanges();
  expect(signIn()).toBeTruthy();
});
