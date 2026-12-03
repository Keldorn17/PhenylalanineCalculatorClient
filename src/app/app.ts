import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from './auth/auth-service';
import { UserService } from './user/user-service';
import { Navigation } from './navigation/navigation';
import { DailyLimitDialog } from './daily-limit-dialog/daily-limit-dialog';
import { Footer } from './footer/footer';
import { CookieBanner } from './cookie-banner/cookie-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navigation, Footer, CookieBanner],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly translateService = inject(TranslateService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly title = signal('PheSimple');

  constructor() {
    this.translateService.addLangs(['en', 'hu']);

    const savedLang = typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null;
    const browserLang = this.translateService.getBrowserLang();
    const initialLang =
      savedLang && ['en', 'hu'].includes(savedLang)
        ? savedLang
        : browserLang && ['en', 'hu'].includes(browserLang)
          ? browserLang
          : 'en';

    this.translateService.use(initialLang);
  }

  public ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      return;
    }

    const returnUrl = this.authService.consumeReturnUrl();
    if (returnUrl) {
      void this.router.navigateByUrl(returnUrl);
    }

    const currentPath =
      returnUrl ?? (typeof window !== 'undefined' ? window.location.pathname : this.router.url);

    if (currentPath.startsWith('/terms-and-privacy')) {
      return;
    }

    const cachedUser = this.userService.currentUser();
    if (cachedUser) {
      this.openDailyLimitDialogIfMissing(cachedUser.dailyLimit);
      return;
    }

    this.userService.getUser().subscribe({
      next: (user): void => {
        this.openDailyLimitDialogIfMissing(user.dailyLimit);
      },
      error: (err: unknown): void => {
        console.error('[Auth] Failed to check user daily limit on startup:', err);
      },
    });
  }

  private openDailyLimitDialogIfMissing(dailyLimit: number | null): void {
    if (!dailyLimit) {
      this.dialog.open(DailyLimitDialog, {
        disableClose: true,
      });
    }
  }
}
