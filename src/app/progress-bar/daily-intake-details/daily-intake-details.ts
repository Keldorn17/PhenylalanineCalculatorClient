import { Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import {
  DailyIngredientWarnings,
  DailyNutritionSummary,
} from '../../daily-intake/daily-intake-types';

export interface DailyNutrientRow {
  key: string;
  labelKey: string;
  value: number;
  unit: string;
  isSubRow: boolean;
}

export interface DailyNutrientGroup {
  key: string;
  titleKey: string;
  rows: DailyNutrientRow[];
}

@Component({
  selector: 'daily-intake-details',
  imports: [DecimalPipe, MatIcon, TranslatePipe],
  templateUrl: './daily-intake-details.html',
  styleUrl: './daily-intake-details.scss',
})
export class DailyIntakeDetails {
  public readonly nutrition = input<DailyNutritionSummary | null>(null);
  public readonly warnings = input<DailyIngredientWarnings | null>(null);

  protected readonly hasAspartameWarning = computed((): boolean =>
    Boolean(this.warnings()?.containsAspartame),
  );
  protected readonly aspartameCount = computed(
    (): number => this.warnings()?.aspartameEntryCount ?? 0,
  );
  protected readonly hasGelatinWarning = computed((): boolean =>
    Boolean(this.warnings()?.containsGelatin),
  );
  protected readonly gelatinCount = computed((): number => this.warnings()?.gelatinEntryCount ?? 0);
  protected readonly hasWarnings = computed(
    (): boolean => this.hasAspartameWarning() || this.hasGelatinWarning(),
  );

  protected readonly hasCalories = computed((): boolean =>
    this.isDefined(this.nutrition()?.calories),
  );
  protected readonly hasProtein = computed((): boolean =>
    this.isDefined(this.nutrition()?.protein),
  );
  protected readonly hasCoreNutrition = computed(
    (): boolean => this.hasCalories() || this.hasProtein(),
  );

  protected readonly nutrientGroups = computed((): DailyNutrientGroup[] => {
    const summary = this.nutrition();
    if (!summary) {
      return [];
    }

    const groups: DailyNutrientGroup[] = [];

    const fatRows: DailyNutrientRow[] = [];
    const hasFat = this.isDefined(summary.fat);
    if (hasFat) {
      fatRows.push({
        key: 'fat',
        labelKey: 'food.fat',
        value: summary.fat!,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (this.isDefined(summary.saturatedFat)) {
      fatRows.push({
        key: 'saturatedFat',
        labelKey: 'food.saturatedFat',
        value: summary.saturatedFat!,
        unit: 'g',
        isSubRow: hasFat,
      });
    }
    if (fatRows.length > 0) {
      groups.push({
        key: 'fats',
        titleKey: 'food.filters.groupFats',
        rows: fatRows,
      });
    }

    const carbRows: DailyNutrientRow[] = [];
    const hasCarbs = this.isDefined(summary.carbohydrates);
    if (hasCarbs) {
      carbRows.push({
        key: 'carbohydrates',
        labelKey: 'food.carbohydrates',
        value: summary.carbohydrates!,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (this.isDefined(summary.sugars)) {
      carbRows.push({
        key: 'sugars',
        labelKey: 'food.sugars',
        value: summary.sugars!,
        unit: 'g',
        isSubRow: hasCarbs,
      });
    }
    if (this.isDefined(summary.fiber)) {
      carbRows.push({
        key: 'fiber',
        labelKey: 'food.fiber',
        value: summary.fiber!,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (carbRows.length > 0) {
      groups.push({
        key: 'carbs',
        titleKey: 'food.filters.groupCarbs',
        rows: carbRows,
      });
    }

    const mineralRows: DailyNutrientRow[] = [];
    if (this.isDefined(summary.salt)) {
      mineralRows.push({
        key: 'salt',
        labelKey: 'food.salt',
        value: summary.salt!,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (this.isDefined(summary.sodium)) {
      mineralRows.push({
        key: 'sodium',
        labelKey: 'food.sodium',
        value: summary.sodium!,
        unit: 'mg',
        isSubRow: false,
      });
    }
    if (mineralRows.length > 0) {
      groups.push({
        key: 'minerals',
        titleKey: 'food.filters.groupMinerals',
        rows: mineralRows,
      });
    }

    return groups;
  });

  protected readonly hasAnyNutrition = computed(
    (): boolean => this.hasCoreNutrition() || this.nutrientGroups().length > 0,
  );

  private isDefined(value: number | null | undefined): value is number {
    return value !== null && value !== undefined;
  }
}
