import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { MatDivider } from '@angular/material/list';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatDialog } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TranslatePipe } from '@ngx-translate/core';
import { FoodService } from './food-service';
import { FoodResponse } from './food-types';
import { FoodCard } from './food-card/food-card';
import { FoodDialog } from './food-dialog/food-dialog';
import { RsqlBuilder } from '../http/api-utils';

export type SortDirection = 'asc' | 'desc';
export type TriStateFilter = 'any' | 'exclude' | 'include';

export type NutrientFilterField =
  | 'phenylalanine'
  | 'protein'
  | 'calories'
  | 'foodTypeMultiplier'
  | 'fat'
  | 'saturatedFat'
  | 'carbohydrates'
  | 'sugars'
  | 'fiber'
  | 'salt'
  | 'sodium';

export interface SortOption {
  value: string;
  labelKey: string;
}

export interface NutrientFilterDefinition {
  field: NutrientFilterField;
  labelKey: string;
  unit: string;
}

export interface NutrientFilterGroup {
  labelKey: string;
  items: NutrientFilterDefinition[];
}

export interface ActiveNutrientFilter extends NutrientFilterDefinition {
  min: number | null;
  max: number | null;
}

@Component({
  selector: 'food',
  imports: [
    ReactiveFormsModule,
    MatCard,
    MatCardContent,
    MatButton,
    MatIconButton,
    MatIcon,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatMenuModule,
    MatTooltip,
    MatDivider,
    MatPaginator,
    MatProgressSpinner,
    TranslatePipe,
    FoodCard,
  ],
  templateUrl: './food.html',
  styleUrl: './food.scss',
})
export class Food implements OnInit {
  private readonly foodService = inject(FoodService);
  private readonly dialog = inject(MatDialog);
  private readonly nutrientFilterChange$ = new Subject<void>();

  protected readonly isLoading = signal<boolean>(false);
  protected readonly totalElements = signal<number>(0);
  protected readonly foods = signal<FoodResponse[]>([]);
  protected readonly pageIndex = signal<number>(0);
  protected readonly pageSize = signal<number>(20);
  protected readonly pageSizeOptions = [10, 20, 40, 50];

  protected readonly searchControl = new FormControl<string>('', { nonNullable: true });
  protected readonly sortField = signal<string>('');
  protected readonly sortDirection = signal<SortDirection>('asc');
  protected readonly onlyOwn = signal<boolean>(false);
  protected readonly onlyPrivate = signal<boolean>(false);
  protected readonly aspartameFilter = signal<TriStateFilter>('any');
  protected readonly gelatinFilter = signal<TriStateFilter>('any');
  protected readonly activeNutrientFilters = signal<ActiveNutrientFilter[]>([]);

  protected readonly sortOptions: SortOption[] = [
    { value: '', labelKey: 'food.filters.sortDefault' },
    { value: 'name', labelKey: 'food.filters.sortName' },
    { value: 'phenylalanine', labelKey: 'food.filters.sortPhe' },
    { value: 'protein', labelKey: 'food.filters.sortProtein' },
    { value: 'calories', labelKey: 'food.filters.sortCalories' },
    { value: 'fat', labelKey: 'food.filters.sortFat' },
    { value: 'saturatedFat', labelKey: 'food.filters.sortSaturatedFat' },
    { value: 'carbohydrates', labelKey: 'food.filters.sortCarbohydrates' },
    { value: 'sugars', labelKey: 'food.filters.sortSugars' },
    { value: 'fiber', labelKey: 'food.filters.sortFiber' },
    { value: 'salt', labelKey: 'food.filters.sortSalt' },
    { value: 'sodium', labelKey: 'food.filters.sortSodium' },
    { value: 'foodTypeMultiplier', labelKey: 'food.filters.sortMultiplier' },
  ];

