import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { AuthenticatedResult, LoginResponse, OidcSecurityService } from 'angular-auth-oidc-client';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../user/user-service';
import { UserResponse } from '../user/user-types';
import { AuthService } from './auth-service';

describe('AuthService', () => {
  let service: AuthService;
  let authenticatedSignal = signal<AuthenticatedResult>({
    isAuthenticated: false,
    allConfigsAuthenticated: [],
  });
  let oidcMock: {
    authenticated: ReturnType<typeof signal<AuthenticatedResult>>;
    checkAuth: ReturnType<typeof vi.fn>;
    authorize: ReturnType<typeof vi.fn>;
    logoffAndRevokeTokens: ReturnType<typeof vi.fn>;
    logoffLocal: ReturnType<typeof vi.fn>;
    getAccessToken: ReturnType<typeof vi.fn>;
    getPayloadFromIdToken: ReturnType<typeof vi.fn>;
    forceRefreshSession: ReturnType<typeof vi.fn>;
  };
  let userServiceMock: {
    getUser: ReturnType<typeof vi.fn>;
    deleteUser: ReturnType<typeof vi.fn>;
    clearUser: ReturnType<typeof vi.fn>;
  };
  let translateMock: {
    getCurrentLang: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();

    authenticatedSignal = signal<AuthenticatedResult>({
      isAuthenticated: false,
      allConfigsAuthenticated: [],
    });

    oidcMock = {
      authenticated: authenticatedSignal,
      checkAuth: vi.fn(),
      authorize: vi.fn(),
      logoffAndRevokeTokens: vi.fn(() => of(null)),
      logoffLocal: vi.fn(),
      getAccessToken: vi.fn(() => of('token-123')),
      getPayloadFromIdToken: vi.fn(() => of({ given_name: 'Jane', family_name: 'Doe' })),
      forceRefreshSession: vi.fn(),
    };

    userServiceMock = {
      getUser: vi.fn(() =>
        of<UserResponse>({
          id: '550e8400-e29b-41d4-a716-446655440000',
          username: 'devuser',
          email: 'devuser@example.com',
          dailyLimit: 500,
        }),
      ),
      deleteUser: vi.fn(() => of(undefined)),
      clearUser: vi.fn(),
    };

    translateMock = {
      getCurrentLang: vi.fn(() => 'hu'),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: OidcSecurityService, useValue: oidcMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: TranslateService, useValue: translateMock },
      ],
    });

    service = TestBed.inject(AuthService);
  });

  it('exposes reactive isAuthenticated signal from OidcSecurityService', () => {
    expect(service.isAuthenticated()).toBe(false);
    authenticatedSignal.set({ isAuthenticated: true, allConfigsAuthenticated: [] });
    expect(service.isAuthenticated()).toBe(true);
  });

  it('loads ID token first/last name and triggers JIT user provisioning during initialize when authenticated', async () => {
    oidcMock.checkAuth.mockReturnValue(
      of<LoginResponse>({
        isAuthenticated: true,
        userData: null,
        accessToken: 'abc',
        idToken: 'id',
      }),
    );

    const result = await firstValueFrom(service.initialize());

    expect(result).toBe(true);
    expect(service.displayName()).toBe('Jane Doe');
    expect(userServiceMock.getUser).toHaveBeenCalledTimes(1);
  });

  it('falls back to OIDC name claim when given_name and family_name are missing', async () => {
    oidcMock.checkAuth.mockReturnValue(
      of<LoginResponse>({
        isAuthenticated: true,
        userData: null,
        accessToken: 'abc',
        idToken: 'id',
      }),
    );
    oidcMock.getPayloadFromIdToken.mockReturnValue(of({ name: 'Google User' }));

    await firstValueFrom(service.initialize());

    expect(service.displayName()).toBe('Google User');
  });

  it('returns null displayName when ID token has no name claims', async () => {
    oidcMock.checkAuth.mockReturnValue(
      of<LoginResponse>({
        isAuthenticated: true,
        userData: null,
        accessToken: 'abc',
        idToken: 'id',
      }),
    );
    oidcMock.getPayloadFromIdToken.mockReturnValue(of({ preferred_username: 'devuser' }));

    await firstValueFrom(service.initialize());

    expect(service.displayName()).toBeNull();
  });

  it('clears user state and returns false during initialize when unauthenticated', async () => {
    oidcMock.checkAuth.mockReturnValue(
      of<LoginResponse>({
        isAuthenticated: false,
        userData: null,
        accessToken: '',
        idToken: '',
      }),
    );

    const result = await firstValueFrom(service.initialize());

    expect(result).toBe(false);
    expect(service.displayName()).toBeNull();
    expect(userServiceMock.clearUser).toHaveBeenCalledTimes(1);
    expect(userServiceMock.getUser).not.toHaveBeenCalled();
  });

  it('handles OIDC discovery errors gracefully during initialize', async () => {
    oidcMock.checkAuth.mockReturnValue(throwError(() => new Error('Network error')));

    const result = await firstValueFrom(service.initialize());

    expect(result).toBe(false);
    expect(userServiceMock.clearUser).toHaveBeenCalledTimes(1);
  });

  it('starts login with active ui_locales and persists safe returnUrl', () => {
    service.login('/foods');

    expect(oidcMock.authorize).toHaveBeenCalledWith(undefined, {
      customParams: { ui_locales: 'hu' },
    });
    expect(service.consumeReturnUrl()).toBe('/foods');
    expect(service.consumeReturnUrl()).toBeNull();
  });

  it('rejects unsafe external returnUrl values', () => {
    service.login('https://evil.example.com');
    expect(service.consumeReturnUrl()).toBeNull();

    service.login('//evil.example.com');
    expect(service.consumeReturnUrl()).toBeNull();
  });

  it('starts registration with prompt=create and active ui_locales', () => {
    service.register();

    expect(oidcMock.authorize).toHaveBeenCalledWith(undefined, {
      customParams: { prompt: 'create', ui_locales: 'hu' },
    });
  });

  it('revokes tokens and logs out via OIDC on logout()', () => {
    service.logout();

    expect(service.displayName()).toBeNull();
    expect(userServiceMock.clearUser).toHaveBeenCalledTimes(1);
    expect(oidcMock.logoffAndRevokeTokens).toHaveBeenCalledTimes(1);
  });

  it('deletes account via API and clears local OIDC session without hitting Keycloak end-session', async () => {
    await firstValueFrom(service.deleteAccount());

    expect(service.displayName()).toBeNull();
    expect(userServiceMock.deleteUser).toHaveBeenCalledTimes(1);
    expect(userServiceMock.clearUser).toHaveBeenCalledTimes(1);
    expect(oidcMock.logoffLocal).toHaveBeenCalledTimes(1);
    expect(oidcMock.logoffAndRevokeTokens).not.toHaveBeenCalled();
  });
});
