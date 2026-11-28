import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ChartConfiguration, ChartData } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { AnalyticsService, ReportFilter } from '../../core/services/analytics.service';
import { ExportService } from '../../core/services/export.service';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { ThemeService } from '../../core/services/theme.service';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-reports',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule, BaseChartDirective, PageHeaderComponent],
  template: `
    <sf-page-header
      title="Reports & Analytics"
      subtitle="Analyze study time, assessment performance, consistency streaks, and export client-side reports."
    >
      <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="exportPdf()">
        <fa-icon icon="file-pdf" aria-hidden="true"></fa-icon>
        <span>Export PDF</span>
      </button>
      <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="exportExcel()">
        <fa-icon icon="file-excel" aria-hidden="true"></fa-icon>
        <span>Export Excel</span>
      </button>
      <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="exportCsv()">
        <fa-icon icon="file-csv" aria-hidden="true"></fa-icon>
        <span>Export CSV</span>
      </button>
    </sf-page-header>

    <!-- Filters -->
    <section class="sf-surface p-3 mb-4" aria-label="Report filters">
      <div class="row g-2 align-items-end">
        <div class="col-md-3">
          <label class="sf-label">Goal</label>
          <select class="sf-select" [ngModel]="goalId()" (ngModelChange)="goalId.set($event)">
            <option value="">All Goals</option>
            @for (g of goalService.goals(); track g.id) {
              <option [value]="g.id">{{ g.title }}</option>
            }
          </select>
        </div>
        <div class="col-md-3">
          <label class="sf-label">Category</label>
          <select class="sf-select" [ngModel]="category()" (ngModelChange)="category.set($event)">
            <option value="">All Categories</option>
            @for (c of goalService.categories(); track c.id) {
              <option [value]="c.name">{{ c.name }}</option>
            }
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label class="sf-label">From Date</label>
          <input type="date" class="sf-input" [ngModel]="dateFrom()" (ngModelChange)="dateFrom.set($event)" />
        </div>
        <div class="col-6 col-md-2">
          <label class="sf-label">To Date</label>
          <input type="date" class="sf-input" [ngModel]="dateTo()" (ngModelChange)="dateTo.set($event)" />
        </div>
        <div class="col-md-2">
          <button type="button" class="sf-btn sf-btn-secondary w-100" (click)="clearFilters()">
            Reset Filters
          </button>
        </div>
      </div>
    </section>

    <!-- Overview KPI Strip -->
    <section class="row g-3 mb-4" aria-label="Overview statistics">
      <div class="col-6 col-md-3">
        <article class="sf-surface p-3">
          <div class="small sf-text-muted">Total Hours</div>
          <div class="fs-4 fw-bold sf-tabular">{{ report().overview.totalHours }}h</div>
          <div class="small sf-text-secondary sf-tabular">Avg {{ report().overview.avgWeeklyHours }}h / week</div>
        </article>
      </div>
      <div class="col-6 col-md-3">
        <article class="sf-surface p-3">
          <div class="small sf-text-muted">Goal Completion</div>
          <div class="fs-4 fw-bold sf-tabular">{{ report().overview.goalCompletionRate }}%</div>
          <div class="small sf-text-secondary sf-tabular">{{ report().overview.completedGoalsCount }} / {{ report().overview.totalGoals }} goals</div>
        </article>
      </div>
      <div class="col-6 col-md-3">
        <article class="sf-surface p-3">
          <div class="small sf-text-muted">Flashcard Accuracy</div>
          <div class="fs-4 fw-bold sf-tabular">{{ report().overview.flashcardAccuracy }}%</div>
          <div class="small sf-text-secondary sf-tabular">Review rate {{ report().overview.reviewCompletionRate }}%</div>
        </article>
      </div>
      <div class="col-6 col-md-3">
        <article class="sf-surface p-3">
          <div class="small sf-text-muted">Study Streaks</div>
          <div class="fs-4 fw-bold sf-tabular">{{ report().overview.currentStreak }}d current</div>
          <div class="small sf-text-secondary sf-tabular">Longest: {{ report().overview.longestStreak }}d</div>
        </article>
      </div>
    </section>

    <!-- Time & Performance Charts -->
    <section class="row g-3 mb-4">
      <div class="col-lg-6">
        <article class="sf-surface p-4 h-100">
          <h2 class="h6 mb-3">Weekly Study Hours (Last 8 Weeks)</h2>
          <div style="height: 240px;">
            <canvas baseChart [data]="weeklyChartData()" [options]="barOptions()" type="bar"></canvas>
          </div>
        </article>
      </div>
      <div class="col-lg-6">
        <article class="sf-surface p-4 h-100">
          <h2 class="h6 mb-3">Assessment Scores Over Time</h2>
          @if (report().assessmentTrend.length > 0) {
            <div style="height: 240px;">
              <canvas baseChart [data]="assessmentLineData()" [options]="lineOptions()" type="line"></canvas>
            </div>
          } @else {
            <p class="small sf-text-muted py-5 text-center mb-0">Complete placement or progress assessments to plot score trends.</p>
          }
        </article>
      </div>
      <div class="col-lg-6">
        <article class="sf-surface p-4 h-100">
          <h2 class="h6 mb-3">Topic Mastery Distribution</h2>
          <div style="height: 240px;">
            <canvas baseChart [data]="masteryBarData()" [options]="barOptions()" type="bar"></canvas>
          </div>
        </article>
      </div>
      <div class="col-lg-6">
        <article class="sf-surface p-4 h-100">
          <h2 class="h6 mb-3">Learning Time by Goal (Hours)</h2>
          @if (report().hoursByGoal.length > 0) {
            <div style="height: 240px;">
              <canvas baseChart [data]="goalHoursDoughnutData()" [options]="doughnutOptions()" type="doughnut"></canvas>
            </div>
          } @else {
            <p class="small sf-text-muted py-5 text-center mb-0">No goal sessions recorded in this filter range.</p>
          }
        </article>
      </div>
    </section>

    <!-- Consistency Heatmap -->
    <section class="sf-surface p-4 mb-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 class="h6 mb-0">84-Day Consistency Heatmap</h2>
        <div class="sf-meta-inline">
          <span class="sf-tabular">Active days: {{ report().overview.activeDayCount }}</span>
          <span aria-hidden="true">·</span>
          <span class="sf-tabular">Missed (last 30d): {{ report().overview.missedDaysLast30 }}</span>
          <span aria-hidden="true">·</span>
          <span class="sf-tabular">Overdue reviews: {{ report().overview.overdueReviews }}</span>
        </div>
      </div>
      <div class="d-flex flex-wrap gap-1" role="img" aria-label="84 day study consistency heatmap">
        @for (cell of report().heatmap; track cell.date) {
          <div
            class="rounded-1"
            style="width: 16px; height: 16px;"
            [style.background-color]="heatmapColor(cell.intensity)"
            [title]="cell.date + ': ' + cell.minutes + ' minutes'"
          ></div>
        }
      </div>
    </section>

    <!-- Strongest / Weakest Topics + Per-Goal Report -->
    <div class="row g-3">
      <div class="col-lg-5">
        <article class="sf-surface p-4 h-100">
          <h2 class="h6 mb-3">Strongest &amp; Weakest Topics</h2>
          <div class="small fw-semibold sf-status-success mb-1">Strongest Topics</div>
          @for (t of report().strongestTopics; track t.id) {
            <div class="d-flex justify-content-between small py-1">
              <span class="sf-truncate">{{ t.title }}</span>
              <span class="sf-mono">{{ t.knowledgeLevel }} ({{ t.confidenceRating }}/5)</span>
            </div>
          } @empty {
            <p class="small sf-text-muted">No topics recorded yet.</p>
          }

          <div class="small fw-semibold sf-status-warning mt-3 mb-1">Needs Attention</div>
          @for (t of report().weakestTopics; track t.id) {
            <div class="d-flex justify-content-between small py-1">
              <span class="sf-truncate">{{ t.title }}</span>
              <span class="sf-mono">{{ t.knowledgeLevel }} ({{ t.confidenceRating }}/5)</span>
            </div>
          } @empty {
            <p class="small sf-text-muted">No topics recorded yet.</p>
          }
        </article>
      </div>

      <div class="col-lg-7">
        <article class="sf-surface p-4 h-100">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h2 class="h6 mb-0">Goal Progress Report</h2>
            <select class="sf-select sf-btn-sm" style="width: auto;" [ngModel]="selectedReportGoalId()" (ngModelChange)="selectedReportGoalId.set($event)">
              <option value="">Select a Goal...</option>
              @for (g of goalService.goals(); track g.id) {
                <option [value]="g.id">{{ g.title }}</option>
              }
            </select>
          </div>
          @if (goalReport(); as gr) {
            <div class="row g-2 small">
              <div class="col-6"><strong>Knowledge Progression:</strong> {{ gr.initialLevel }} → {{ gr.currentLevel }}</div>
              <div class="col-6"><strong>Hours:</strong> {{ gr.totalHours }}h / {{ gr.estimatedHours }}h</div>
              <div class="col-6"><strong>Skills Done:</strong> {{ gr.completedSkills }} / {{ gr.totalSkills }}</div>
              <div class="col-6"><strong>Topics Done:</strong> {{ gr.completedTopics }} / {{ gr.totalTopics }}</div>
              <div class="col-6"><strong>Tasks Remaining:</strong> {{ gr.remainingTasks }}</div>
              <div class="col-6"><strong>Practical Projects:</strong> {{ gr.practicalProjectsCompleted }} / {{ gr.practicalProjectsTotal }}</div>
              <div class="col-12 mt-2">
                <strong>Identified Weak Topics:</strong>
                {{ gr.weakTopics.length > 0 ? gr.weakTopics.join(', ') : 'None flagged' }}
              </div>
            </div>
          } @else {
            <p class="small sf-text-muted mb-0">Select a goal above to inspect its full progress breakdown.</p>
          }
        </article>
      </div>
    </div>
  `,
})
export class ReportsComponent {
  private readonly analytics = inject(AnalyticsService);
  readonly goalService = inject(LearningGoalService);
  private readonly exporter = inject(ExportService);
  private readonly notifications = inject(NotificationService);
  private readonly theme = inject(ThemeService);

