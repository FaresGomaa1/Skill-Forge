import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { BackupValidationResult, ThemeMode } from '../../core/models';
import { BackupService } from '../../core/services/backup.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { LocalStorageService } from '../../core/storage/local-storage.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { PwaInstallButtonComponent } from '../../shared/components/pwa-install-button.component';

@Component({
  selector: 'sf-settings',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule, PageHeaderComponent, PwaInstallButtonComponent],
  template: `
    <sf-page-header
      title="Settings & Data Management"
      subtitle="Customize theme and study defaults, inspect local storage usage, and export or restore JSON backups."
    >
      <sf-pwa-install-button></sf-pwa-install-button>
    </sf-page-header>

    <div class="row g-4">
      <!-- Preferences & Theme -->
      <div class="col-lg-6">
        <form (ngSubmit)="savePreferences()" class="sf-surface p-4 h-100">
          <h2 class="h5 mb-3">Workspace &amp; Study Preferences</h2>
          <div class="row g-3">
            <div class="col-12">
              <label class="sf-label">Display Name</label>
              <input type="text" class="sf-input" name="learnerName" [(ngModel)]="prefs.learnerName" />
            </div>
            <div class="col-md-6">
              <label class="sf-label">Theme</label>
              <select
                class="sf-select"
                name="theme"
                [ngModel]="themeService.theme()"
                (ngModelChange)="changeTheme($event)"
              >
                <option value="light">Light Theme</option>
                <option value="dark">Dark Theme</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="sf-label">Weekly Target Hours</label>
              <input type="number" min="1" max="100" class="sf-input" name="weeklyTarget" [(ngModel)]="prefs.weeklyTargetHours" />
            </div>
            <div class="col-md-6">
              <label class="sf-label">Pomodoro Focus (mins)</label>
              <input type="number" min="5" max="120" class="sf-input" name="pomoFocus" [(ngModel)]="prefs.defaultPomodoroFocusMinutes" />
            </div>
            <div class="col-md-6">
              <label class="sf-label">Pomodoro Break (mins)</label>
              <input type="number" min="1" max="45" class="sf-input" name="pomoBreak" [(ngModel)]="prefs.defaultPomodoroBreakMinutes" />
            </div>
            <div class="col-12">
              <label class="sf-label">Spaced Repetition Default Intervals (days, comma-separated)</label>
              <input type="text" class="sf-input sf-mono" name="srIntervals" [(ngModel)]="intervalsText" />
            </div>
          </div>
          <div class="mt-3">
            <button type="submit" class="sf-btn sf-btn-primary">
              <fa-icon icon="check" aria-hidden="true"></fa-icon>
              <span>Save Preferences</span>
            </button>
          </div>
        </form>
      </div>

      <!-- Backup & Restore -->
      <div class="col-lg-6">
        <section class="sf-surface p-4 h-100">
          <h2 class="h5 mb-3">JSON Backup &amp; Restore</h2>
          <p class="small sf-text-secondary mb-3">
            Your workspace is stored locally in browser <code>localStorage</code> (Schema v{{ storage.usageStats().schemaVersion }}). Export regular JSON backups to protect against clearing site data or switching browsers.
          </p>

          <div class="sf-surface-subtle p-3 mb-3">
            <div class="d-flex justify-content-between small mb-1">
              <span>Local Storage Usage</span>
              <span class="sf-mono">{{ storage.usageStats().kbUsed }} KB ({{ storage.usageStats().usagePercentage }}%)</span>
            </div>
            <div class="sf-progress">
              <div class="sf-progress-fill" [style.width.%]="storage.usageStats().usagePercentage"></div>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-2 mb-3">
            <button type="button" class="sf-btn sf-btn-primary" (click)="exportBackup()">
              <fa-icon icon="download" aria-hidden="true"></fa-icon>
              <span>Export JSON Backup</span>
            </button>
            <label class="sf-btn sf-btn-secondary mb-0">
              <fa-icon icon="upload" aria-hidden="true"></fa-icon>
              <span>Import JSON Backup</span>
              <input type="file" accept="application/json,.json" class="d-none" (change)="onBackupSelected($event)" />
            </label>
          </div>

          @if (pendingValidation(); as val) {
            <div class="sf-surface-subtle p-3 mb-3">
              @if (!val.valid) {
                <div class="fw-semibold small sf-status-danger mb-1">Invalid Backup File</div>
                <ul class="small mb-2 ps-3">
                  @for (err of val.errors; track err) {
                    <li>{{ err }}</li>
                  }
                </ul>
                <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="pendingValidation.set(null)">
                  Dismiss
                </button>
              } @else {
                <div class="fw-semibold small sf-status-success mb-1">
                  Valid Backup Preview (Schema v{{ val.schemaVersion }})
                </div>
                <p class="small sf-text-secondary mb-2">
                  Goals: {{ val.summary?.goals }} · Skills: {{ val.summary?.skills }} · Topics: {{ val.summary?.topics }} · Sessions: {{ val.summary?.sessions }} · Flashcards: {{ val.summary?.flashcards }} · Projects: {{ val.summary?.projects }}
                </p>
                <div class="d-flex gap-2">
                  <button type="button" class="sf-btn sf-btn-primary sf-btn-sm" (click)="confirmRestore(val)">
                    Confirm &amp; Restore
                  </button>
                  <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="pendingValidation.set(null)">
                    Cancel
                  </button>
                </div>
              }
            </div>
          }

          <div class="sf-divider pt-3 mt-3 d-flex flex-wrap gap-2">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="loadSample()">
              <fa-icon icon="folder-open" aria-hidden="true"></fa-icon>
              <span>Load Sample Workspace</span>
            </button>
            <button type="button" class="sf-btn sf-btn-danger sf-btn-sm" (click)="resetWorkspace()">
              <fa-icon icon="trash" aria-hidden="true"></fa-icon>
              <span>Reset All Data</span>
            </button>
          </div>

          <p class="small sf-text-muted mt-3 mb-0">
            Note: Data in localStorage is not encrypted and is scoped to this browser origin. Offline PWA caching stores app shell assets separately from your localStorage data.
          </p>
        </section>
      </div>
    </div>
  `,
})
export class SettingsComponent {
  readonly storage = inject(LocalStorageService);
  readonly themeService = inject(ThemeService);
  private readonly backup = inject(BackupService);
  private readonly notifications = inject(NotificationService);