  protected readonly nutrientFilterGroups: NutrientFilterGroup[] = [
    {
      labelKey: 'food.filters.groupCore',
      items: [
        { field: 'phenylalanine', labelKey: 'food.phenylalanine', unit: 'mg' },
        { field: 'protein', labelKey: 'food.protein', unit: 'g' },
        { field: 'calories', labelKey: 'food.calories', unit: 'kcal' },
        { field: 'foodTypeMultiplier', labelKey: 'foodType.multiplier', unit: 'mg/g' },
      ],
    },
    {
      labelKey: 'food.filters.groupFats',
      items: [
        { field: 'fat', labelKey: 'food.fat', unit: 'g' },
        { field: 'saturatedFat', labelKey: 'food.saturatedFat', unit: 'g' },
      ],
    },
    {
      labelKey: 'food.filters.groupCarbs',
      items: [
        { field: 'carbohydrates', labelKey: 'food.carbohydrates', unit: 'g' },
        { field: 'sugars', labelKey: 'food.sugars', unit: 'g' },
        { field: 'fiber', labelKey: 'food.fiber', unit: 'g' },
      ],
    },
    {
      labelKey: 'food.filters.groupMinerals',
      items: [
        { field: 'salt', labelKey: 'food.salt', unit: 'g' },
        { field: 'sodium', labelKey: 'food.sodium', unit: 'mg' },
      ],
    },
  ];

  protected readonly totalAvailableNutrients = this.nutrientFilterGroups.reduce(
    (sum, group) => sum + group.items.length,
    0,
  );

  protected readonly activeNutrientFields = computed(
    () => new Set(this.activeNutrientFilters().map((item) => item.field)),
  );

  protected readonly allNutrientFiltersAdded = computed(
    () => this.activeNutrientFilters().length >= this.totalAvailableNutrients,
  );

  protected readonly hasActiveFilters = computed(
    () =>
      this.onlyOwn() ||
      this.onlyPrivate() ||
      this.aspartameFilter() !== 'any' ||
      this.gelatinFilter() !== 'any' ||
      this.sortField() !== '' ||
      this.activeNutrientFilters().length > 0,
  );

  constructor() {
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe(() => {
        this.pageIndex.set(0);
        this.loadFoods();
      });

    this.nutrientFilterChange$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe(() => {
      if (this.activeNutrientFilters().some((item) => this.isRangeInvalid(item))) {
        return;
      }
      this.pageIndex.set(0);
      this.loadFoods();
    });
  }

  public ngOnInit(): void {
    this.loadFoods();
  }

  public clearSearch(): void {
    this.searchControl.setValue('');
  }