  readonly goalId = signal('');
  readonly category = signal('');
  readonly dateFrom = signal('');
  readonly dateTo = signal('');
  readonly selectedReportGoalId = signal('');

  readonly currentFilter = computed<ReportFilter>(() => ({
    goalId: this.goalId() || undefined,
    category: this.category() || undefined,
    dateFrom: this.dateFrom() || undefined,
    dateTo: this.dateTo() || undefined,
  }));

  readonly report = computed(() =>
    this.analytics.getFilteredReportData(this.currentFilter())
  );

  readonly goalReport = computed(() => {
    const id = this.selectedReportGoalId() || this.goalService.goals()[0]?.id;
    return id ? this.analytics.getGoalDetailedReport(id) : null;
  });

  readonly weeklyChartData = computed<ChartData<'bar'>>(() => ({
    labels: this.report().weeklySeries.map((w) => w.label),
    datasets: [
      {
        label: 'Hours',
        data: this.report().weeklySeries.map((w) => w.hours),
        backgroundColor: '#1d4ed8',
        borderRadius: 4,
      },
    ],
  }));

  readonly assessmentLineData = computed<ChartData<'line'>>(() => ({
    labels: this.report().assessmentTrend.map((a) => a.date),
    datasets: [
      {
        label: 'Score %',
        data: this.report().assessmentTrend.map((a) => a.score),
        borderColor: '#0f766e',
        backgroundColor: 'rgba(15, 118, 110, 0.15)',
        fill: true,
        tension: 0.25,
      },
    ],
  }));

