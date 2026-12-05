import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

export interface ProgressBarRefreshEvent {
  date: Date;
  timestamp: number;
}

@Injectable({
  providedIn: 'root',
})
export class ProgressBarService {
  private readonly activeDateSignal = signal<Date>(new Date());
  private readonly refreshSubject = new Subject<ProgressBarRefreshEvent>();

  public readonly activeDate = this.activeDateSignal.asReadonly();
  public readonly refreshEvent$ = this.refreshSubject.asObservable();

  public setActiveDate(date: Date): void {
    this.activeDateSignal.set(date);
  }

  public triggerRefresh(date?: Date): void {
    const targetDate = date ?? this.activeDateSignal();
    if (date) {
      this.activeDateSignal.set(date);
    }
    this.refreshSubject.next({
      date: targetDate,
      timestamp: Date.now(),
    });
  }
}
