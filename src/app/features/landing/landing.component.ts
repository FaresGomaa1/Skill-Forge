import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { LocalStorageService } from '../../core/storage/local-storage.service';

@Component({
  selector: 'sf-landing',
  standalone: true,
  imports: [RouterLink, FontAwesomeModule],
  template: `
    <div class="min-vh-100 d-flex flex-column" style="background-color: var(--sf-bg-canvas);">
      <header class="sf-topbar">
        <a routerLink="/welcome" class="d-flex align-items-center gap-2 text-decoration-none sf-text-primary fw-bold">
          <img src="/icon.svg" alt="SkillForge logo" width="28" height="28" class="rounded-2" />
          <span class="sf-display fs-5">SkillForge</span>
        </a>
        <nav class="d-none d-md-flex align-items-center gap-4 small fw-medium" aria-label="Public overview navigation">
          <a href="#principles" class="text-decoration-none sf-text-secondary">Principles</a>
          <a href="#architecture" class="text-decoration-none sf-text-secondary">Local Storage</a>
          <a routerLink="/reports" class="text-decoration-none sf-text-secondary">Analytics</a>
          <a routerLink="/settings" class="text-decoration-none sf-text-secondary">Backups</a>
        </nav>
        <div class="d-flex align-items-center gap-2">
          <button
            type="button"
            class="sf-btn sf-btn-ghost sf-btn-sm"
            aria-label="Toggle theme"
            (click)="theme.toggleTheme()"
          >
            <fa-icon [icon]="theme.theme() === 'light' ? 'moon' : 'sun'" aria-hidden="true"></fa-icon>
          </button>
          <a routerLink="/dashboard" class="sf-btn sf-btn-primary sf-btn-sm text-decoration-none">
            <span>Open Workspace</span>
            <fa-icon icon="arrow-right" aria-hidden="true"></fa-icon>
          </a>
        </div>
      </header>

      <main class="flex-grow-1">
        <section class="container py-5" style="max-width: 1100px;">
          <div class="row align-items-center g-4 py-4">
            <div class="col-lg-7">
              <p class="small fw-semibold sf-text-accent mb-2">
                Evidence-Based Personal Learning Management
              </p>
              <h1 class="display-6 fw-bold mb-3">
                Master any skill with structured roadmaps, active recall, and spaced practice.
              </h1>
              <p class="sf-text-secondary fs-6 mb-4" style="max-width: 60ch;">
                SkillForge organizes your learning goals across programming, languages, science, design, or professional certifications. Everything runs locally in your browser with zero accounts or cloud lock-in.
              </p>
              <div class="d-flex flex-wrap gap-2">
                <a routerLink="/dashboard" class="sf-btn sf-btn-primary text-decoration-none">
                  <span>Go to Dashboard</span>
                  <fa-icon icon="arrow-right" aria-hidden="true"></fa-icon>
                </a>
                <button
                  type="button"
                  class="sf-btn sf-btn-secondary"
                  (click)="loadDemoAndStart()"
                >
                  <fa-icon icon="folder-open" aria-hidden="true"></fa-icon>
                  <span>Load Sample Workspace</span>
                </button>
              </div>
            </div>
            <div class="col-lg-5">
              <article class="sf-surface p-4">
                <h2 class="h6 mb-3">Workspace Readiness</h2>
                <div class="d-flex flex-column gap-3">
                  <div class="d-flex justify-content-between small">
                    <span class="sf-text-secondary">Persistence Engine</span>
                    <span class="fw-semibold sf-mono">Browser localStorage (v1)</span>
                  </div>
                  <div class="sf-divider"></div>
                  <div class="d-flex justify-content-between small">
                    <span class="sf-text-secondary">Spaced Repetition</span>
                    <span class="fw-semibold">SM-2 Adaptive Intervals</span>
                  </div>
                  <div class="sf-divider"></div>
                  <div class="d-flex justify-content-between small">
                    <span class="sf-text-secondary">Portability</span>
                    <span class="fw-semibold">JSON Backup · PDF · Excel · CSV</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="principles" class="container py-5 border-top" style="max-width: 1100px; border-color: var(--sf-border) !important;">
          <h2 class="h4 mb-2">Seven Core Learning Principles in Action</h2>
          <p class="sf-text-secondary mb-4">
            Every principle corresponds to a dedicated operational module inside SkillForge.
          </p>
          <div class="row g-3">
            @for (p of principles; track p.num) {
              <div class="col-md-6 col-lg-4">
                <article class="sf-surface p-4 h-100">
                  <div class="small sf-mono sf-text-accent mb-1">{{ p.num }}</div>
                  <h3 class="h6 mb-2">{{ p.title }}</h3>
                  <p class="small sf-text-secondary mb-0">{{ p.summary }}</p>
                </article>
              </div>
            }
          </div>
        </section>

        <section id="architecture" class="container py-5 border-top" style="max-width: 1100px; border-color: var(--sf-border) !important;">
          <div class="sf-surface p-4">
            <h2 class="h5 mb-2">Local-First Privacy &amp; Limitations</h2>
            <p class="small sf-text-secondary mb-0">
              All goals, sessions, flashcards, and analytics are stored exclusively in your browser's localStorage. Clearing browser site data removes local records, and data does not automatically sync across devices. Use Settings to export regular JSON backups.
            </p>
          </div>
        </section>
      </main>

      <footer class="border-top py-4" style="border-color: var(--sf-border) !important;">
        <div class="container d-flex flex-wrap justify-content-between align-items-center gap-2 small sf-text-muted" style="max-width: 1100px;">
          <span>SkillForge Personal Learning Management System</span>
          <span>100% Frontend Angular Application</span>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  readonly theme = inject(ThemeService);
  private readonly storage = inject(LocalStorageService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  readonly principles = [
    {
      num: '01',
      title: 'Goal-Directed Learning',
      summary: 'Define motivation, expected outcomes, measurable criteria, and skill hierarchies.',
    },
    {
      num: '02',
      title: 'Prior Knowledge',
      summary: 'Run placement assessments to benchmark current mastery and detect gaps early.',
    },
    {
      num: '03',
      title: 'Retrieval Practice',
      summary: 'Attempt flashcards and custom quizzes before revealing explanations.',
    },
    {
      num: '04',
      title: 'Spaced Practice',
      summary: 'Schedule adaptive SM-2 review intervals with overdue and calendar tracking.',
    },
    {
      num: '05',
      title: 'Deliberate Practice',
      summary: 'Surface weak topics and low-accuracy items into targeted practice drills.',
    },
    {
      num: '06',
      title: 'Feedback & Reflection',
      summary: 'Capture structured session reflections and compare confidence across dates.',
    },
    {
      num: '07',
      title: 'Transfer of Learning',
      summary: 'Apply concepts in practical projects, deliverables, and real-world challenges.',
    },
  ];

  async loadDemoAndStart(): Promise<void> {
    const hasData = this.storage.data().learningGoals.length > 0;
    if (hasData) {
      const ok = await this.notifications.confirm({
        title: 'Replace existing workspace?',
        text: 'Loading sample data will replace your current local workspace records.',
        confirmText: 'Load Sample Data',
        destructive: true,
      });
      if (!ok) return;
    }
    this.storage.loadSampleWorkspace();
    this.notifications.success('Sample workspace loaded', 'Explore goals, roadmaps, sessions, and reviews.');
    this.router.navigate(['/dashboard']);
  }
}