  readonly pendingValidation = signal<BackupValidationResult | null>(null);

  prefs = {
    learnerName: this.storage.settings().learnerName,
    weeklyTargetHours: this.storage.settings().weeklyTargetHours,
    defaultPomodoroFocusMinutes: this.storage.settings().defaultPomodoroFocusMinutes,
    defaultPomodoroBreakMinutes: this.storage.settings().defaultPomodoroBreakMinutes,
  };
  intervalsText = this.storage.settings().spacedRepetitionIntervals.join(', ');

  changeTheme(mode: ThemeMode): void {
    this.themeService.setTheme(mode);
  }

  savePreferences(): void {
    const intervals = this.intervalsText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n >= 1);

    const ok = this.storage.updateData((data) => ({
      ...data,
      settings: {
        ...data.settings,
        learnerName: this.prefs.learnerName.trim() || 'Learner',
        weeklyTargetHours: Math.max(1, Number(this.prefs.weeklyTargetHours) || 10),
        defaultPomodoroFocusMinutes: Math.max(5, Number(this.prefs.defaultPomodoroFocusMinutes) || 25),
        defaultPomodoroBreakMinutes: Math.max(1, Number(this.prefs.defaultPomodoroBreakMinutes) || 5),
        spacedRepetitionIntervals: intervals.length >= 3 ? intervals : [1, 3, 7, 14, 30],
      },
    }));

    if (ok) {
      this.notifications.success('Preferences saved');
    }
  }

  exportBackup(): void {
    this.backup.exportBackupJson();
    this.notifications.success('Backup JSON exported');
  }

  onBackupSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      this.pendingValidation.set(this.backup.validateBackup(text));
    };
    reader.readAsText(file);
  }

  async confirmRestore(val: BackupValidationResult): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Replace current workspace?',
      text: 'This will overwrite your current local records with the validated backup file.',
      confirmText: 'Restore Backup',
      destructive: true,
    });
    if (!ok) return;

    if (this.backup.applyValidatedBackup(val)) {
      this.pendingValidation.set(null);
      this.notifications.success('Backup restored successfully');
    } else {
      this.notifications.error('Restore failed');
    }
  }

  async loadSample(): Promise<void> {
    if (this.storage.data().learningGoals.length > 0) {
      const ok = await this.notifications.confirm({
        title: 'Replace existing data with sample workspace?',
        text: 'Export a JSON backup first if you want to keep your current goals and sessions.',
        confirmText: 'Load Sample',
        destructive: true,
      });
      if (!ok) return;
    }
    this.storage.loadSampleWorkspace();
    this.notifications.success('Sample workspace loaded');
  }

  async resetWorkspace(): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Reset all workspace data?',
      text: 'This permanently erases all local goals, roadmaps, sessions, flashcards, and projects.',
      confirmText: 'Erase Everything',
      destructive: true,
    });
    if (!ok) return;
    this.storage.resetWorkspace();
    this.notifications.info('Workspace reset to empty state');
  }
}
