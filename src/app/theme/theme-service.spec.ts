import { describe, it, expect, beforeEach } from 'vitest';
import { ThemeService } from './theme-service';

describe('ThemeService', () => {
  let service: ThemeService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark', 'cc--darkmode');
    document.documentElement.removeAttribute('data-theme');
    service = new ThemeService();
  });

  it('should initialize theme state', () => {
    expect(typeof service.isDark()).toBe('boolean');
  });

  it('should toggle theme correctly', () => {
    const initial = service.isDark();
    service.toggleTheme();
    expect(service.isDark()).toBe(!initial);
    expect(localStorage.getItem('theme')).toBe(!initial ? 'dark' : 'light');
  });

  it('should set theme explicitly', () => {
    service.setTheme(true);
    expect(service.isDark()).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('cc--darkmode')).toBe(true);

    service.setTheme(false);
    expect(service.isDark()).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.documentElement.classList.contains('cc--darkmode')).toBe(false);
  });
});
