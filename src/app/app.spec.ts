import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('reflects the initial theme and remembers both navbar selections', () => {
    const root = document.documentElement;
    const initialTheme = root.dataset['theme'];
    const savedTheme = localStorage.getItem('loan-portal-theme');
    try {
      root.dataset['theme'] = 'dark';
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const toggle: HTMLButtonElement = fixture.nativeElement.querySelector(
        '[aria-label="Dark mode"]',
      );
      expect(toggle.getAttribute('aria-pressed')).toBe('true');
      for (const theme of ['light', 'dark']) {
        toggle.click();
        fixture.detectChanges();
        expect(root.dataset['theme']).toBe(theme);
        expect(localStorage.getItem('loan-portal-theme')).toBe(theme);
        expect(toggle.getAttribute('aria-pressed')).toBe(String(theme === 'dark'));
      }
    } finally {
      if (initialTheme === undefined) delete root.dataset['theme'];
      else root.dataset['theme'] = initialTheme;
      if (savedTheme === null) localStorage.removeItem('loan-portal-theme');
      else localStorage.setItem('loan-portal-theme', savedTheme);
    }
  });

  it('should render the bank portal navbar title', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Titan Dynamix Portal');
  });
});
