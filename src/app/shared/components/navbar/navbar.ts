import { Component, DOCUMENT, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../../core/services/auth';
import { NotificationService } from '../../../core/services/notification';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    DatePipe,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatBadgeModule,
    MatMenuModule,
  ],
  templateUrl: './navbar.html',
})
export class Navbar {
  auth = inject(AuthService);
  notifService = inject(NotificationService);
  private readonly root = inject(DOCUMENT).documentElement;
  readonly darkMode = signal(this.root.dataset['theme'] === 'dark');

  toggleTheme(): void {
    const theme = this.darkMode() ? 'light' : 'dark';
    this.root.dataset['theme'] = theme;
    this.darkMode.set(theme === 'dark');
    try {
      localStorage.setItem('loan-portal-theme', theme);
    } catch {
      // The current tab can still switch themes without persistent storage.
    }
  }
}
