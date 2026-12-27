import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  TranslateLoader,
  TranslateService,
  TranslationObject,
  provideTranslateService,
} from '@ngx-translate/core';
import { Observable, defer, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type CookieConsent from 'vanilla-cookieconsent';
import enTranslations from '../../../public/i18n/en.json';
import huTranslations from '../../../public/i18n/hu.json';
import {
  initializeCookieConsent,
  loadCookieConsentTranslation,
  resolveInitialLanguage,
} from './cookie-consent-initializer';

const mockCookieConsent = vi.hoisted(() => ({
  run: vi.fn<typeof CookieConsent.run>().mockResolvedValue(undefined),
  setLanguage: vi.fn<typeof CookieConsent.setLanguage>().mockResolvedValue(true),
}));

vi.mock('vanilla-cookieconsent', () => ({
  default: mockCookieConsent,
}));

class InMemoryTranslateLoader implements TranslateLoader {
  constructor(private readonly asyncLoad = false) {}

  public getTranslation(lang: string): Observable<TranslationObject> {
    const data = (lang === 'hu' ? huTranslations : enTranslations) as unknown as TranslationObject;
    if (!this.asyncLoad) {
      return of(data);
    }
    return defer(() => Promise.resolve(data));
  }
}

describe('cookie-consent-initializer', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
    vi.clearAllMocks();
    mockCookieConsent.run.mockResolvedValue(undefined);
    mockCookieConsent.setLanguage.mockResolvedValue(true);
  });

  function setupTranslate(
    asyncLoad = false,
    platformId: 'browser' | 'server' = 'browser',
  ): TranslateService {
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platformId },
        provideTranslateService({
          loader: {
            provide: TranslateLoader,
            useFactory: () => new InMemoryTranslateLoader(asyncLoad),
          },
          fallbackLang: 'en',
        }),
      ],
    });
    return TestBed.inject(TranslateService);
  }

  describe('resolveInitialLanguage', () => {
    it('prefers currentLang over localStorage and browser language', () => {
      const translate = setupTranslate();
      localStorage.setItem('lang', 'en');
      translate.use('hu');

      expect(resolveInitialLanguage(translate)).toBe('hu');
    });

    it('uses saved language from localStorage when currentLang is unset', () => {
      const translate = setupTranslate();
      localStorage.setItem('lang', 'hu');
      vi.spyOn(translate, 'getBrowserLang').mockReturnValue('en');

      expect(resolveInitialLanguage(translate)).toBe('hu');
    });

    it('falls back to browser language when localStorage has no valid language', () => {
      const translate = setupTranslate();
      localStorage.setItem('lang', 'de');
      vi.spyOn(translate, 'getBrowserLang').mockReturnValue('hu');

      expect(resolveInitialLanguage(translate)).toBe('hu');
    });

    it('falls back to English when no supported language is detected', () => {
      const translate = setupTranslate();
      vi.spyOn(translate, 'getBrowserLang').mockReturnValue('fr');

      expect(resolveInitialLanguage(translate)).toBe('en');
    });
  });

  describe('loadCookieConsentTranslation', () => {
    it('loads the requested language even when another language is active and target is unloaded', async () => {
      const translate = setupTranslate();
      translate.use('en');

      const hu = await loadCookieConsentTranslation(translate, 'hu');
      expect(hu).toEqual(huTranslations.cookieConsent);
      expect(hu.consentModal.footer).toContain('class="cc__link"');
      expect(hu.preferencesModal.sections.map((section) => section.linkedCategory)).toEqual([
        'necessary',
        'analytics',
      ]);

      const en = await loadCookieConsentTranslation(translate, 'en');
      expect(en).toEqual(enTranslations.cookieConsent);
      expect(en.consentModal.footer).toContain('class="cc__link"');
      expect(en.preferencesModal.sections.map((section) => section.linkedCategory)).toEqual([
        'necessary',
        'analytics',
      ]);
    });

    it('awaits an in-flight async translation load during initialization', async () => {
      const translate = setupTranslate(true);
      translate.use('hu');

      const hu = await loadCookieConsentTranslation(translate, 'hu');
      expect(hu).toEqual(huTranslations.cookieConsent);
    });
  });

  describe('initializeCookieConsent', () => {
    it('runs CookieConsent with resolved language, loads both translations, and syncs language changes', async () => {
      localStorage.setItem('lang', 'hu');
      const translate = setupTranslate(true);

      TestBed.runInInjectionContext(() => {
        initializeCookieConsent();
      });

      expect(mockCookieConsent.run).toHaveBeenCalledTimes(1);
      const config = mockCookieConsent.run.mock.calls[0][0];
      expect(config.language.default).toBe('hu');
      expect(config.guiOptions).toEqual({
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
      });
      expect(config.categories).toEqual({
        necessary: {
          enabled: true,
          readOnly: true,
        },
        analytics: {},
      });

      const huFn = config.language.translations['hu'];
      const enFn = config.language.translations['en'];
      expect(typeof huFn).toBe('function');
      expect(typeof enFn).toBe('function');

      if (typeof huFn === 'function') {
        await expect(huFn()).resolves.toEqual(huTranslations.cookieConsent);
      }
      if (typeof enFn === 'function') {
        await expect(enFn()).resolves.toEqual(enTranslations.cookieConsent);
      }

      translate.use('en');
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(mockCookieConsent.setLanguage).toHaveBeenCalledWith('en');
    });

    it('skips CookieConsent initialization on non-browser platforms', () => {
      setupTranslate(false, 'server');

      TestBed.runInInjectionContext(() => {
        initializeCookieConsent();
      });

      expect(mockCookieConsent.run).not.toHaveBeenCalled();
    });
  });
});
