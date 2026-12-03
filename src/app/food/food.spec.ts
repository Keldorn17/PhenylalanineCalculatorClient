import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { Food } from './food';
import { FoodService } from './food-service';
import { ApiQueryParams, PagedResponse } from '../http/api-types';
import { FoodResponse } from './food-types';

const EMPTY_PAGE: PagedResponse<FoodResponse> = {
  content: [],
  page: {
    size: 20,
    number: 0,
    totalElements: 0,
    totalPages: 0,
  },
};

describe('Food', () => {
  let getFoodsMock: ReturnType<typeof vi.fn<(params: ApiQueryParams) => unknown>>;

  beforeEach(() => {
    vi.useFakeTimers();
    getFoodsMock = vi.fn<(params: ApiQueryParams) => unknown>().mockReturnValue(of(EMPTY_PAGE));

    TestBed.configureTestingModule({
      imports: [Food],
      providers: [
        provideTranslateService(),
        {
          provide: FoodService,
          useValue: {
            getFoods: getFoodsMock,
          },
        },
      ],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('builds RSQL queries for aspartame, gelatin, and ownership toggles', () => {
    const fixture = TestBed.createComponent(Food);
    fixture.detectChanges();
    getFoodsMock.mockClear();

    const component = fixture.componentInstance;
    component.toggleOnlyOwn();
    component.setAspartameFilter('exclude');
    component.setGelatinFilter('include');

    const lastCall = getFoodsMock.mock.calls.at(-1)?.[0];
    expect(lastCall?.query).toBe(
      'own==true and containsAspartame==false and containsGelatin==true',
    );
  });

  it('builds RSQL queries for on-demand nutrient filters including zero values', () => {
    const fixture = TestBed.createComponent(Food);
    fixture.detectChanges();
    getFoodsMock.mockClear();

    const component = fixture.componentInstance;
    component.addNutrientFilter({ field: 'fat', labelKey: 'food.fat', unit: 'g' });
    component.addNutrientFilter({ field: 'sodium', labelKey: 'food.sodium', unit: 'mg' });

    component.onNutrientBoundChange('fat', 'min', {
      target: { value: '0' },
    } as unknown as Event);
    component.onNutrientBoundChange('fat', 'max', {
      target: { value: '3.5' },
    } as unknown as Event);
    component.onNutrientBoundChange('sodium', 'max', {
      target: { value: '120' },
    } as unknown as Event);

    vi.advanceTimersByTime(360);

    const lastCall = getFoodsMock.mock.calls.at(-1)?.[0];
    expect(lastCall?.query).toBe('fat=ge=0 and fat=le=3.5 and sodium=le=120');
  });

  it('skips querying when a nutrient range has min greater than max', () => {
    const fixture = TestBed.createComponent(Food);
    fixture.detectChanges();
    getFoodsMock.mockClear();

    const component = fixture.componentInstance;
    component.addNutrientFilter({ field: 'sugars', labelKey: 'food.sugars', unit: 'g' });
    component.onNutrientBoundChange('sugars', 'min', {
      target: { value: '15' },
    } as unknown as Event);
    component.onNutrientBoundChange('sugars', 'max', {
      target: { value: '5' },
    } as unknown as Event);

    vi.advanceTimersByTime(400);
    expect(getFoodsMock).not.toHaveBeenCalled();
  });

  it('sends sort field and toggled direction and clears all filters on reset', () => {
    const fixture = TestBed.createComponent(Food);
    fixture.detectChanges();
    getFoodsMock.mockClear();

    const component = fixture.componentInstance;
    component.onSortFieldChange('carbohydrates');
    expect(getFoodsMock.mock.calls.at(-1)?.[0]?.sort).toBe('carbohydrates,asc');

    component.toggleSortDirection();
    expect(getFoodsMock.mock.calls.at(-1)?.[0]?.sort).toBe('carbohydrates,desc');

    component.setAspartameFilter('exclude');
    component.resetFilters();

    const lastCall = getFoodsMock.mock.calls.at(-1)?.[0];
    expect(lastCall?.query).toBeUndefined();
    expect(lastCall?.sort).toBeUndefined();
  });
});
