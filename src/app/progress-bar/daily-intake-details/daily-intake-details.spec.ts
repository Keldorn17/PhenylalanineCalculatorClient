import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { describe, it, expect } from 'vitest';
import {
  DailyIngredientWarnings,
  DailyNutritionSummary,
} from '../../daily-intake/daily-intake-types';
import { DailyIntakeDetails } from './daily-intake-details';

const FULL_NUTRITION: DailyNutritionSummary = {
  calories: 1450,
  protein: 18.5,
  fat: 42.3,
  saturatedFat: 9.1,
  carbohydrates: 210,
  sugars: 35.2,
  fiber: 24.5,
  salt: 3.1,
  sodium: 1240,
};

function setup(
  nutrition: DailyNutritionSummary | null,
  warnings: DailyIngredientWarnings | null = null,
) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [DailyIntakeDetails],
    providers: [provideTranslateService()],
  });

  const fixture = TestBed.createComponent(DailyIntakeDetails);
  fixture.componentRef.setInput('nutrition', nutrition);
  fixture.componentRef.setInput('warnings', warnings);
  fixture.detectChanges();
  return fixture;
}

describe('DailyIntakeDetails', () => {
  it('renders calories, protein, and grouped additional nutrition with sub-rows', () => {
    const fixture = setup(FULL_NUTRITION);
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelectorAll('.core-macro-card').length).toBe(2);
    expect(el.querySelectorAll('.nutrient-group-card').length).toBe(3);
    expect(el.querySelectorAll('.nutrition-row').length).toBe(7);
    expect(el.querySelectorAll('.nutrition-row.sub-row').length).toBe(2);
    expect(el.querySelector('.warnings-section')).toBeNull();
  });

  it('renders aspartame and gelatin warning banners with singular and plural keys', () => {
    const fixture = setup(FULL_NUTRITION, {
      containsAspartame: true,
      aspartameEntryCount: 1,
      containsGelatin: true,
      gelatinEntryCount: 3,
    });
    const el: HTMLElement = fixture.nativeElement;

    const aspartameBanner = el.querySelector('.warning-aspartame');
    const gelatinBanner = el.querySelector('.warning-gelatin');
    expect(aspartameBanner).not.toBeNull();
    expect(gelatinBanner).not.toBeNull();
    expect(aspartameBanner?.textContent).toContain('progressBar.aspartameWarningBanner');
    expect(gelatinBanner?.textContent).toContain('progressBar.gelatinWarningBannerPlural');
  });

  it('omits warnings section when warning flags are false', () => {
    const fixture = setup(FULL_NUTRITION, {
      containsAspartame: false,
      aspartameEntryCount: 0,
      containsGelatin: false,
      gelatinEntryCount: 0,
    });
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.warnings-section')).toBeNull();
  });

  it('renders empty state when nutrition is null', () => {
    const fixture = setup(null, null);
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.core-macro-card')).toBeNull();
    expect(el.querySelector('.nutrient-group-card')).toBeNull();
    expect(el.querySelector('.empty-details')?.textContent).toContain('progressBar.noDetails');
  });

  it('renders no additional nutrition message when only calories and protein are set', () => {
    const fixture = setup({ calories: 0, protein: 0 });
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelectorAll('.core-macro-card').length).toBe(2);
    expect(el.querySelector('.nutrient-group-card')).toBeNull();
    expect(el.querySelector('.empty-details')?.textContent).toContain(
      'progressBar.noAdditionalNutrition',
    );
  });
});
