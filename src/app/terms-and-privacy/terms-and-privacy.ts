import { Component, computed, inject } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { TranslateService } from '@ngx-translate/core';
import { Language } from '../user-settings/user-settings-types';

@Component({
  selector: 'terms-and-privacy',
  imports: [MatCardModule, MatIconModule, MatDividerModule],
  templateUrl: './terms-and-privacy.html',
  styleUrl: './terms-and-privacy.scss',
})
export class TermsAndPrivacy {
  private readonly translateService = inject(TranslateService);

  protected readonly currentLang = this.translateService.currentLang;
  protected readonly isHungarian = computed(() => this.currentLang() === 'hu');

  protected setLanguage(lang: Language): void {
    this.translateService.use(lang);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('lang', lang);
    }
  }
}
