import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { LearningSessionService } from '../../core/services/learning-session.service';
import { PwaService } from '../../core/services/pwa.service';
import { ReviewService } from '../../core/services/review.service';
import { ThemeService } from '../../core/services/theme.service';
import { LocalStorageService } from '../../core/storage/local-storage.service';
import { formatSecondsClock } from '../../core/utils/date.utils';
import { PwaInstallButtonComponent } from '../../shared/components/pwa-install-button.component';
import { ToastContainerComponent } from '../../shared/components/toast-container.component';

interface NavItem {
  label: string;
  route: string;
  icon: IconProp;
  badgeCount?: number;
}

@Component({
  selector: 'sf-main-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    FontAwesomeModule,
    ToastContainerComponent,
    PwaInstallButtonComponent,
  ],
  template: `
    <a href="#main-content" class="sf-skip-link">Skip to main content</a>

    <div class="sf-app-shell">
      <div
        class="sf-sidebar-backdrop"
        [class.is-visible]="mobileMenuOpen()"
        (click)="mobileMenuOpen.set(false)"
        aria-hidden="true"
      ></div>

      <aside
        class="sf-sidebar"
        [class.is-collapsed]="sidebarCollapsed()"
        [class.is-mobile-open]="mobileMenuOpen()"
        aria-label="Primary Sidebar"
      >
        <div
          class="d-flex align-items-center justify-content-between px-3 border-bottom"
          style="height: var(--sf-topbar-height); border-color: var(--sf-border) !important;"
        >
          <a
            routerLink="/dashboard"
            class="d-flex align-items-center gap-2 text-decoration-none sf-text-primary fw-bold text-nowrap overflow-hidden"
            (click)="mobileMenuOpen.set(false)"
          >
            <img
              src="/icon.svg"
              alt="SkillForge logo"
              width="28"
              height="28"
              class="rounded-2 flex-shrink-0"
            />
            @if (!sidebarCollapsed()) {
              <span class="sf-display fs-5">SkillForge</span>
            }
          </a>
          <button
            type="button"
            class="btn btn-sm border-0 sf-text-muted d-none d-lg-inline-flex align-items-center justify-content-center"
            [attr.aria-label]="sidebarCollapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
            (click)="toggleSidebar()"
          >
            <fa-icon
              [icon]="sidebarCollapsed() ? 'chevron-right' : 'chevron-left'"
              aria-hidden="true"
            ></fa-icon>
          </button>
          <button
            type="button"
            class="btn btn-sm border-0 sf-text-muted d-lg-none"
            aria-label="Close navigation menu"
            (click)="mobileMenuOpen.set(false)"
          >
            <fa-icon icon="xmark" aria-hidden="true"></fa-icon>
          </button>
        </div>

        <nav class="flex-grow-1 overflow-y-auto p-2 d-flex flex-column gap-1" aria-label="Main Navigation">
          @for (item of navItems(); track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="is-active"
              (click)="mobileMenuOpen.set(false)"
              class="sf-nav-link d-flex align-items-center justify-content-between gap-2 px-3 py-2 rounded-2 text-decoration-none"
              [title]="sidebarCollapsed() ? item.label : ''"
            >
              <span class="d-flex align-items-center gap-3 min-w-0">
                <fa-icon [icon]="item.icon" class="flex-shrink-0" style="width: 16px;" aria-hidden="true"></fa-icon>
                @if (!sidebarCollapsed()) {
                  <span class="sf-truncate">{{ item.label }}</span>
                }
              </span>
              @if (!sidebarCollapsed() && item.badgeCount && item.badgeCount > 0) {
                <span class="sf-mono small fw-semibold sf-text-accent">
                  {{ item.badgeCount }}
                </span>
              }
            </a>
          }
        </nav>

        <div class="p-2 border-top" style="border-color: var(--sf-border) !important;">
          <a
            routerLink="/welcome"
            (click)="mobileMenuOpen.set(false)"
            class="sf-nav-link d-flex align-items-center gap-3 px-3 py-2 rounded-2 text-decoration-none"
          >
            <fa-icon icon="book-open" class="flex-shrink-0" style="width: 16px;" aria-hidden="true"></fa-icon>
            @if (!sidebarCollapsed()) {
              <span class="sf-truncate">Methodology Guide</span>
            }
          </a>
        </div>
      </aside>

      <div class="sf-main-column">
        <header class="sf-topbar">
          <div class="d-flex align-items-center gap-3 min-w-0">
            <button
              type="button"
              class="sf-btn sf-btn-secondary sf-btn-sm d-lg-none"
              aria-label="Open navigation menu"
              (click)="mobileMenuOpen.set(true)"
            >
              <fa-icon icon="bars" aria-hidden="true"></fa-icon>
            </button>
            <span class="fw-semibold sf-text-primary sf-truncate d-none d-sm-inline">
              {{ storage.settings().learnerName }}'s Workspace
            </span>
            @if (sessionService.activeSession()) {
              <a
                routerLink="/sessions"
                class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none"
              >
                <fa-icon icon="clock" class="sf-status-info" aria-hidden="true"></fa-icon>
                <span class="sf-mono">{{ activeClockLabel() }}</span>
              </a>
            }
          </div>

          <div class="d-flex align-items-center gap-2 flex-shrink-0">
            @if (!pwa.isOnline()) {
              <span class="sf-status-text sf-status-warning me-2">
                <fa-icon icon="wifi" aria-hidden="true"></fa-icon>
                <span class="d-none d-md-inline">Offline Mode</span>
              </span>
            }
            <sf-pwa-install-button></sf-pwa-install-button>
            <button
              type="button"
              class="sf-btn sf-btn-ghost sf-btn-sm"
              [attr.aria-label]="theme.theme() === 'light' ? 'Switch to dark theme' : 'Switch to light theme'"
              (click)="theme.toggleTheme()"
            >
              <fa-icon [icon]="theme.theme() === 'light' ? 'moon' : 'sun'" aria-hidden="true"></fa-icon>
              <span class="d-none d-md-inline">{{ theme.theme() === 'light' ? 'Dark' : 'Light' }}</span>
            </button>
            <a routerLink="/goals/new" class="sf-btn sf-btn-primary sf-btn-sm text-decoration-none">
              <fa-icon icon="plus" aria-hidden="true"></fa-icon>
              <span>New Goal</span>
            </a>
          </div>
        </header>

        <main id="main-content" class="sf-content-viewport">
          @if (storage.storageError()) {
            <div class="sf-surface p-3 mb-4 d-flex align-items-center justify-content-between gap-3" role="alert">
              <div class="d-flex align-items-center gap-2 sf-status-danger">
                <fa-icon icon="circle-exclamation" aria-hidden="true"></fa-icon>
                <span class="small">{{ storage.storageError() }}</span>
              </div>
              <button
                type="button"
                class="sf-btn sf-btn-secondary sf-btn-sm"
                (click)="storage.clearError()"
              >
                Dismiss
              </button>
            </div>
          }

          <router-outlet></router-outlet>
        </main>
      </div>
    </div>

    <sf-toast-container></sf-toast-container>
  `,
  styles: [
    `
      .sf-nav-link {
        color: var(--sf-text-secondary);
        font-size: 0.875rem;
        font-weight: 500;
        min-height: 40px;
        transition: background-color var(--sf-duration-fast) var(--sf-ease),
          color var(--sf-duration-fast) var(--sf-ease);
      }

      .sf-nav-link:hover {
        background-color: var(--sf-bg-surface-hover);
        color: var(--sf-text-primary);
      }

      .sf-nav-link.is-active {
        background-color: var(--sf-accent-subtle);
        color: var(--sf-accent-text);
        font-weight: 600;
      }
    `,
  ],
})
export class MainLayoutComponent {
  readonly storage = inject(LocalStorageService);
  readonly theme = inject(ThemeService);
  readonly pwa = inject(PwaService);
  readonly reviewService = inject(ReviewService);
  readonly sessionService = inject(LearningSessionService);

