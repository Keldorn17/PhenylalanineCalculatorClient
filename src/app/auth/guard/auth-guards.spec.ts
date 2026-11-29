import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Route,
  Router,
  RouterStateSnapshot,
  UrlSegment,
  UrlTree,
  convertToParamMap,
} from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth-service';
import { authGuard } from './auth-guard';
import { authMatchGuard } from './auth-match-guard';
import { loginRedirectGuard, registerRedirectGuard } from './keycloak-redirect-guards';

describe('Auth Guards', () => {
  let isAuthenticatedSignal = signal(false);
  let authServiceMock: {
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    login: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    createUrlTree: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    isAuthenticatedSignal = signal(false);
    authServiceMock = {
      isAuthenticated: isAuthenticatedSignal,
      login: vi.fn(),
      register: vi.fn(),
    };
    routerMock = {
      createUrlTree: vi.fn((commands: unknown[]) => ({ commands }) as unknown as UrlTree),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });
  });

  it('authGuard allows access when authenticated', () => {
    isAuthenticatedSignal.set(true);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/foods' } as RouterStateSnapshot),
    );

    expect(result).toBe(true);
    expect(authServiceMock.login).not.toHaveBeenCalled();
  });

  it('authGuard triggers Keycloak login with returnUrl when unauthenticated', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/foods' } as RouterStateSnapshot),
    );

    expect(result).toBe(false);
    expect(authServiceMock.login).toHaveBeenCalledWith('/foods');
  });

  it('authMatchGuard reflects isAuthenticated signal', () => {
    const partialSnapshot = {} as Parameters<typeof authMatchGuard>[2];

    expect(
      TestBed.runInInjectionContext(() =>
        authMatchGuard({} as Route, [] as UrlSegment[], partialSnapshot),
      ),
    ).toBe(false);

    isAuthenticatedSignal.set(true);

    expect(
      TestBed.runInInjectionContext(() =>
        authMatchGuard({} as Route, [] as UrlSegment[], partialSnapshot),
      ),
    ).toBe(true);
  });

  it('loginRedirectGuard redirects authenticated users to root and triggers login for guests', () => {
    const route = {
      queryParamMap: convertToParamMap({ returnUrl: '/food-types' }),
    } as ActivatedRouteSnapshot;

    const guestResult = TestBed.runInInjectionContext(() =>
      loginRedirectGuard(route, {} as RouterStateSnapshot),
    );
    expect(guestResult).toBe(false);
    expect(authServiceMock.login).toHaveBeenCalledWith('/food-types');

    isAuthenticatedSignal.set(true);
    TestBed.runInInjectionContext(() => loginRedirectGuard(route, {} as RouterStateSnapshot));
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/']);
  });

  it('registerRedirectGuard triggers Keycloak prompt=create registration for guests', () => {
    const route = {} as ActivatedRouteSnapshot;

    const guestResult = TestBed.runInInjectionContext(() =>
      registerRedirectGuard(route, {} as RouterStateSnapshot),
    );
    expect(guestResult).toBe(false);
    expect(authServiceMock.register).toHaveBeenCalledTimes(1);

    isAuthenticatedSignal.set(true);
    TestBed.runInInjectionContext(() => registerRedirectGuard(route, {} as RouterStateSnapshot));
    expect(routerMock.createUrlTree).toHaveBeenCalledWith(['/']);
  });
});