  public onSortFieldChange(field: string): void {
    this.sortField.set(field);
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public toggleSortDirection(): void {
    this.sortDirection.update((dir) => (dir === 'asc' ? 'desc' : 'asc'));
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public toggleOnlyOwn(): void {
    this.onlyOwn.update((val) => !val);
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public toggleOnlyPrivate(): void {
    this.onlyPrivate.update((val) => !val);
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public setAspartameFilter(state: TriStateFilter): void {
    if (this.aspartameFilter() === state) {
      return;
    }
    this.aspartameFilter.set(state);
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public setGelatinFilter(state: TriStateFilter): void {
    if (this.gelatinFilter() === state) {
      return;
    }
    this.gelatinFilter.set(state);
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public addNutrientFilter(def: NutrientFilterDefinition): void {
    if (this.activeNutrientFields().has(def.field)) {
      return;
    }
    this.activeNutrientFilters.update((list) => [...list, { ...def, min: null, max: null }]);
  }

  public removeNutrientFilter(field: NutrientFilterField): void {
    const existing = this.activeNutrientFilters().find((item) => item.field === field);
    this.activeNutrientFilters.update((list) => list.filter((item) => item.field !== field));

    if (existing && (existing.min !== null || existing.max !== null)) {
      this.pageIndex.set(0);
      this.loadFoods();
    }
  }

  public onNutrientBoundChange(
    field: NutrientFilterField,
    bound: 'min' | 'max',
    event: Event,
  ): void {
    const raw = (event.target as HTMLInputElement).value.trim();
    let parsed: number | null = null;
    if (raw !== '') {
      const num = Number(raw);
      if (!Number.isNaN(num) && num >= 0) {
        parsed = num;
      }
    }

    this.activeNutrientFilters.update((list) =>
      list.map((item) => (item.field === field ? { ...item, [bound]: parsed } : item)),
    );
    this.nutrientFilterChange$.next();
  }

  public isNutrientFilterActive(field: NutrientFilterField): boolean {
    return this.activeNutrientFields().has(field);
  }

  public isRangeInvalid(filter: ActiveNutrientFilter): boolean {
    return filter.min !== null && filter.max !== null && filter.min > filter.max;
  }

  public resetFilters(): void {
    this.onlyOwn.set(false);
    this.onlyPrivate.set(false);
    this.aspartameFilter.set('any');
    this.gelatinFilter.set('any');
    this.sortField.set('');
    this.sortDirection.set('asc');
    this.activeNutrientFilters.set([]);
    this.pageIndex.set(0);
    this.loadFoods();
  }

  public openCreateDialog(): void {
    this.dialog
      .open(FoodDialog, {
        width: '560px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result) {
          this.loadFoods();
        }
      });
  }

  public onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.loadFoods();
  }

  public onFoodChanged(): void {
    this.loadFoods();
  }

  private buildRsqlQuery(): string | undefined {
    const builder = RsqlBuilder.create();

    const addAndIfNeeded = (): void => {
      if (!builder.isEmpty()) {
        builder.and();
      }
    };

    const search = this.searchControl.value.trim();
    if (search) {
      builder.group((groupBuilder) => {
        groupBuilder.ilike('name', search).or().ilike('foodTypeName', search);
      });
    }

    if (this.onlyOwn()) {
      addAndIfNeeded();
      builder.eq('own', true);
    }

    if (this.onlyPrivate()) {
      addAndIfNeeded();
      builder.eq('isPrivate', true);
    }

    const aspartame = this.aspartameFilter();
    if (aspartame === 'exclude') {
      addAndIfNeeded();
      builder.eq('containsAspartame', false);
    } else if (aspartame === 'include') {
      addAndIfNeeded();
      builder.eq('containsAspartame', true);
    }

    const gelatin = this.gelatinFilter();
    if (gelatin === 'exclude') {
      addAndIfNeeded();
      builder.eq('containsGelatin', false);
    } else if (gelatin === 'include') {
      addAndIfNeeded();
      builder.eq('containsGelatin', true);
    }

    for (const filter of this.activeNutrientFilters()) {
      if (this.isRangeInvalid(filter)) {
        continue;
      }
      if (filter.min !== null) {
        addAndIfNeeded();
        builder.ge(filter.field, filter.min);
      }
      if (filter.max !== null) {
        addAndIfNeeded();
        builder.le(filter.field, filter.max);
      }
    }

    const query = builder.build();
    return query.length > 0 ? query : undefined;
  }

  private buildSortParam(): string | undefined {
    const field = this.sortField();
    return field ? `${field},${this.sortDirection()}` : undefined;
  }

  private loadFoods(): void {
    this.isLoading.set(true);
    const query = this.buildRsqlQuery();
    const sort = this.buildSortParam();

    this.foodService
      .getFoods({
        page: this.pageIndex(),
        size: this.pageSize(),
        query,
        sort,
      })
      .subscribe({
        next: (response) => {
          if (
            response.content.length === 0 &&
            this.pageIndex() > 0 &&
            response.page.totalElements > 0
          ) {
            this.pageIndex.set(this.pageIndex() - 1);
            this.loadFoods();
            return;
          }
          this.foods.set(response.content);
          this.totalElements.set(response.page.totalElements);
          this.isLoading.set(false);
        },
        error: () => {
          this.foods.set([]);
          this.totalElements.set(0);
          this.isLoading.set(false);
        },
      });
  }
}
