import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { AnalyticsService } from '../../core/services/analytics.service';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { RoadmapService } from '../../core/services/roadmap.service';
import { ThemeService } from '../../core/services/theme.service';
import { LocalStorageService } from '../../core/storage/local-storage.service';
import { formatMinutesHuman } from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusLabelComponent } from '../../shared/components/status-label.component';

@Component({
  selector: 'sf-dashboard',
  standalone: true,
  imports: [
    RouterLink,
    FontAwesomeModule,
    BaseChartDirective,
    PageHeaderComponent,
    EmptyStateComponent,
    StatusLabelComponent,
  ],
  template: `
    <sf-page-header
      title="Learning Dashboard"
      subtitle="Live overview of your goals, study consistency, upcoming tasks, and spaced reviews."
    >
      <a routerLink="/sessions" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
        <fa-icon icon="play" aria-hidden="true"></fa-icon>
        <span>Start Session</span>
      </a>
      <a routerLink="/review-center" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
        <fa-icon icon="calendar-check" aria-hidden="true"></fa-icon>
        <span>Review Due ({{ metrics().dueTodayReviews + metrics().overdueReviews }})</span>
      </a>
      <a routerLink="/goals/new" class="sf-btn sf-btn-primary sf-btn-sm text-decoration-none">
        <fa-icon icon="plus" aria-hidden="true"></fa-icon>
        <span>Create Goal</span>
      </a>
    </sf-page-header>

    @if (metrics().totalGoals === 0 && metrics().recentSessions.length === 0) {
      <sf-empty-state
        icon="bullseye"
        title="Your learning workspace is ready"
        description="Create your first learning goal or load a sample multi-domain workspace to explore roadmaps, active recall, spaced repetition, and analytics."
        actionLabel="Create First Goal"
        actionIcon="plus"
        (actionClick)="navigateToCreate()"
      >
        <button
          type="button"
          class="sf-btn sf-btn-secondary"
          (click)="loadSample()"
        >
          <fa-icon icon="folder-open" aria-hidden="true"></fa-icon>
          <span>Load Sample Workspace</span>
        </button>
      </sf-empty-state>
    } @else {
      <!-- KPI Grid -->
      <section aria-label="Key learning metrics" class="row g-3 mb-4">
        <div class="col-6 col-md-4 col-xl">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Active / Total Goals</div>
            <div class="fs-4 fw-bold sf-tabular">
              {{ metrics().activeGoals }} <span class="fs-6 fw-normal sf-text-muted">/ {{ metrics().totalGoals }}</span>
            </div>
            <div class="small sf-text-secondary mt-1 sf-tabular">
              {{ metrics().completedGoals }} completed
            </div>
          </article>
        </div>
        <div class="col-6 col-md-4 col-xl">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Total Study Time</div>
            <div class="fs-4 fw-bold sf-tabular">{{ metrics().totalHours }}h</div>
            <div class="small sf-text-secondary mt-1 sf-tabular">
              {{ metrics().hoursThisWeek }}h this week
            </div>
          </article>
        </div>
        <div class="col-6 col-md-4 col-xl">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Learning Streak</div>
            <div class="fs-4 fw-bold sf-tabular">{{ metrics().currentStreak }}d</div>
            <div class="small sf-text-secondary mt-1 sf-tabular">
              Longest: {{ metrics().longestStreak }}d
            </div>
          </article>
        </div>
        <div class="col-6 col-md-6 col-xl">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Overall Progress</div>
            <div class="fs-4 fw-bold sf-tabular">{{ metrics().overallProgress }}%</div>
            <div class="sf-progress mt-2">
              <div class="sf-progress-fill" [style.width.%]="metrics().overallProgress"></div>
            </div>
          </article>
        </div>
        <div class="col-12 col-md-6 col-xl">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Review Queue</div>
            <div class="d-flex align-items-baseline gap-3">
              <span class="fs-4 fw-bold sf-tabular">{{ metrics().dueTodayReviews }} due</span>
              @if (metrics().overdueReviews > 0) {
                <sf-status-label
                  [label]="metrics().overdueReviews + ' overdue'"
                  tone="danger"
                ></sf-status-label>
              } @else {
                <sf-status-label label="On track" tone="success"></sf-status-label>
              }
            </div>
            <div class="small sf-text-secondary mt-1 sf-tabular">
              {{ metrics().upcomingReviews }} upcoming scheduled
            </div>
          </article>
        </div>
      </section>

      <!-- Quick Actions Strip -->
      <section aria-label="Quick actions" class="sf-surface p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span class="small fw-semibold sf-text-secondary">Quick Actions</span>
        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/goals/new" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
            <fa-icon icon="bullseye" aria-hidden="true"></fa-icon>
            <span>New Goal</span>
          </a>
          <a routerLink="/sessions" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
            <fa-icon icon="clock" aria-hidden="true"></fa-icon>
            <span>Log / Start Session</span>
          </a>
          <a routerLink="/resources" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
            <fa-icon icon="book" aria-hidden="true"></fa-icon>
            <span>Add Resource</span>
          </a>
          <a routerLink="/review-center" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
            <fa-icon icon="brain" aria-hidden="true"></fa-icon>
            <span>Review Due Topics</span>
          </a>
          <a routerLink="/reports" class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none">
            <fa-icon icon="chart-column" aria-hidden="true"></fa-icon>
            <span>View Reports</span>
          </a>
        </div>
      </section>

      <!-- Charts Row -->
      <section aria-label="Learning activity visualizations" class="row g-3 mb-4">
        <div class="col-lg-5">
          <article class="sf-surface p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h6 mb-0">Daily Learning Hours (14 Days)</h2>
              <span class="small sf-text-muted sf-tabular">{{ metrics().hoursThisWeek }}h / 7d</span>
            </div>
            <div style="height: 230px;">
              <canvas
                baseChart
                [data]="weeklyBarData()"
                [options]="barOptions()"
                type="bar"
              ></canvas>
            </div>
          </article>
        </div>

        <div class="col-lg-4">
          <article class="sf-surface p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h6 mb-0">Goal Progress (%)</h2>
              <a routerLink="/goals" class="small text-decoration-none sf-text-accent">All Goals</a>
            </div>
            @if (reportData().hoursByGoal.length > 0) {
              <div style="height: 230px;">
                <canvas
                  baseChart
                  [data]="goalProgressData()"
                  [options]="horizontalBarOptions()"
                  type="bar"
                ></canvas>
              </div>
            } @else {
              <p class="small sf-text-muted py-5 text-center mb-0">No active goals to chart yet.</p>
            }
          </article>
        </div>

        <div class="col-lg-3">
          <article class="sf-surface p-4 h-100">
            <h2 class="h6 mb-3">Time by Category</h2>
            @if (reportData().hoursByCategory.length > 0) {
              <div style="height: 230px;">
                <canvas
                  baseChart
                  [data]="categoryDoughnutData()"
                  [options]="doughnutOptions()"
                  type="doughnut"
                ></canvas>
              </div>
            } @else {
              <p class="small sf-text-muted py-5 text-center mb-0">Log a session to view category distribution.</p>
            }
          </article>
        </div>
      </section>

      <!-- Tasks & Recent Activity -->
      <section class="row g-3">
        <div class="col-lg-6">
          <article class="sf-surface p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h6 mb-0">Upcoming Learning Tasks</h2>
              <a routerLink="/roadmap" class="small text-decoration-none sf-text-accent">Open Roadmap</a>
            </div>
            @if (metrics().upcomingTasks.length === 0) {
              <p class="small sf-text-muted mb-0">
                No pending tasks. Add skills, topics, and tasks inside the Roadmap module.
              </p>
            } @else {
              <div class="d-flex flex-column gap-2">
                @for (task of metrics().upcomingTasks; track task.id) {
                  <div class="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom" style="border-color: var(--sf-border) !important;">
                    <div class="min-w-0">
                      <div class="fw-medium small sf-truncate">{{ task.title }}</div>
                      <div class="sf-meta-inline">
                        <span>{{ goalTitle(task.goalId) }}</span>
                        <span aria-hidden="true">·</span>
                        <span>{{ task.priority }}</span>
                        @if (task.dueDate) {
                          <span aria-hidden="true">·</span>
                          <time [attr.datetime]="task.dueDate">Due {{ task.dueDate }}</time>
                        }
                      </div>
                    </div>
                    <button
                      type="button"
                      class="sf-btn sf-btn-secondary sf-btn-sm"
                      aria-label="Mark task completed"
                      (click)="completeTask(task.id)"
                    >
                      <fa-icon icon="check" aria-hidden="true"></fa-icon>
                      <span>Done</span>
                    </button>
                  </div>
                }
              </div>
            }
          </article>
        </div>

        <div class="col-lg-6">
          <article class="sf-surface p-4 h-100">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h2 class="h6 mb-0">Recent Learning Sessions</h2>
              <a routerLink="/sessions" class="small text-decoration-none sf-text-accent">View History</a>
            </div>
            @if (metrics().recentSessions.length === 0) {
              <p class="small sf-text-muted mb-0">
                No sessions logged yet. Start a live timer or log a past study block.
              </p>
            } @else {
              <div class="table-responsive">
                <table class="sf-table">
                  <thead>
                    <tr>
                      <th>Goal &amp; Activity</th>
                      <th>Date</th>
                      <th class="text-end">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (sess of metrics().recentSessions; track sess.id) {
                      <tr>
                        <td>
                          <div class="fw-medium small">{{ goalTitle(sess.goalId) }}</div>
                          <div class="small sf-text-muted">{{ sess.activityType }} · Focus {{ sess.focusLevel }}/5</div>
                        </td>
                        <td class="small sf-tabular">{{ sess.sessionDate }}</td>
                        <td class="text-end sf-mono small">{{ formatMins(sess.durationMinutes) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </article>
        </div>
      </section>
    }
  `,
})
export class DashboardComponent {
  private readonly analytics = inject(AnalyticsService);
  private readonly goalService = inject(LearningGoalService);
  private readonly roadmapService = inject(RoadmapService);
  private readonly storage = inject(LocalStorageService);
  private readonly notifications = inject(NotificationService);
  private readonly theme = inject(ThemeService);