  readonly mobileMenuOpen = signal(false);
  readonly sidebarCollapsed = computed(() => this.storage.settings().sidebarCollapsed);
  readonly activeClockLabel = computed(() =>
    formatSecondsClock(this.sessionService.activeElapsedSeconds())
  );

  readonly navItems = computed<NavItem[]>(() => [
    { label: 'Dashboard', route: '/dashboard', icon: 'gauge-high' },
    { label: 'My Goals', route: '/goals', icon: 'bullseye' },
    { label: 'Learning Roadmap', route: '/roadmap', icon: 'route' },
    { label: 'Assessments', route: '/assessments', icon: 'clipboard-check' },
    { label: 'Learning Sessions', route: '/sessions', icon: 'clock' },
    { label: 'Active Recall', route: '/active-recall', icon: 'brain' },
    {
      label: 'Review Center',
      route: '/review-center',
      icon: 'calendar-check',
      badgeCount: this.reviewService.actionRequiredCount(),
    },
    { label: 'Practice & Weaknesses', route: '/practice', icon: 'dumbbell' },
    { label: 'Practical Projects', route: '/projects', icon: 'hammer' },
    { label: 'Resources Library', route: '/resources', icon: 'book' },
    { label: 'Reports & Analytics', route: '/reports', icon: 'chart-column' },
    { label: 'Settings', route: '/settings', icon: 'gear' },
  ]);

  toggleSidebar(): void {
    this.storage.updateData((data) => ({
      ...data,
      settings: {
        ...data.settings,
        sidebarCollapsed: !data.settings.sidebarCollapsed,
      },
    }));
  }
}
