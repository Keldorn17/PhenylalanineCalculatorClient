import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import CookieConsent from 'vanilla-cookieconsent';
import { ThemeService } from '../theme/theme-service';
import { Language } from '../user-settings/user-settings-types';

export const SUPPORTED_LANGUAGES: readonly Language[] = ['en', 'hu'];

export function isSupportedLanguage(lang: string | null | undefined): lang is Language {
  return (
    lang !== null && lang !== undefined && (SUPPORTED_LANGUAGES as readonly string[]).includes(lang)
  );
}

export function resolveInitialLanguage(translate: TranslateService): Language {
  const currentLang = translate.getCurrentLang();
  if (isSupportedLanguage(currentLang)) {
    return currentLang;
  }

  const savedLang = typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null;
  if (isSupportedLanguage(savedLang)) {
    return savedLang;
  }

  const browserLang = translate.getBrowserLang();
  if (isSupportedLanguage(browserLang)) {
    return browserLang;
  }

  return 'en';
}

export async function loadCookieConsentTranslation(
  translate: TranslateService,
  lang: Language,
): Promise<CookieConsent.Translation> {
  let translation = await firstValueFrom(translate.get('cookieConsent', undefined, lang));
  if (typeof translation === 'string') {
    await firstValueFrom(translate.reloadLang(lang));
    translation = translate.instant('cookieConsent', undefined, lang);
  }
  return translation as CookieConsent.Translation;
}

export function initializeCookieConsent(): void {
  const platformId = inject(PLATFORM_ID);
  const translate = inject(TranslateService);
  const destroyRef = inject(DestroyRef);
  inject(ThemeService);

  if (!isPlatformBrowser(platformId)) {
    return;
  }

  translate.addLangs([...SUPPORTED_LANGUAGES]);
  const initialLang = resolveInitialLanguage(translate);
  translate.use(initialLang);

  const initPromise = CookieConsent.run({
    guiOptions: {
      consentModal: {
        layout: 'box',
        position: 'bottom left',
        equalWeightButtons: false,
        flipButtons: false,
      },
      preferencesModal: {
        layout: 'box',
        position: 'left',
        equalWeightButtons: true,
        flipButtons: false,
      },
    },
    categories: {
      necessary: {
        enabled: true,
        readOnly: true,
      },
      analytics: {},
    },
    language: {
      default: initialLang,
      translations: {
        en: () => loadCookieConsentTranslation(translate, 'en'),
        hu: () => loadCookieConsentTranslation(translate, 'hu'),
      },
    },
  });

  translate.onLangChange.pipe(takeUntilDestroyed(destroyRef)).subscribe(({ lang }) => {
    if (isSupportedLanguage(lang)) {
      void initPromise.then(() => CookieConsent.setLanguage(lang));
    }
  });
}
