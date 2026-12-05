import { describe, it, expect, beforeEach } from 'vitest';
import { ProgressBarRefreshEvent, ProgressBarService } from './progress-bar-service';

describe('ProgressBarService', () => {
  let service: ProgressBarService;

  beforeEach(() => {
    service = new ProgressBarService();
  });

  it('should emit refresh event with provided date and update activeDate', () => {
    const targetDate = new Date(2026, 9, 15);
    const events: ProgressBarRefreshEvent[] = [];
    const sub = service.refreshEvent$.subscribe((event) => events.push(event));

    service.triggerRefresh(targetDate);
    sub.unsubscribe();

    expect(service.activeDate()).toEqual(targetDate);
    expect(events).toHaveLength(1);
    expect(events[0].date).toEqual(targetDate);
  });

  it('should emit refresh event using current activeDate when no date is passed', () => {
    const viewedDate = new Date(2026, 9, 12);
    service.setActiveDate(viewedDate);

    const events: ProgressBarRefreshEvent[] = [];
    const sub = service.refreshEvent$.subscribe((event) => events.push(event));

    service.triggerRefresh();
    sub.unsubscribe();

    expect(events).toHaveLength(1);
    expect(events[0].date).toEqual(viewedDate);
  });

  it('should not replay prior refresh events to late subscribers', () => {
    const targetDate = new Date(2026, 9, 15);
    service.triggerRefresh(targetDate);

    const events: ProgressBarRefreshEvent[] = [];
    const sub = service.refreshEvent$.subscribe((event) => events.push(event));
    sub.unsubscribe();

    expect(events).toHaveLength(0);
  });
});
