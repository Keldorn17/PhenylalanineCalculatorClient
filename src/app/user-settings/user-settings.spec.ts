import { OverlayContainer } from '@angular/cdk/overlay';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth/auth-service';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { ThemeService } from '../theme/theme-service';
import { UserService } from '../user/user-service';
import { UserSettings } from './user-settings';

function createMocks() {
  const isAuthenticated = signal(true);
  const displayName = signal<string | null>('Dev User');
  const currentUser = signal({
    id: 'user-1',
    username: 'devuser',
    email: 'dev@example.com',
    dailyLimit: 500,
  });
  const isDark = signal(false);

  const authService = {
    isAuthenticated,
    displayName,
    login: vi.fn(),
    logout: vi.fn(),
    openAccountConsole: vi.fn(),
    deleteAccount: vi.fn().mockReturnValue(of(undefined)),
  };

  const userService = {
    currentUser,
    getUser: vi.fn().mockReturnValue(of(currentUser())),
  };

  const themeService = {
    isDark,
    toggleTheme: vi.fn(),
  };

  const dialogRef = {
    afterClosed: () => of(false),
  };

  const dialog = {
    open: vi.fn().mockReturnValue(dialogRef),
  };

  return { authService, userService, themeService, dialog };
}

function setup() {
  const mocks = createMocks();

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [UserSettings],
    providers: [
      provideTranslateService(),
      provideRouter([]),
      { provide: AuthService, useValue: mocks.authService },
      { provide: UserService, useValue: mocks.userService },
      { provide: ThemeService, useValue: mocks.themeService },
      { provide: MatDialog, useValue: mocks.dialog },
    ],
  });

  const fixture = TestBed.createComponent(UserSettings);
  const overlayContainer = TestBed.inject(OverlayContainer);
  fixture.detectChanges();

  const openMenu = () => {
    const trigger: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[mat-icon-button]');
    trigger.click();
    fixture.detectChanges();
    return overlayContainer.getContainerElement().querySelector('.floating-panel') as HTMLElement;
  };

  const findButtonByText = (root: HTMLElement, text: string) => {
    return Array.from(root.querySelectorAll('button')).find((btn) =>
      btn.textContent?.includes(text),
    ) as HTMLButtonElement | undefined;
  };

  return { fixture, overlayContainer, openMenu, findButtonByText, ...mocks };
}

describe('UserSettings', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('shows collapsed User Settings toggle and bottom Logout when opened', () => {
    const { openMenu, findButtonByText } = setup();
    const panel = openMenu();

    expect(panel).not.toBeNull();
    const userSettingsBtn = findButtonByText(panel, 'settings.userSettings');
    expect(userSettingsBtn).toBeDefined();
    expect(userSettingsBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(findButtonByText(panel, 'settings.manageAccount')).toBeUndefined();
    expect(findButtonByText(panel, 'settings.deactivate')).toBeUndefined();

    const menuButtons = Array.from(panel.querySelectorAll('button.menu-item'));
    const lastButton = menuButtons.at(-1);
    expect(lastButton?.textContent).toContain('common.logout');
  });

  it('expands and collapses Manage Account and Delete Account under User Settings', () => {
    const { fixture, openMenu, findButtonByText } = setup();
    const panel = openMenu();

    const userSettingsBtn = findButtonByText(panel, 'settings.userSettings')!;
    userSettingsBtn.click();
    fixture.detectChanges();

    expect(userSettingsBtn.getAttribute('aria-expanded')).toBe('true');
    expect(findButtonByText(panel, 'settings.manageAccount')).toBeDefined();
    expect(findButtonByText(panel, 'settings.deactivate')).toBeDefined();

    userSettingsBtn.click();
    fixture.detectChanges();

    expect(userSettingsBtn.getAttribute('aria-expanded')).toBe('false');
    expect(findButtonByText(panel, 'settings.manageAccount')).toBeUndefined();
    expect(findButtonByText(panel, 'settings.deactivate')).toBeUndefined();
  });

  it('opens account console and closes menu when clicking Manage Account', () => {
    const { fixture, overlayContainer, openMenu, findButtonByText, authService } = setup();
    const panel = openMenu();

    findButtonByText(panel, 'settings.userSettings')!.click();
    fixture.detectChanges();

    findButtonByText(panel, 'settings.manageAccount')!.click();
    fixture.detectChanges();

    expect(authService.openAccountConsole).toHaveBeenCalledTimes(1);
    expect(overlayContainer.getContainerElement().querySelector('.floating-panel')).toBeNull();
  });

  it('opens ConfirmDialog and closes menu when clicking Delete Account', () => {
    const { fixture, overlayContainer, openMenu, findButtonByText, dialog } = setup();
    const panel = openMenu();

    findButtonByText(panel, 'settings.userSettings')!.click();
    fixture.detectChanges();

    findButtonByText(panel, 'settings.deactivate')!.click();
    fixture.detectChanges();

    expect(dialog.open).toHaveBeenCalledWith(ConfirmDialog, expect.anything());
    expect(overlayContainer.getContainerElement().querySelector('.floating-panel')).toBeNull();
  });

  it('calls authService.logout and closes menu when clicking Logout', () => {
    const { fixture, overlayContainer, openMenu, findButtonByText, authService } = setup();
    const panel = openMenu();

    findButtonByText(panel, 'common.logout')!.click();
    fixture.detectChanges();

    expect(authService.logout).toHaveBeenCalledTimes(1);
    expect(overlayContainer.getContainerElement().querySelector('.floating-panel')).toBeNull();
  });

  it('resets User Settings submenu to collapsed when menu is closed and reopened', () => {
    const { fixture, openMenu, findButtonByText } = setup();
    let panel = openMenu();

    findButtonByText(panel, 'settings.userSettings')!.click();
    fixture.detectChanges();
    expect(findButtonByText(panel, 'settings.manageAccount')).toBeDefined();

    // Close menu via trigger button
    const trigger: HTMLButtonElement =
      fixture.nativeElement.querySelector('button[mat-icon-button]');
    trigger.click();
    fixture.detectChanges();

    // Reopen menu
    panel = openMenu();
    const userSettingsBtn = findButtonByText(panel, 'settings.userSettings');
    expect(userSettingsBtn?.getAttribute('aria-expanded')).toBe('false');
    expect(findButtonByText(panel, 'settings.manageAccount')).toBeUndefined();
    expect(findButtonByText(panel, 'settings.deactivate')).toBeUndefined();
  });
});
