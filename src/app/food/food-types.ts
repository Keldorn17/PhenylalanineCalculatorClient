export interface FoodRequest {
  name: string;
  protein: number;
  calories: number;
  phenylalanine?: number;
  fat?: number;
  saturatedFat?: number;
  carbohydrates?: number;
  sugars?: number;
  fiber?: number;
  salt?: number;
  sodium?: number;
  foodTypeId?: number;
  isPrivate?: boolean;
  containsAspartame?: boolean;
  containsGelatin?: boolean;
}

export interface FoodResponse {
  id: number;
  name: string;
  protein: number;
  calories: number;
  phenylalanine: number;
  fat?: number | null;
  saturatedFat?: number | null;
  carbohydrates?: number | null;
  sugars?: number | null;
  fiber?: number | null;
  salt?: number | null;
  sodium?: number | null;
  foodTypeName: string;
  multiplier: number;
  canEdit: boolean;
  isPrivate: boolean;
  containsAspartame?: boolean | null;
  containsGelatin?: boolean | null;
}
