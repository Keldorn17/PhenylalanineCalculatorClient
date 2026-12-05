import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { of, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { DailyIntakeService } from '../daily-intake/daily-intake-service';
import { UserService } from '../user/user-service';
import { ProgressBar } from './progress-bar';
import { ProgressBarService } from './progress-bar-service';

describe('ProgressBar', () => {
  let progressBarService: ProgressBarService;
  let dailyIntakeServiceMock: { getDailyIntake: ReturnType<typeof vi.fn> };
  let userServiceMock: { getUser: ReturnType<typeof vi.fn> };
  let dialogMock: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    dailyIntakeServiceMock = {
      getDailyIntake: vi.fn(),
    };
    userServiceMock = {
      getUser: vi.fn(),
    };
    dialogMock = {
      open: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [ProgressBar],
      providers: [
        provideTranslateService(),
        ProgressBarService,
        { provide: DailyIntakeService, useValue: dailyIntakeServiceMock },
        { provide: UserService, useValue: userServiceMock },
        { provide: MatDialog, useValue: dialogMock },
      ],
    });

    progressBarService = TestBed.inject(ProgressBarService);
  });

  it('should not replay a refresh event triggered before mounting', () => {
    const yesterday = new Date(2026, 9, 14);
    dailyIntakeServiceMock.getDailyIntake.mockReturnValue(
      of({
        date: yesterday,
        consumedPhenylalanine: 999,
        dailyLimit: 500,
      }),
    );

    progressBarService.triggerRefresh(yesterday);

    const fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('current', 120);
    fixture.componentRef.setInput('total', 500);
    fixture.detectChanges();

    expect(dailyIntakeServiceMock.getDailyIntake).not.toHaveBeenCalled();
    expect(fixture.componentInstance.displayCurrent()).toBe(120);
    expect(fixture.componentInstance.displayTotal()).toBe(500);
  });

  it('should fetch daily intake and update display values including nutrition and warnings on refresh', () => {
    const targetDate = new Date(2026, 9, 15);
    const nutrition = { calories: 1200, protein: 14, fat: 30 };
    const warnings = {
      containsAspartame: true,
      aspartameEntryCount: 2,
      containsGelatin: false,
      gelatinEntryCount: 0,
    };
    dailyIntakeServiceMock.getDailyIntake.mockReturnValue(
      of({
        date: targetDate,
        consumedPhenylalanine: 275,
        dailyLimit: 600,
        nutrition,
        warnings,
      }),
    );

    const fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('current', 120);
    fixture.componentRef.setInput('total', 500);
    fixture.detectChanges();

    progressBarService.triggerRefresh(targetDate);
    fixture.detectChanges();

    expect(dailyIntakeServiceMock.getDailyIntake).toHaveBeenCalledTimes(1);
    expect(dailyIntakeServiceMock.getDailyIntake).toHaveBeenCalledWith(targetDate);
    expect(fixture.componentInstance.displayCurrent()).toBe(275);
    expect(fixture.componentInstance.displayTotal()).toBe(600);
    expect(fixture.componentInstance.displayNutrition()).toEqual(nutrition);
    expect(fixture.componentInstance.displayWarnings()).toEqual(warnings);
  });

  it('should reset nutrition and warnings to null when refresh fails', () => {
    const targetDate = new Date(2026, 9, 16);
    dailyIntakeServiceMock.getDailyIntake.mockReturnValue(throwError(() => new Error('Not found')));
    userServiceMock.getUser.mockReturnValue(of({ dailyLimit: 550 }));

    const fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('current', 120);
    fixture.componentRef.setInput('total', 500);
    fixture.componentRef.setInput('nutrition', { calories: 800, protein: 10 });
    fixture.componentRef.setInput('warnings', { containsAspartame: true, aspartameEntryCount: 1 });
    fixture.detectChanges();

    progressBarService.triggerRefresh(targetDate);
    fixture.detectChanges();

    expect(fixture.componentInstance.displayCurrent()).toBe(0);
    expect(fixture.componentInstance.displayTotal()).toBe(550);
    expect(fixture.componentInstance.displayNutrition()).toBeNull();
    expect(fixture.componentInstance.displayWarnings()).toBeNull();
  });

  it('should hide details toggle when showDetailsToggle is false', () => {
    const fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('current', 120);
    fixture.componentRef.setInput('total', 500);
    fixture.componentRef.setInput('warnings', {
      containsAspartame: true,
      aspartameEntryCount: 1,
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.details-toggle-btn')).toBeNull();
    expect(el.querySelector('.footer-warnings')).toBeNull();
    expect(el.querySelector('daily-intake-details')).toBeNull();
  });

  it('should show collapsed warning chips and toggle daily intake details when showDetailsToggle is true', () => {
    const fixture = TestBed.createComponent(ProgressBar);
    fixture.componentRef.setInput('current', 120);
    fixture.componentRef.setInput('total', 500);
    fixture.componentRef.setInput('showDetailsToggle', true);
    fixture.componentRef.setInput('nutrition', { calories: 1100, protein: 12, carbohydrates: 150 });
    fixture.componentRef.setInput('warnings', {
      containsAspartame: true,
      aspartameEntryCount: 1,
      containsGelatin: true,
      gelatinEntryCount: 2,
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.details-toggle-btn')).not.toBeNull();
    expect(el.querySelectorAll('.footer-warnings .warning-chip').length).toBe(2);
    expect(el.querySelector('daily-intake-details')).toBeNull();

    el.querySelector<HTMLButtonElement>('.details-toggle-btn')?.click();
    fixture.detectChanges();

    expect(el.querySelector('.footer-warnings')).toBeNull();
    expect(el.querySelector('daily-intake-details')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('.details-toggle-btn')?.click();
    fixture.detectChanges();

    expect(el.querySelector('.footer-warnings')).not.toBeNull();
    expect(el.querySelector('daily-intake-details')).toBeNull();
  });
});
