import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { PriorityLevel, WeaknessRecommendation } from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { PracticeService } from '../../core/services/practice.service';
import { todayLocalDate } from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusLabelComponent } from '../../shared/components/status-label.component';

@Component({
  selector: 'sf-practice',
  standalone: true,
  imports: [
    FormsModule,
    FontAwesomeModule,
    PageHeaderComponent,
    EmptyStateComponent,
    StatusLabelComponent,
  ],
  template: `
    <sf-page-header
      title="Deliberate Practice & Feedback"
      subtitle="Identify weak areas using transparent rules, build targeted practice drills, and track reflection feedback."
    >
      @if (goals().length > 0) {
        <button type="button" class="sf-btn sf-btn-primary sf-btn-sm" (click)="showFeedbackForm.set(!showFeedbackForm())">
          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
          <span>Record Feedback</span>
        </button>
      }
    </sf-page-header>

    @if (goals().length === 0) {
      <sf-empty-state
        icon="dumbbell"
        title="No learning goals available"
        description="Create a goal and log sessions, flashcards, or assessments to analyze weaknesses."
        actionLabel="Create Learning Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else {
      <!-- Weakness Analysis -->
      <section class="mb-4" aria-label="Detected weaknesses">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="h5 mb-0">Weakness Analysis ({{ practiceService.weaknesses().length }})</h2>
          <span class="small sf-text-muted">Rule-based diagnostics from your actual records</span>
        </div>

        @if (practiceService.weaknesses().length === 0) {
          <div class="sf-surface p-4 small sf-text-secondary">
            No critical weaknesses flagged right now. Any low-accuracy flashcards, low-confidence topics, overdue tasks, or assessment scores below 70% will appear here automatically.
          </div>
        } @else {
          <div class="row g-3">
            @for (w of practiceService.weaknesses(); track w.id) {
              <div class="col-md-6">
                <article class="sf-surface p-4 h-100 d-flex flex-column justify-content-between gap-2">
                  <div>
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="small sf-text-muted">{{ w.goalTitle }}</span>
                      <sf-status-label
                        [label]="w.severity + ' Priority'"
                        [tone]="w.severity === 'High' ? 'danger' : w.severity === 'Medium' ? 'warning' : 'info'"
                      ></sf-status-label>
                    </div>
                    <h3 class="h6 mb-1">{{ w.title }}</h3>
                    <p class="small sf-text-secondary mb-1">{{ w.evidence }}</p>
                    <p class="small sf-text-muted mb-0">Recommendation: {{ w.recommendedAction }}</p>
                  </div>
                  <div class="pt-2">
                    <button
                      type="button"
                      class="sf-btn sf-btn-secondary sf-btn-sm"
                      (click)="createTargetedPractice(w)"
                    >
                      <fa-icon icon="plus" aria-hidden="true"></fa-icon>
                      <span>Create Targeted Practice Task</span>
                    </button>
                  </div>
                </article>
              </div>
            }
          </div>
        }
      </section>

      <!-- Deliberate Practice Tasks -->
      <section class="sf-surface p-4 mb-4">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 class="h5 mb-0">Targeted Practice Drills ({{ practiceService.practiceTasks().length }})</h2>
          <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showPracticeForm.set(!showPracticeForm())">
            <fa-icon icon="plus" aria-hidden="true"></fa-icon>
            <span>New Drill</span>
          </button>
        </div>

        @if (showPracticeForm()) {
          <form (ngSubmit)="addPracticeTask()" class="sf-surface-subtle p-3 mb-3">
            <div class="row g-2">
              <div class="col-md-4">
                <label class="sf-label">Goal</label>
                <select class="sf-select" name="ptGoal" [(ngModel)]="newPractice.goalId">
                  @for (g of goals(); track g.id) {
                    <option [value]="g.id">{{ g.title }}</option>
                  }
                </select>
              </div>
              <div class="col-md-5">
                <label class="sf-label">Practice Drill Title *</label>
                <input type="text" class="sf-input" name="ptTitle" [(ngModel)]="newPractice.title" required />
              </div>
              <div class="col-md-3">
                <label class="sf-label">Target Reps</label>
                <input type="number" min="1" class="sf-input" name="ptReps" [(ngModel)]="newPractice.targetReps" />
              </div>
              <div class="col-12">
                <label class="sf-label">Weakness Reason</label>
                <input type="text" class="sf-input" name="ptReason" [(ngModel)]="newPractice.weaknessReason" />
              </div>
            </div>
            <div class="d-flex justify-content-end gap-2 mt-2">
              <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Drill</button>
            </div>
          </form>
        }

        @if (practiceService.practiceTasks().length === 0) {
          <p class="small sf-text-muted mb-0">No deliberate practice drills created yet.</p>
        } @else {
          <div class="d-flex flex-column gap-2">
            @for (pt of practiceService.practiceTasks(); track pt.id) {
              <div class="sf-surface-subtle p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div>
                  <div class="fw-semibold small">{{ pt.title }}</div>
                  <div class="sf-meta-inline">
                    <span>{{ goalTitle(pt.goalId) }}</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ pt.weaknessReason || 'Targeted drill' }}</span>
                    <span aria-hidden="true">·</span>
                    <span class="sf-mono">{{ pt.completedReps }} / {{ pt.targetReps }} reps ({{ pt.status }})</span>
                  </div>
                </div>
                <div class="d-flex gap-2">
                  <button
                    type="button"
                    class="sf-btn sf-btn-primary sf-btn-sm"
                    [disabled]="pt.status === 'Completed'"
                    (click)="practiceService.incrementPracticeRep(pt.id)"
                  >
                    +1 Rep
                  </button>
                  <button
                    type="button"
                    class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                    (click)="practiceService.deletePracticeTask(pt.id)"
                  >
                    <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </section>

      <!-- Feedback Form & Journal -->
      @if (showFeedbackForm()) {
        <form (ngSubmit)="saveFeedback()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">Structured Learning Feedback</h2>
          <div class="row g-3">
            <div class="col-md-5">
              <label class="sf-label">Goal *</label>
              <select class="sf-select" name="fbGoal" [(ngModel)]="newFeedback.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Date</label>
              <input type="date" class="sf-input" name="fbDate" [(ngModel)]="newFeedback.entryDate" />
            </div>
            <div class="col-md-3">
              <label class="sf-label">Confidence (1-5)</label>
              <input type="number" min="1" max="5" class="sf-input" name="fbConf" [(ngModel)]="newFeedback.confidenceRating" />
            </div>
            <div class="col-md-6">
              <label class="sf-label">What went well? *</label>
              <textarea rows="2" class="sf-textarea" name="fbWell" [(ngModel)]="newFeedback.wentWell" required></textarea>
            </div>
            <div class="col-md-6">
              <label class="sf-label">What was difficult?</label>
              <textarea rows="2" class="sf-textarea" name="fbDiff" [(ngModel)]="newFeedback.wasDifficult"></textarea>
            </div>
            <div class="col-md-6">
              <label class="sf-label">What mistakes did I make?</label>
              <textarea rows="2" class="sf-textarea" name="fbMist" [(ngModel)]="newFeedback.mistakesMade"></textarea>
            </div>
            <div class="col-md-6">
              <label class="sf-label">What should I improve?</label>
              <textarea rows="2" class="sf-textarea" name="fbImp" [(ngModel)]="newFeedback.toImprove"></textarea>
            </div>
            <div class="col-12">
              <label class="sf-label">What should I do next?</label>
              <input type="text" class="sf-input" name="fbNext" [(ngModel)]="newFeedback.nextStep" />
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showFeedbackForm.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Feedback</button>
          </div>
        </form>
      }

      <section class="sf-surface p-4">
        <h2 class="h5 mb-3">Feedback &amp; Confidence History</h2>
        @if (practiceService.feedbackEntries().length === 0) {
          <p class="small sf-text-muted mb-0">Record feedback reflections after sessions or assessments to compare progress over time.</p>
        } @else {
          <div class="d-flex flex-column gap-3">
            @for (fb of practiceService.feedbackEntries(); track fb.id) {
              <article class="sf-surface-subtle p-3">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <div class="sf-meta-inline">
                    <span class="fw-semibold sf-text-primary">{{ goalTitle(fb.goalId) }}</span>
                    <span aria-hidden="true">·</span>
                    <time [attr.datetime]="fb.entryDate">{{ fb.entryDate }}</time>
                    <span aria-hidden="true">·</span>
                    <span class="sf-tabular">Confidence: {{ fb.confidenceRating }}/5</span>
                  </div>
                  <button
                    type="button"
                    class="btn btn-sm border-0 sf-status-danger"
                    aria-label="Delete feedback entry"
                    (click)="practiceService.deleteFeedbackEntry(fb.id)"
                  >
                    <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                  </button>
                </div>
                <div class="row g-2 small">
                  <div class="col-md-6"><strong>Went well:</strong> {{ fb.wentWell }}</div>
                  <div class="col-md-6"><strong>Difficult:</strong> {{ fb.wasDifficult || '—' }}</div>
                  <div class="col-md-6"><strong>Mistakes:</strong> {{ fb.mistakesMade || '—' }}</div>
                  <div class="col-md-6"><strong>Next step:</strong> {{ fb.nextStep || fb.toImprove || '—' }}</div>
                </div>
              </article>
            }
          </div>
        }
      </section>
    }
  `,
})
export class PracticeComponent {
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  readonly practiceService = inject(PracticeService);
  private readonly notifications = inject(NotificationService);

