import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';

export const COOKIE_CONSENT_STORAGE_KEY = 'cookie_consent_accepted';

@Component({
  selector: 'cookie-banner',
  imports: [RouterLink, MatButtonModule, MatIconModule, TranslatePipe],
  templateUrl: './cookie-banner.html',
  styleUrl: './cookie-banner.scss',
})
export class CookieBanner {
  protected readonly isVisible = signal(!this.hasAccepted());

  protected accept(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'true');
      }
    } catch {
      // Ignore storage errors.
    }
    this.isVisible.set(false);
  }

  private hasAccepted(): boolean {
    try {
      if (typeof localStorage === 'undefined') {
        return false;
      }
      return localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