  readonly metrics = this.analytics.dashboardMetrics;
  readonly reportData = computed(() => this.analytics.getFilteredReportData({}));

  readonly weeklyBarData = computed<ChartData<'bar'>>(() => {
    const series = this.reportData().dailySeries;
    return {
      labels: series.map((s) => s.label),
      datasets: [
        {
          label: 'Hours',
          data: series.map((s) => s.hours),
          backgroundColor: '#1d4ed8',
          borderRadius: 4,
        },
      ],
    };
  });

  readonly goalProgressData = computed<ChartData<'bar'>>(() => {
    const goals = this.reportData().hoursByGoal.slice(0, 6);
    return {
      labels: goals.map((g) => (g.title.length > 22 ? g.title.slice(0, 20) + '…' : g.title)),
      datasets: [
        {
          label: 'Progress %',
          data: goals.map((g) => g.progress),
          backgroundColor: '#0f766e',
          borderRadius: 4,
        },
      ],
    };
  });

  readonly categoryDoughnutData = computed<ChartData<'doughnut'>>(() => {
    const cats = this.reportData().hoursByCategory;
    return {
      labels: cats.map((c) => c.category),
      datasets: [
        {
          data: cats.map((c) => c.hours),
          backgroundColor: ['#1d4ed8', '#0f766e', '#7c3aed', '#d97706', '#db2777', '#0369a1'],
          borderWidth: 0,
        },
      ],
    };
  });

