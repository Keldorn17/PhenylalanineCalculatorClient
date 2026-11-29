import { Routes } from '@angular/router';
import { authGuard } from './auth/guard/auth-guard';
import { authMatchGuard } from './auth/guard/auth-match-guard';
import { loginRedirectGuard, registerRedirectGuard } from './auth/guard/keycloak-redirect-guards';
import { getDailyIntakeResolver } from './home/home-resolver';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canMatch: [authMatchGuard],
    loadComponent: () => import('./home/home').then((m) => m.Home),
    resolve: {
      dailyIntake: getDailyIntakeResolver,
    },
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./landing/landing').then((m) => m.Landing),
  },
  {
    path: 'foods',
    loadComponent: () => import('./food/food').then((m) => m.Food),
    canActivate: [authGuard],
  },
  {
    path: 'food-types',
    loadComponent: () => import('./food-type/food-type').then((m) => m.FoodType),
    canActivate: [authGuard],
  },
  {
    path: 'login',
    loadComponent: () => import('./landing/landing').then((m) => m.Landing),
    canActivate: [loginRedirectGuard],
  },
  {
    path: 'register',
    loadComponent: () => import('./landing/landing').then((m) => m.Landing),
    canActivate: [registerRedirectGuard],
  },
  {
    path: 'terms-and-privacy',
    loadComponent: () =>
      import('./terms-and-privacy/terms-and-privacy').then((m) => m.TermsAndPrivacy),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
