import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { describe, it, expect, vi } from 'vitest';
import { FoodDetailsDialog } from './food-details-dialog';
import { FoodResponse } from '../food-types';

const FULL_FOOD: FoodResponse = {
  id: 7,
  name: 'Sugar-Free Jelly',
  protein: 1.2,
  calories: 15,
  phenylalanine: 45,
  fat: 0,
  saturatedFat: 0,
  carbohydrates: 3.4,
  sugars: 0.2,
  fiber: 0.5,
  salt: 0.1,
  sodium: 40,
  foodTypeName: 'Dessert',
  multiplier: 38,
  canEdit: true,
  isPrivate: true,
  containsAspartame: true,
  containsGelatin: true,
};

function setup(food: FoodResponse) {
  const close = vi.fn();

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [FoodDetailsDialog],
    providers: [
      provideTranslateService(),
      { provide: MAT_DIALOG_DATA, useValue: { food } },
      { provide: MatDialogRef, useValue: { close } },
    ],
  });

  const fixture = TestBed.createComponent(FoodDetailsDialog);
  fixture.detectChanges();
  return { fixture, close };
}

describe('FoodDetailsDialog', () => {
  it('renders warnings and populated optional macros with sub-rows', () => {
    const { fixture } = setup(FULL_FOOD);
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.warning-aspartame')).not.toBeNull();
    expect(el.querySelector('.warning-gelatin')).not.toBeNull();
    expect(el.querySelectorAll('.nutrition-row').length).toBe(7);
    expect(el.querySelectorAll('.nutrition-row.sub-row').length).toBe(2);
  });

  it('shows empty state when no optional macros are present and hides edit for read-only food', () => {
    const minimalFood: FoodResponse = {
      id: 8,
      name: 'Apple',
      protein: 0.3,
      calories: 52,
      phenylalanine: 9,
      foodTypeName: 'Fruit',
      multiplier: 30,
      canEdit: false,
      isPrivate: false,
    };

    const { fixture } = setup(minimalFood);
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('.warnings-section')).toBeNull();
    expect(el.querySelector('.empty-additional')).not.toBeNull();
    expect(el.querySelector('button[matButton="outlined"]')).toBeNull();
  });

  it('closes with edit or consume when action buttons are clicked', () => {
    const { fixture, close } = setup(FULL_FOOD);
    const el: HTMLElement = fixture.nativeElement;

    const editBtn = el.querySelector<HTMLButtonElement>('button[matButton="outlined"]');
    const consumeBtn = el.querySelector<HTMLButtonElement>('button[matButton="filled"]');

    editBtn?.click();
    expect(close).toHaveBeenCalledWith('edit');

    consumeBtn?.click();
    expect(close).toHaveBeenCalledWith('consume');
  });
});
