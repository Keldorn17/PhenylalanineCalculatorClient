import { FoodResponse } from '../food-types';

export interface FoodDetailsDialogData {
  food: FoodResponse;
}

export type FoodDetailsDialogResult = 'consume' | 'edit' | undefined;
