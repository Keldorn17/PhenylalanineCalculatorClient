import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { LoginResponse, OidcSecurityService } from 'angular-auth-oidc-client';
import { Observable, catchError, map, of, switchMap, take, tap } from 'rxjs';
import { getKeycloakAccountConsoleUrl } from '../config/app-config';
import { UserService } from '../user/user-service';

const RETURN_URL_STORAGE_KEY = 'phe_auth_return_url';

interface IdTokenClaims {
  given_name?: string;
  family_name?: string;
  name?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly oidcSecurityService = inject(OidcSecurityService);
  private readonly userService = inject(UserService);
  private readonly translateService = inject(TranslateService);
  private readonly idTokenClaimsSignal = signal<IdTokenClaims | null>(null);

  public readonly isAuthenticated: Signal<boolean> = computed(
    () => this.oidcSecurityService.authenticated().isAuthenticated,
  );

  public readonly displayName: Signal<string | null> = computed(() => {
    const claims = this.idTokenClaimsSignal();
    if (!claims) {
      return null;
    }

    const firstName = claims.given_name?.trim() ?? '';
    const lastName = claims.family_name?.trim() ?? '';
    const fullName = [firstName, lastName].filter(Boolean).join(' ');
    if (fullName) {
      return fullName;
    }

    const fallbackName = claims.name?.trim();
    return fallbackName || null;
  });

  public initialize(): Observable<boolean> {
    return this.oidcSecurityService.checkAuth().pipe(
      switchMap((loginResponse) => {
        if (!loginResponse.isAuthenticated) {
          this.idTokenClaimsSignal.set(null);
          this.userService.clearUser();
          return of(false);
        }

        return this.loadIdTokenClaims().pipe(
          switchMap(() =>
            this.userService.getUser().pipe(
              map(() => true),
              catchError((err: unknown) => {
                console.error('[Auth] Failed to fetch user profile during startup:', err);
                return of(true);
              }),
            ),
          ),
        );
      }),
      catchError((err: unknown) => {
        console.warn('[Auth] OIDC startup check failed:', err);
        this.idTokenClaimsSignal.set(null);
        this.userService.clearUser();
        return of(false);
      }),
    );
  }

  public login(returnUrl?: string): void {
    this.saveReturnUrl(returnUrl);
    this.oidcSecurityService.authorize(undefined, {
      customParams: this.buildAuthParams(),
    });
  }

  public register(): void {
    this.clearReturnUrl();
    this.oidcSecurityService.authorize(undefined, {
      customParams: this.buildAuthParams({ prompt: 'create' }),
    });
  }

  public logout(): void {
    this.clearReturnUrl();
    this.idTokenClaimsSignal.set(null);
    this.userService.clearUser();
    this.oidcSecurityService.logoffAndRevokeTokens().subscribe({
      error: (err: unknown) => {
        console.warn('[Auth] OIDC logout request failed, clearing local session:', err);
        this.clearLocalSession();
      },
    });
  }

  public deleteAccount(): Observable<void> {
    return this.userService.deleteUser().pipe(
      tap(() => {
        this.clearLocalSession();
      }),
    );
  }

  public clearLocalSession(): void {
    this.clearReturnUrl();
    this.idTokenClaimsSignal.set(null);
    this.userService.clearUser();
    this.oidcSecurityService.logoffLocal();
  }

  public getAccessToken(): Observable<string> {
    return this.oidcSecurityService.getAccessToken();
  }

  public refreshSession(): Observable<LoginResponse> {
    return this.oidcSecurityService.forceRefreshSession().pipe(
      switchMap((loginResponse) => {
        if (!loginResponse.isAuthenticated) {
          this.idTokenClaimsSignal.set(null);
          return of(loginResponse);
        }

        return this.loadIdTokenClaims().pipe(map(() => loginResponse));
      }),
    );
  }

  public getAccountConsoleUrl(): string {
    const referrerUri = typeof window !== 'undefined' ? window.location.href : undefined;
    return getKeycloakAccountConsoleUrl(referrerUri);
  }

  public openAccountConsole(): void {
    if (typeof window !== 'undefined') {
      window.location.assign(this.getAccountConsoleUrl());
    }
  }

  public consumeReturnUrl(): string | null {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }

    const stored = sessionStorage.getItem(RETURN_URL_STORAGE_KEY);
    sessionStorage.removeItem(RETURN_URL_STORAGE_KEY);

    if (!stored || !stored.startsWith('/') || stored.startsWith('//')) {
      return null;
    }

    return stored;
  }

  private loadIdTokenClaims(): Observable<IdTokenClaims | null> {
    return this.oidcSecurityService.getPayloadFromIdToken().pipe(
      take(1),
      map((payload) =>
        payload && typeof payload === 'object' ? (payload as IdTokenClaims) : null,
      ),
      tap((claims) => this.idTokenClaimsSignal.set(claims)),
      catchError(() => {
        this.idTokenClaimsSignal.set(null);
        return of(null);
      }),
    );
  }

  private buildAuthParams(
    extra?: Record<string, string | number | boolean>,
  ): Record<string, string | number | boolean> {
    const params: Record<string, string | number | boolean> = { ...extra };
    const uiLocale = this.getActiveLanguage();
    if (uiLocale) {
      params['ui_locales'] = uiLocale;
    }
    return params;
  }

  private getActiveLanguage(): string | null {
    const activeLang = this.translateService.getCurrentLang();
    if (activeLang) {
      return activeLang;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('lang');
    }
    return null;
  }

  private saveReturnUrl(returnUrl?: string): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }

    if (
      !returnUrl ||
      returnUrl === '/' ||
      !returnUrl.startsWith('/') ||
      returnUrl.startsWith('//') ||
      returnUrl.startsWith('/login') ||
      returnUrl.startsWith('/register')
    ) {
      sessionStorage.removeItem(RETURN_URL_STORAGE_KEY);
      return;
    }

    sessionStorage.setItem(RETURN_URL_STORAGE_KEY, returnUrl);
  }

  private clearReturnUrl(): void {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(RETURN_URL_STORAGE_KEY);
    }
  }
}
