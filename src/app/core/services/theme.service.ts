import { effect, inject, Injectable } from '@angular/core';
import { ThemeMode } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly storage = inject(LocalStorageService);
  readonly theme = () => this.storage.settings().theme;

  constructor() {
    effect(() => {
      const mode = this.storage.settings().theme;
      this.applyThemeToDocument(mode);
    });
  }

  setTheme(mode: ThemeMode): void {
    this.storage.updateData((data) => ({
      ...data,
      settings: {
        ...data.settings,
        theme: mode,
      },
    }));
  }

  toggleTheme(): void {
    const next: ThemeMode = this.theme() === 'light' ? 'dark' : 'light';
    this.setTheme(next);
  }

  private applyThemeToDocument(mode: ThemeMode): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.setAttribute('data-theme', mode);
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }
}
