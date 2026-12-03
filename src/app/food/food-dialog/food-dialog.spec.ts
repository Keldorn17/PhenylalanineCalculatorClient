import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';
import { FoodDialog } from './food-dialog';
import { FoodDialogData } from './food-dialog-types';
import { FoodService } from '../food-service';
import { FoodTypeService } from '../../food-type/food-type-service';
import { FoodRequest, FoodResponse } from '../food-types';

const BASE_FOOD: FoodResponse = {
  id: 42,
  name: 'Diet Yogurt',
  protein: 4.5,
  calories: 65,
  phenylalanine: 225,
  foodTypeName: 'Dairy',
  multiplier: 50,
  canEdit: true,
  isPrivate: false,
  fat: 0,
  saturatedFat: 0,
  carbohydrates: 7.2,
  sugars: 5.1,
  fiber: null,
  salt: 0.15,
  sodium: 60,
  containsAspartame: true,
  containsGelatin: false,
};

function setupDialog(data: FoodDialogData | null) {
  const postFood = vi.fn<(req: FoodRequest) => unknown>().mockReturnValue(of(BASE_FOOD));
  const putFood = vi.fn<(id: number, req: FoodRequest) => unknown>().mockReturnValue(of(BASE_FOOD));
  const close = vi.fn();

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [FoodDialog],
    providers: [
      provideTranslateService(),
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: { close } },
      { provide: FoodService, useValue: { postFood, putFood } },
      {
        provide: FoodTypeService,
        useValue: {
          getFoodTypes: () =>
            of({
              content: [{ id: 1, name: 'Dairy', multiplier: 50, canEdit: true }],
              page: { size: 100, number: 0, totalElements: 1, totalPages: 1 },
            }),
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(FoodDialog);
  fixture.detectChanges();
  return { fixture, postFood, putFood, close };
}

describe('FoodDialog', () => {
  it('starts with Additional Nutrition collapsed when creating a food', () => {
    const { fixture } = setupDialog(null);
    const panel = fixture.nativeElement.querySelector('mat-expansion-panel');
    expect(panel).not.toBeNull();
    expect(panel.classList.contains('mat-expanded')).toBe(false);
  });

  it('auto-expands Additional Nutrition when editing a food that has optional macros', () => {
    const { fixture } = setupDialog({ food: BASE_FOOD });
    const panel = fixture.nativeElement.querySelector('mat-expansion-panel');
    expect(panel.classList.contains('mat-expanded')).toBe(true);
  });

  it('submits optional macros (including 0) and dietary flags while omitting empty fields', () => {
    const { fixture, putFood, close } = setupDialog({ food: BASE_FOOD });
    const saveButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'mat-dialog-actions button[matButton="filled"]',
    );
    saveButton.click();

    expect(putFood).toHaveBeenCalledTimes(1);
    const [id, payload] = putFood.mock.calls[0];
    expect(id).toBe(42);
    expect(payload).toEqual({
      name: 'Diet Yogurt',
      protein: 4.5,
      calories: 65,
      phenylalanine: 225,
      foodTypeId: 1,
      fat: 0,
      saturatedFat: 0,
      carbohydrates: 7.2,
      sugars: 5.1,
      salt: 0.15,
      sodium: 60,
      isPrivate: false,
      containsAspartame: true,
      containsGelatin: false,
    });
    expect('fiber' in payload).toBe(false);
    expect(close).toHaveBeenCalledWith(BASE_FOOD);
  });
});
