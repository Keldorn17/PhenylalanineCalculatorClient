import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { describe, it, expect, beforeEach } from 'vitest';
import { COOKIE_CONSENT_STORAGE_KEY, CookieBanner } from './cookie-banner';

describe('CookieBanner', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [CookieBanner],
      providers: [provideRouter([]), provideTranslateService()],
    });
  });

  it('should render the banner when consent has not been accepted yet', () => {
    const fixture = TestBed.createComponent(CookieBanner);
    fixture.detectChanges();

    const banner = fixture.nativeElement.querySelector('.cookie-banner');
    expect(banner).not.toBeNull();
  });

  it('should not render the banner when consent is already stored in localStorage', () => {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, 'true');

    const fixture = TestBed.createComponent(CookieBanner);
    fixture.detectChanges();

    const banner = fixture.nativeElement.querySelector('.cookie-banner');
    expect(banner).toBeNull();
  });

  it('should hide the banner and persist acceptance in localStorage when Accept is clicked', () => {
    const fixture = TestBed.createComponent(CookieBanner);
    fixture.detectChanges();

    const acceptButton: HTMLButtonElement = fixture.nativeElement.querySelector('.accept-btn');
    expect(acceptButton).not.toBeNull();

    acceptButton.click();
    fixture.detectChanges();

    expect(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)).toBe('true');
    expect(fixture.nativeElement.querySelector('.cookie-banner')).toBeNull();
  });
});
