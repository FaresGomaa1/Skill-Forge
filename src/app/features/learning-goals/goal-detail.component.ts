import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { AnalyticsService } from '../../core/services/analytics.service';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { LearningSessionService } from '../../core/services/learning-session.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProjectService } from '../../core/services/project.service';
import { RoadmapService } from '../../core/services/roadmap.service';
import { formatMinutesHuman } from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusLabelComponent } from '../../shared/components/status-label.component';

@Component({
  selector: 'sf-goal-detail',
  standalone: true,
  imports: [
    RouterLink,
    FontAwesomeModule,
    PageHeaderComponent,
    EmptyStateComponent,
    StatusLabelComponent,
  ],
  template: `
    @if (!goal()) {
      <sf-empty-state
        icon="circle-exclamation"
        title="Learning Goal Not Found"
        description="The requested goal does not exist or may have been deleted."
        actionLabel="Back to Goals"
        actionIcon="arrow-left"
        (actionClick)="router.navigate(['/goals'])"
      ></sf-empty-state>
    } @else {
      <sf-page-header
        [title]="goal()!.title"
        [subtitle]="goal()!.description || 'Structured learning goal workspace'"
        [breadcrumbs]="[
          { label: 'Goals', route: '/goals' },
          { label: goal()!.title }
        ]"
      >
        <a
          [routerLink]="['/roadmap']"
          [queryParams]="{ goalId: goal()!.id }"
          class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none"
        >
          <fa-icon icon="route" aria-hidden="true"></fa-icon>
          <span>Roadmap</span>
        </a>
        <a
          [routerLink]="['/goals', goal()!.id, 'edit']"
          class="sf-btn sf-btn-primary sf-btn-sm text-decoration-none"
        >
          <fa-icon icon="pen-to-square" aria-hidden="true"></fa-icon>
          <span>Edit Goal</span>
        </a>
      </sf-page-header>

      <!-- Summary Strip -->
      <section class="row g-3 mb-4">
        <div class="col-md-3">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Status &amp; Priority</div>
            <div class="d-flex align-items-center justify-content-between">
              <sf-status-label [label]="goal()!.status" tone="info"></sf-status-label>
              <span class="small fw-semibold">{{ goal()!.priority }}</span>
            </div>
          </article>
        </div>
        <div class="col-md-3">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Computed Progress</div>
            <div class="fs-4 fw-bold sf-tabular">{{ goal()!.progressPercentage }}%</div>
            <div class="sf-progress mt-2">
              <div class="sf-progress-fill" [style.width.%]="goal()!.progressPercentage"></div>
            </div>
          </article>
        </div>
        <div class="col-md-3">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Hours Logged</div>
            <div class="fs-4 fw-bold sf-tabular">
              {{ goal()!.actualHours }}h
              <span class="fs-6 fw-normal sf-text-muted">/ {{ goal()!.estimatedHours }}h</span>
            </div>
          </article>
        </div>
        <div class="col-md-3">
          <article class="sf-surface p-3 h-100">
            <div class="small sf-text-muted mb-1">Knowledge Level</div>
            <div class="fw-semibold">
              {{ goal()!.initialKnowledgeLevel }} → {{ goal()!.currentKnowledgeLevel }}
            </div>
            <div class="small sf-text-secondary mt-1">
              Target: {{ goal()!.targetCompletionDate }}
            </div>
          </article>
        </div>
      </section>

      <div class="row g-3">
        <!-- Motivation & Outcome -->
        <div class="col-lg-6">
          <article class="sf-surface p-4 h-100">
            <h2 class="h6 mb-3">Purpose &amp; Success Criteria</h2>
            <div class="mb-3">
              <div class="small fw-semibold sf-text-muted">Motivation</div>
              <p class="small mb-0">{{ goal()!.motivation || 'Not specified.' }}</p>
            </div>
            <div class="mb-3">
              <div class="small fw-semibold sf-text-muted">Expected Outcome</div>
              <p class="small mb-0">{{ goal()!.expectedOutcome || 'Not specified.' }}</p>
            </div>
            <div class="sf-divider pt-3">
              <div class="small fw-semibold sf-text-muted mb-2">Measurable Criteria</div>
              @if (goal()!.successCriteria.length === 0) {
                <p class="small sf-text-muted mb-0">No criteria defined.</p>
              } @else {
                <div class="d-flex flex-column gap-2">
                  @for (c of goal()!.successCriteria; track c.id) {
                    <label class="d-flex align-items-start gap-2 small cursor-pointer">
                      <input
                        type="checkbox"
                        class="form-check-input mt-1"
                        [checked]="c.achieved"
                        (change)="toggleCriterion(c.id)"
                      />
                      <span [class.text-decoration-line-through]="c.achieved" [class.sf-text-muted]="c.achieved">
                        {{ c.description }}
                      </span>
                    </label>
                  }
                </div>
              }
            </div>
          </article>
        </div>

        <!-- Curriculum & Activity Snapshot -->
        <div class="col-lg-6">
          <article class="sf-surface p-4 h-100">
            <h2 class="h6 mb-3">Curriculum &amp; Execution Snapshot</h2>
            @if (detailReport(); as rep) {
              <div class="row g-2 mb-3 small">
                <div class="col-6">
                  <div class="sf-surface-subtle p-3">
                    <div class="sf-text-muted">Skills Completed</div>
                    <div class="fs-5 fw-bold sf-tabular">{{ rep.completedSkills }} / {{ rep.totalSkills }}</div>
                  </div>
                </div>
                <div class="col-6">
                  <div class="sf-surface-subtle p-3">
                    <div class="sf-text-muted">Topics Completed</div>
                    <div class="fs-5 fw-bold sf-tabular">{{ rep.completedTopics }} / {{ rep.totalTopics }}</div>
                  </div>
                </div>
                <div class="col-6">
                  <div class="sf-surface-subtle p-3">
                    <div class="sf-text-muted">Tasks Remaining</div>
                    <div class="fs-5 fw-bold sf-tabular">{{ rep.remainingTasks }}</div>
                  </div>
                </div>
                <div class="col-6">
                  <div class="sf-surface-subtle p-3">
                    <div class="sf-text-muted">Practical Projects</div>
                    <div class="fs-5 fw-bold sf-tabular">{{ rep.practicalProjectsCompleted }} / {{ rep.practicalProjectsTotal }}</div>
                  </div>
                </div>
              </div>
            }

            <div class="small fw-semibold sf-text-muted mb-2">Recent Sessions</div>
            @if (goalSessions().length === 0) {
              <p class="small sf-text-muted mb-0">No sessions recorded for this goal yet.</p>
            } @else {
              @for (s of goalSessions().slice(0, 4); track s.id) {
                <div class="d-flex justify-content-between small py-1 border-bottom" style="border-color: var(--sf-border) !important;">
                  <span>{{ s.sessionDate }} · {{ s.activityType }}</span>
                  <span class="sf-mono">{{ formatMins(s.durationMinutes) }}</span>
                </div>
              }
            }
          </article>
        </div>
      </div>
    }
  `,
})
export class GoalDetailComponent {
  private readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  private readonly sessionService = inject(LearningSessionService);
  private readonly analytics = inject(AnalyticsService);
  private readonly roadmap = inject(RoadmapService);
  private readonly projects = inject(ProjectService);
  private readonly notifications = inject(NotificationService);

  readonly goalId = computed(() => this.route.snapshot.paramMap.get('id') ?? '');
  readonly goal = computed(() => this.goalService.getGoalById(this.goalId()));
  readonly detailReport = computed(() => this.analytics.getGoalDetailedReport(this.goalId()));
  readonly goalSessions = computed(() =>
    this.sessionService.sessions().filter((s) => s.goalId === this.goalId())
  );

  constructor() {
    void this.roadmap;
    void this.projects;
  }

  toggleCriterion(criterionId: string): void {
    const id = this.goalId();
    if (this.goalService.toggleCriterion(id, criterionId)) {
      this.notifications.success('Success criterion updated');
    }
  }

  formatMins(mins: number): string {
    return formatMinutesHuman(mins);
  }
}