  readonly goals = this.goalService.goals;
  readonly showPracticeForm = signal(false);
  readonly showFeedbackForm = signal(false);

  newPractice = {
    goalId: this.goals()[0]?.id ?? '',
    title: '',
    weaknessReason: '',
    targetReps: 5,
    priority: 'High' as PriorityLevel,
  };

  newFeedback = {
    goalId: this.goals()[0]?.id ?? '',
    entryDate: todayLocalDate(),
    wentWell: '',
    wasDifficult: '',
    mistakesMade: '',
    toImprove: '',
    confidenceRating: 3,
    nextStep: '',
  };

  goalTitle(id: string): string {
    return this.goalService.getGoalById(id)?.title ?? 'Goal';
  }

  createTargetedPractice(w: WeaknessRecommendation): void {
    const created = this.practiceService.createPracticeTask({
      goalId: w.goalId,
      topicId: w.topicId,
      title: `Practice: ${w.topicTitle || w.title}`,
      description: w.recommendedAction,
      weaknessReason: w.evidence,
      priority: w.severity === 'High' ? 'Critical' : 'High',
      targetReps: 5,
    });
    if (created) {
      this.notifications.success('Targeted practice drill created');
    }
  }

  addPracticeTask(): void {
    const goalId = this.newPractice.goalId || this.goals()[0]?.id;
    if (!goalId || !this.newPractice.title.trim()) return;
    const created = this.practiceService.createPracticeTask({
      goalId,
      title: this.newPractice.title,
      description: '',
      weaknessReason: this.newPractice.weaknessReason,
      priority: this.newPractice.priority,
      targetReps: Number(this.newPractice.targetReps) || 3,
    });
    if (created) {
      this.newPractice.title = '';
      this.newPractice.weaknessReason = '';
      this.showPracticeForm.set(false);
      this.notifications.success('Practice drill added');
    }
  }

  saveFeedback(): void {
    const goalId = this.newFeedback.goalId || this.goals()[0]?.id;
    if (!goalId || !this.newFeedback.wentWell.trim()) return;
    const created = this.practiceService.createFeedbackEntry({
      ...this.newFeedback,
      goalId,
    });
    if (created) {
      this.newFeedback.wentWell = '';
      this.newFeedback.wasDifficult = '';
      this.newFeedback.mistakesMade = '';
      this.newFeedback.toImprove = '';
      this.newFeedback.nextStep = '';
      this.showFeedbackForm.set(false);
      this.notifications.success('Feedback saved');
    }
  }
}
