import {
  ApplicationConfig,
  importProvidersFrom,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatPaginatorIntl } from '@angular/material/paginator';
import {
  OwlDateTimeIntl,
  OwlDateTimeModule,
  OwlNativeDateTimeModule,
} from '@danielmoncada/angular-datetime-picker';
import { LogLevel, provideAuth } from 'angular-auth-oidc-client';

import { routes } from './app.routes';
import { authInterceptor } from './auth/auth-interceptor';
import { AuthService } from './auth/auth-service';
import { APP_CONFIG, getApiBaseUrl, getKeycloakAuthority } from './config/app-config';
import { initializeCookieConsent } from './cookie-consent/cookie-consent-initializer';
import { PaginatorIntlService } from './paginator/paginator-intl-service';
import { DateTimeIntlService } from './date-time-picker/date-time-intl-service';

function getAppOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200';
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideAuth({
      config: {
        authority: getKeycloakAuthority(),
        redirectUrl: getAppOrigin(),
        postLogoutRedirectUri: getAppOrigin(),
        clientId: APP_CONFIG.keycloakClientId,
        scope: 'openid profile email',
        responseType: 'code',
        silentRenew: true,
        useRefreshToken: true,
        useRefreshTokenLock: true,
        renewTimeBeforeTokenExpiresInSeconds: 60,
        ignoreNonceAfterRefresh: true,
        disableRefreshTokenOfflineAccessScopeWarning: true,
        autoUserInfo: false,
        triggerAuthorizationResultEvent: true,
        secureRoutes: [getApiBaseUrl()],
        logLevel: isDevMode() ? LogLevel.Warn : LogLevel.Error,
      },
    }),
    provideAppInitializer(() => inject(AuthService).initialize()),
    provideAppInitializer(() => initializeCookieConsent()),
    provideNativeDateAdapter(),
    importProvidersFrom(OwlDateTimeModule, OwlNativeDateTimeModule),
    provideTranslateService({
      loader: provideTranslateHttpLoader({
        prefix: './i18n/',
        suffix: '.json',
      }),
      fallbackLang: 'en',
    }),
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: {
        subscriptSizing: 'dynamic',
      },
    },
    {
      provide: MatPaginatorIntl,
      useClass: PaginatorIntlService,
    },
    {
      provide: OwlDateTimeIntl,
      useClass: DateTimeIntlService,
    },
  ],
};
