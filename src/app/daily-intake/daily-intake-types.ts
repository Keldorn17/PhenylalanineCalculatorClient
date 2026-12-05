export interface DailyNutritionSummary {
  calories?: number | null;
  protein?: number | null;
  fat?: number | null;
  saturatedFat?: number | null;
  carbohydrates?: number | null;
  sugars?: number | null;
  fiber?: number | null;
  salt?: number | null;
  sodium?: number | null;
}

export interface DailyIngredientWarnings {
  containsAspartame?: boolean | null;
  aspartameEntryCount?: number | null;
  containsGelatin?: boolean | null;
  gelatinEntryCount?: number | null;
}

export interface DailyIntakeResponse {
  date: Date | string;
  consumedPhenylalanine: number;
  dailyLimit: number | null;
  nutrition?: DailyNutritionSummary | null;
  warnings?: DailyIngredientWarnings | null;
}
