import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { OverlayModule, ConnectedPosition } from '@angular/cdk/overlay';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../auth/auth-service';
import { ThemeService } from '../theme/theme-service';
import { Language, LanguageOption } from './user-settings-types';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { UserService } from '../user/user-service';
import { DailyLimitDialog } from '../daily-limit-dialog/daily-limit-dialog';

@Component({
  selector: 'user-settings',
  imports: [OverlayModule, MatButtonModule, MatIconModule, MatDividerModule, TranslatePipe],
  templateUrl: './user-settings.html',
  styleUrl: './user-settings.scss',
})
export class UserSettings {
  private readonly translateService = inject(TranslateService);
  private readonly themeService = inject(ThemeService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly isLoggedIn = this.authService.isAuthenticated;
  protected readonly userResponse = this.userService.currentUser;
  protected readonly displayName = computed(
    () => this.authService.displayName() ?? this.userResponse()?.username ?? '',
  );
  protected readonly isDark = this.themeService.isDark;
  protected readonly currentLang = this.translateService.currentLang;

  protected readonly isOpen = signal(false);
  protected readonly currentView = signal<'main' | 'language'>('main');
  protected readonly isUserSettingsExpanded = signal(false);

  protected readonly languages: LanguageOption[] = [
    { code: 'en', label: 'language.english' },
    { code: 'hu', label: 'language.hungarian' },
  ];

  protected readonly positions: ConnectedPosition[] = [
    {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 8,
    },
    {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: -8,
    },
  ];

  protected signIn(): void {
    this.authService.login();
  }

  protected toggleMenu(): void {
    this.isOpen.update((open) => !open);
    if (this.isOpen() && this.isLoggedIn() && !this.userResponse()) {
      this.userService.getUser().subscribe({
        error: (err: unknown) => {
          console.error('[UserSettings] Failed to load user profile:', err);
        },
      });
    }
    if (!this.isOpen()) {
      this.currentView.set('main');
      this.isUserSettingsExpanded.set(false);
    }
  }

  protected closeMenu(): void {
    this.isOpen.set(false);
    this.currentView.set('main');
    this.isUserSettingsExpanded.set(false);
  }

  protected toggleUserSettings(): void {
    this.isUserSettingsExpanded.update((expanded) => !expanded);
  }

  protected openLanguageView(): void {
    this.currentView.set('language');
  }

  protected backToMainView(): void {
    this.currentView.set('main');
  }

  protected toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  protected setLanguage(lang: Language): void {
    this.translateService.use(lang);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('lang', lang);
    }
  }

  protected manageAccount(): void {
    this.closeMenu();
    this.authService.openAccountConsole();
  }

  protected changeDailyLimit(): void {
    this.closeMenu();
    this.userService.getUser().subscribe((response) => {
      const dailyLimit = response.dailyLimit;
      this.dialog.open(DailyLimitDialog, {
        data: {
          dailyLimit: dailyLimit,
          descriptionTranslationKey: 'dailyLimitDialog.changeDescription',
        },
      });
    });
  }

  protected onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeMenu();
    }
  }

  protected logout(): void {
    this.closeMenu();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.authService.logout();
  }

  protected deactivate(): void {
    this.closeMenu();

    this.dialog
      .open(ConfirmDialog, {
        data: {
          titleTranslateKey: 'settings.user.deactivateTitle',
          detailsTranslateKey: 'settings.user.deactivateDetails',
          confirmTranslateKey: 'settings.user.delete',
          confirmClass: 'warn',
        },
      })
      .afterClosed()
      .subscribe((confirm) => {
        if (!confirm) {
          return;
        }

        this.authService
          .deleteAccount()
          .subscribe(() => this.router.navigate(['/'], { onSameUrlNavigation: 'reload' }));
      });
  }
}
