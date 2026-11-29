import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { LoginResponse } from 'angular-auth-oidc-client';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getApiBaseUrl } from '../config/app-config';
import { authInterceptor } from './auth-interceptor';
import { AuthService } from './auth-service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authServiceMock: {
    getAccessToken: ReturnType<typeof vi.fn>;
    refreshSession: ReturnType<typeof vi.fn>;
    clearLocalSession: ReturnType<typeof vi.fn>;
  };
  let routerMock: {
    navigate: ReturnType<typeof vi.fn>;
  };

  const apiBaseUrl = getApiBaseUrl();

  beforeEach(() => {
    authServiceMock = {
      getAccessToken: vi.fn(() => of('initial-token')),
      refreshSession: vi.fn(),
      clearLocalSession: vi.fn(),
    };

    routerMock = {
      navigate: vi.fn(() => Promise.resolve(true)),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceMock },
        { provide: Router, useValue: routerMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('attaches Bearer token and does not set withCredentials on API requests', () => {
    http.get(`${apiBaseUrl}/foods`).subscribe();

    const req = httpMock.expectOne(`${apiBaseUrl}/foods`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer initial-token');
    expect(req.request.withCredentials).toBe(false);
    req.flush([]);
  });

  it('does not attach Authorization header to non-API requests such as Keycloak or i18n assets', () => {
    http.get('./i18n/en.json').subscribe();

    const req = httpMock.expectOne('./i18n/en.json');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(authServiceMock.getAccessToken).not.toHaveBeenCalled();
    req.flush({});
  });

  it('refreshes session and retries once on 401 Unauthorized', () => {
    authServiceMock.refreshSession.mockReturnValue(
      of<LoginResponse>({
        isAuthenticated: true,
        userData: null,
        accessToken: 'refreshed-token',
        idToken: 'id',
      }),
    );

    let responseBody: unknown;
    http.get(`${apiBaseUrl}/users/me`).subscribe((res) => {
      responseBody = res;
    });

    const firstReq = httpMock.expectOne(`${apiBaseUrl}/users/me`);
    expect(firstReq.request.headers.get('Authorization')).toBe('Bearer initial-token');
    firstReq.flush({}, { status: 401, statusText: 'Unauthorized' });

    const retryReq = httpMock.expectOne(`${apiBaseUrl}/users/me`);
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer refreshed-token');
    expect(retryReq.request.withCredentials).toBe(false);
    retryReq.flush({ id: 'uuid', username: 'devuser', email: 'dev@example.com', dailyLimit: 500 });

    expect(responseBody).toEqual({
      id: 'uuid',
      username: 'devuser',
      email: 'dev@example.com',
      dailyLimit: 500,
    });
    expect(authServiceMock.refreshSession).toHaveBeenCalledTimes(1);
  });

  it('clears local session and navigates home when 401 refresh fails', () => {
    authServiceMock.refreshSession.mockReturnValue(throwError(() => new Error('Refresh failed')));

    let receivedError: unknown;
    http.get(`${apiBaseUrl}/foods`).subscribe({
      error: (err: unknown) => {
        receivedError = err;
      },
    });

    const req = httpMock.expectOne(`${apiBaseUrl}/foods`);
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(receivedError).toBeInstanceOf(Error);
    expect(authServiceMock.clearLocalSession).toHaveBeenCalledTimes(1);
    expect(routerMock.navigate).toHaveBeenCalledWith(['/']);
  });
});
