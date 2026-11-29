import {
  HttpContextToken,
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, switchMap, take, throwError } from 'rxjs';
import { getApiBaseUrl } from '../config/app-config';
import { AuthService } from './auth-service';

const AUTH_RETRY_ATTEMPTED = new HttpContextToken<boolean>(() => false);

function isApiRequest(url: string): boolean {
  const apiBaseUrl = getApiBaseUrl();
  return url === apiBaseUrl || url.startsWith(`${apiBaseUrl}/`);
}

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
): Observable<HttpEvent<unknown>> => {
  if (!isApiRequest(req.url)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.getAccessToken().pipe(
    take(1),
    switchMap((token) => {
      const authReq = token
        ? req.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`,
            },
          })
        : req;

      return next(authReq).pipe(
        catchError((error: unknown) => {
          if (
            error instanceof HttpErrorResponse &&
            error.status === 401 &&
            !req.context.get(AUTH_RETRY_ATTEMPTED)
          ) {
            return authService.refreshSession().pipe(
              switchMap((loginResponse) => {
                if (!loginResponse.isAuthenticated || !loginResponse.accessToken) {
                  authService.clearLocalSession();
                  void router.navigate(['/']);
                  return throwError(() => error);
                }

                const retriedReq = req.clone({
                  context: req.context.set(AUTH_RETRY_ATTEMPTED, true),
                  setHeaders: {
                    Authorization: `Bearer ${loginResponse.accessToken}`,
                  },
                });
                return next(retriedReq);
              }),
              catchError((refreshError: unknown) => {
                authService.clearLocalSession();
                void router.navigate(['/']);
                return throwError(() => refreshError);
              }),
            );
          }

          return throwError(() => error);
        }),
      );
    }),
  );
};