  readonly masteryBarData = computed<ChartData<'bar'>>(() => ({
    labels: this.report().masteryDistribution.map((m) => m.level),
    datasets: [
      {
        label: 'Topics',
        data: this.report().masteryDistribution.map((m) => m.count),
        backgroundColor: ['#64748b', '#d97706', '#0369a1', '#1d4ed8', '#15803d'],
        borderRadius: 4,
      },
    ],
  }));

  readonly goalHoursDoughnutData = computed<ChartData<'doughnut'>>(() => ({
    labels: this.report().hoursByGoal.map((g) => g.title),
    datasets: [
      {
        data: this.report().hoursByGoal.map((g) => g.hours),
        backgroundColor: ['#1d4ed8', '#0f766e', '#7c3aed', '#d97706', '#db2777'],
        borderWidth: 0,
      },
    ],
  }));

  readonly barOptions = computed<ChartConfiguration<'bar'>['options']>(() => {
    const tick = this.theme.theme() === 'dark' ? '#94a3b8' : '#64748b';
    const grid = this.theme.theme() === 'dark' ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.22)';
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: tick }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: tick }, grid: { color: grid } },
      },
    };
  });

  readonly lineOptions = computed<ChartConfiguration<'line'>['options']>(() => {
    const tick = this.theme.theme() === 'dark' ? '#94a3b8' : '#64748b';
    const grid = this.theme.theme() === 'dark' ? 'rgba(148,163,184,0.14)' : 'rgba(148,163,184,0.22)';
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: tick }, grid: { display: false } },
        y: { min: 0, max: 100, ticks: { color: tick }, grid: { color: grid } },
      },
    };
  });

  readonly doughnutOptions = computed<ChartConfiguration<'doughnut'>['options']>(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: this.theme.theme() === 'dark' ? '#cbd5e1' : '#475569' },
      },
    },
  }));

  heatmapColor(intensity: 0 | 1 | 2 | 3 | 4): string {
    const isDark = this.theme.theme() === 'dark';
    const lightMap = ['#e2e8f0', '#bfdbfe', '#60a5fa', '#2563eb', '#1e3a8a'];
    const darkMap = ['#1e293b', '#1e3a8a', '#1d4ed8', '#3b82f6', '#60a5fa'];
    return (isDark ? darkMap : lightMap)[intensity];
  }

  clearFilters(): void {
    this.goalId.set('');
    this.category.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
  }

  exportPdf(): void {
    this.exporter.exportReportPdf(this.currentFilter());
    this.notifications.success('PDF report downloaded');
  }

  exportExcel(): void {
    this.exporter.exportReportExcel(this.currentFilter());
    this.notifications.success('Excel workbook downloaded');
  }

  exportCsv(): void {
    this.exporter.exportReportCsv(this.currentFilter());
    this.notifications.success('CSV export downloaded');
  }
}
