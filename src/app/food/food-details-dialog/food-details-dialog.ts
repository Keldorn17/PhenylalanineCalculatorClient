import { Component, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { FoodResponse } from '../food-types';
import { FoodDetailsDialogData, FoodDetailsDialogResult } from './food-details-dialog-types';

interface NutritionFactRow {
  key: string;
  labelKey: string;
  value: number;
  unit: string;
  isSubRow: boolean;
}

@Component({
  selector: 'food-details-dialog',
  imports: [
    DecimalPipe,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatButton,
    MatIcon,
    TranslatePipe,
  ],
  templateUrl: './food-details-dialog.html',
  styleUrl: './food-details-dialog.scss',
})
export class FoodDetailsDialog {
  private readonly data = inject<FoodDetailsDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef =
    inject<MatDialogRef<FoodDetailsDialog, FoodDetailsDialogResult>>(MatDialogRef);

  protected readonly food: FoodResponse = this.data.food;
  protected readonly hasWarnings: boolean = Boolean(
    this.food.containsAspartame || this.food.containsGelatin,
  );
  protected readonly additionalRows: NutritionFactRow[] = this.buildAdditionalRows(this.food);

  protected close(): void {
    this.dialogRef.close(undefined);
  }

  protected edit(): void {
    this.dialogRef.close('edit');
  }

  protected consume(): void {
    this.dialogRef.close('consume');
  }

  private buildAdditionalRows(food: FoodResponse): NutritionFactRow[] {
    const rows: NutritionFactRow[] = [];

    const hasFat = food.fat !== null && food.fat !== undefined;
    const hasCarbs = food.carbohydrates !== null && food.carbohydrates !== undefined;

    if (hasFat) {
      rows.push({
        key: 'fat',
        labelKey: 'food.fat',
        value: food.fat!,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (food.saturatedFat !== null && food.saturatedFat !== undefined) {
      rows.push({
        key: 'saturatedFat',
        labelKey: 'food.saturatedFat',
        value: food.saturatedFat,
        unit: 'g',
        isSubRow: hasFat,
      });
    }
    if (hasCarbs) {
      rows.push({
        key: 'carbohydrates',
        labelKey: 'food.carbohydrates',
        value: food.carbohydrates!,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (food.sugars !== null && food.sugars !== undefined) {
      rows.push({
        key: 'sugars',
        labelKey: 'food.sugars',
        value: food.sugars,
        unit: 'g',
        isSubRow: hasCarbs,
      });
    }
    if (food.fiber !== null && food.fiber !== undefined) {
      rows.push({
        key: 'fiber',
        labelKey: 'food.fiber',
        value: food.fiber,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (food.salt !== null && food.salt !== undefined) {
      rows.push({
        key: 'salt',
        labelKey: 'food.salt',
        value: food.salt,
        unit: 'g',
        isSubRow: false,
      });
    }
    if (food.sodium !== null && food.sodium !== undefined) {
      rows.push({
        key: 'sodium',
        labelKey: 'food.sodium',
        value: food.sodium,
        unit: 'mg',
        isSubRow: false,
      });
    }

    return rows;
  }
}