  readonly barOptions = computed<ChartConfiguration<'bar'>['options']>(() => {
    const isDark = this.theme.theme() === 'dark';
    const tick = isDark ? '#94a3b8' : '#64748b';
    const grid = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.22)';
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: tick, font: { size: 11 } }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: tick, font: { size: 11 } }, grid: { color: grid } },
      },
    };
  });

  readonly horizontalBarOptions = computed<ChartConfiguration<'bar'>['options']>(() => {
    const isDark = this.theme.theme() === 'dark';
    const tick = isDark ? '#94a3b8' : '#64748b';
    const grid = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.22)';
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { min: 0, max: 100, ticks: { color: tick }, grid: { color: grid } },
        y: { ticks: { color: tick, font: { size: 11 } }, grid: { display: false } },
      },
    };
  });

  readonly doughnutOptions = computed<ChartConfiguration<'doughnut'>['options']>(() => {
    const isDark = this.theme.theme() === 'dark';
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: isDark ? '#cbd5e1' : '#475569', boxWidth: 12, font: { size: 11 } },
        },
      },
    };
  });

  goalTitle(goalId: string): string {
    return this.goalService.getGoalById(goalId)?.title ?? 'Goal';
  }

  formatMins(mins: number): string {
    return formatMinutesHuman(mins);
  }

  completeTask(taskId: string): void {
    if (this.roadmapService.updateTaskStatus(taskId, 'Completed')) {
      this.notifications.success('Task completed', 'Goal progress updated automatically.');
    }
  }

  navigateToCreate(): void {
    window.location.assign('/goals/new');
  }

  loadSample(): void {
    if (this.storage.loadSampleWorkspace()) {
      this.notifications.success('Sample workspace loaded');
    }
  }
}
