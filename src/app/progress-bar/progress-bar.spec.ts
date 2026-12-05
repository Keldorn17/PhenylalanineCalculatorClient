import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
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

  it('should fetch daily intake and update display values when refresh is triggered after mounting', () => {
    const targetDate = new Date(2026, 9, 15);
    dailyIntakeServiceMock.getDailyIntake.mockReturnValue(
      of({
        date: targetDate,
        consumedPhenylalanine: 275,
        dailyLimit: 600,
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
  });
});
