import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ReviewSchedule } from '../../core/models';
import { FlashcardService } from '../../core/services/flashcard.service';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReviewService } from '../../core/services/review.service';
import { addDaysLocal, todayLocalDate } from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusLabelComponent } from '../../shared/components/status-label.component';

@Component({
  selector: 'sf-review-center',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    FontAwesomeModule,
    PageHeaderComponent,
    EmptyStateComponent,
    StatusLabelComponent,
  ],
  template: `
    <sf-page-header
      title="Spaced Repetition & Review Center"
      subtitle="Adaptive SM-2 review scheduling with overdue tracking, calendar view, and immutable review history."
    >
      <div class="sf-segmented" role="group" aria-label="Review Center tabs">
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="tab() === 'due'"
          (click)="tab.set('due')"
        >
          Due &amp; Overdue ({{ dueAndOverdue().length }})
        </button>
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="tab() === 'upcoming'"
          (click)="tab.set('upcoming')"
        >
          All Schedules ({{ reviewService.schedules().length }})
        </button>
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="tab() === 'calendar'"
          (click)="tab.set('calendar')"
        >
          Calendar
        </button>
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="tab() === 'history'"
          (click)="tab.set('history')"
        >
          History ({{ reviewService.history().length }})
        </button>
      </div>
    </sf-page-header>

    <!-- Interactive Review Session Runner -->
    @if (activeSchedule(); as sched) {
      <section class="sf-surface p-4 mb-4" aria-label="Active spaced review">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="small sf-mono sf-text-muted">
            {{ sched.itemType }} · Interval: {{ sched.intervalDays }}d · Ease: {{ sched.easeFactor }} · Reps: {{ sched.repetitions }}
          </span>
          <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="activeSchedule.set(null)">
            Close
          </button>
        </div>
        <h2 class="h5 mb-3">{{ activePrompt(sched) }}</h2>

        @if (!revealActiveAnswer()) {
          <button type="button" class="sf-btn sf-btn-primary" (click)="revealActiveAnswer.set(true)">
            <fa-icon icon="eye" aria-hidden="true"></fa-icon>
            <span>Reveal Answer / Notes</span>
          </button>
        } @else {
          <div class="sf-surface-subtle p-3 mb-3">
            <div class="small fw-semibold sf-text-muted mb-1">Reference Answer</div>
            <p class="mb-0">{{ activeAnswer(sched) }}</p>
          </div>
          <div class="row g-3 align-items-end mb-3">
            <div class="col-md-4">
              <label class="sf-label">Confidence (1-5)</label>
              <input type="number" min="1" max="5" class="sf-input" [(ngModel)]="reviewConfidence" />
            </div>
            <div class="col-md-8">
              <label class="sf-label">Review Note (optional)</label>
              <input type="text" class="sf-input" [(ngModel)]="reviewNotes" placeholder="What tripped you up or clicked?" />
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2">
            <button type="button" class="sf-btn sf-btn-danger sf-btn-sm" (click)="submitReview(sched, 1)">
              1 · Forgot (Reset)
            </button>
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="submitReview(sched, 3)">
              3 · Hard Recall
            </button>
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="submitReview(sched, 4)">
              4 · Good Recall
            </button>
            <button type="button" class="sf-btn sf-btn-primary sf-btn-sm" (click)="submitReview(sched, 5)">
              5 · Effortless
            </button>
          </div>
        }
      </section>
    }

    @if (tab() === 'due') {
      @if (dueAndOverdue().length === 0) {
        <sf-empty-state
          icon="calendar-check"
          title="All due reviews caught up"
          description="Enroll flashcards from Active Recall or schedule topics from your Roadmap to build your spaced repetition queue."
          actionLabel="Go to Active Recall"
          actionIcon="brain"
          (actionClick)="goToRecall()"
        ></sf-empty-state>
      } @else {
        <div class="row g-3">
          @for (sched of dueAndOverdue(); track sched.id) {
            <div class="col-md-6">
              <article class="sf-surface p-4 d-flex flex-column justify-content-between gap-3 h-100">
                <div>
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="small sf-text-muted">{{ goalTitle(sched.goalId) }} · {{ sched.itemType }}</span>
                    @if (sched.nextReviewDate < today) {
                      <sf-status-label label="Overdue" tone="danger"></sf-status-label>
                    } @else {
                      <sf-status-label label="Due Today" tone="warning"></sf-status-label>
                    }
                  </div>
                  <h2 class="h6 mb-1">{{ sched.title }}</h2>
                  <div class="sf-meta-inline">
                    <span>Scheduled: {{ sched.nextReviewDate }}</span>
                    <span aria-hidden="true">·</span>
                    <span class="sf-tabular">Interval {{ sched.intervalDays }}d</span>
                  </div>
                </div>
                <button type="button" class="sf-btn sf-btn-primary sf-btn-sm" (click)="startReview(sched)">
                  <fa-icon icon="play" aria-hidden="true"></fa-icon>
                  <span>Review Now</span>
                </button>
              </article>
            </div>
          }
        </div>
      }
    } @else if (tab() === 'upcoming') {
      @if (reviewService.schedules().length === 0) {
        <sf-empty-state
          icon="calendar-days"
          title="No scheduled reviews"
          description="Schedule topics from your Roadmap or create flashcards with spaced repetition enabled."
        ></sf-empty-state>
      } @else {
        <section class="sf-surface p-4">
          <div class="table-responsive">
            <table class="sf-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Goal</th>
                  <th>Next Review Date (Override)</th>
                  <th>Interval</th>
                  <th>Ease</th>
                  <th class="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (sched of reviewService.schedules(); track sched.id) {
                  <tr>
                    <td class="small fw-medium">{{ sched.title }}</td>
                    <td class="small sf-text-secondary">{{ goalTitle(sched.goalId) }}</td>
                    <td>
                      <input
                        type="date"
                        class="sf-input"
                        style="width: 150px;"
                        [ngModel]="sched.nextReviewDate"
                        (ngModelChange)="overrideDate(sched.id, $event)"
                      />
                    </td>
                    <td class="sf-mono small">{{ sched.intervalDays }}d</td>
                    <td class="sf-mono small">{{ sched.easeFactor }}</td>
                    <td class="text-end">
                      <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm me-1" (click)="startReview(sched)">
                        Review
                      </button>
                      <button
                        type="button"
                        class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                        aria-label="Remove schedule"
                        (click)="reviewService.deleteSchedule(sched.id)"
                      >
                        <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    } @else if (tab() === 'calendar') {
      <section class="sf-surface p-4">
        <h2 class="h6 mb-3">14-Day Upcoming Review Calendar</h2>
        <div class="row g-2">
          @for (day of calendarDays(); track day.date) {
            <div class="col-6 col-md-4 col-lg-3">
              <div class="sf-surface-subtle p-3 h-100">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="small fw-semibold sf-tabular">{{ day.date }}</span>
                  <span class="small sf-mono sf-text-muted">{{ day.items.length }} due</span>
                </div>
                @for (item of day.items; track item.id) {
                  <div class="small sf-truncate sf-text-secondary">· {{ item.title }}</div>
                }
                @if (day.items.length === 0) {
                  <div class="small sf-text-muted">No reviews</div>
                }
              </div>
            </div>
          }
        </div>
      </section>
    } @else {
      <section class="sf-surface p-4">
        <h2 class="h6 mb-3">Review History Log</h2>
        @if (reviewService.history().length === 0) {
          <p class="small sf-text-muted mb-0">Complete a review session to populate review history.</p>
        } @else {
          <div class="table-responsive">
            <table class="sf-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Quality</th>
                  <th>Confidence</th>
                  <th>Interval Change</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                @for (h of reviewService.history(); track h.id) {
                  <tr>
                    <td class="small sf-tabular">{{ h.reviewDate }}</td>
                    <td class="small">{{ h.itemType }}</td>
                    <td class="sf-mono small">{{ h.quality }}/5</td>
                    <td class="sf-tabular small">{{ h.confidenceRating }}/5</td>
                    <td class="sf-mono small">{{ h.previousIntervalDays }}d → {{ h.newIntervalDays }}d</td>
                    <td class="small sf-text-secondary">{{ h.notes || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }
  `,
})
export class ReviewCenterComponent {
  readonly reviewService = inject(ReviewService);
  private readonly goalService = inject(LearningGoalService);
  private readonly flashcardService = inject(FlashcardService);
  private readonly notifications = inject(NotificationService);

  readonly today = todayLocalDate();
  readonly tab = signal<'due' | 'upcoming' | 'calendar' | 'history'>('due');
  readonly activeSchedule = signal<ReviewSchedule | null>(null);
  readonly revealActiveAnswer = signal(false);
  reviewConfidence = 4;
  reviewNotes = '';

  readonly dueAndOverdue = computed(() => [
    ...this.reviewService.overdueSchedules(),
    ...this.reviewService.dueTodaySchedules(),
  ]);

  readonly calendarDays = computed(() => {
    const schedules = this.reviewService.schedules();
    const days: { date: string; items: ReviewSchedule[] }[] = [];
    for (let i = 0; i < 14; i++) {
      const date = addDaysLocal(this.today, i);
      days.push({
        date,
        items: schedules.filter((s) => s.nextReviewDate === date),
      });
    }
    return days;
  });

  goalTitle(id: string): string {
    return this.goalService.getGoalById(id)?.title ?? 'Goal';
  }

  startReview(sched: ReviewSchedule): void {
    this.activeSchedule.set(sched);
    this.revealActiveAnswer.set(false);
    this.reviewConfidence = 4;
    this.reviewNotes = '';
  }

  activePrompt(sched: ReviewSchedule): string {
    if (sched.itemType === 'Flashcard') {
      const card = this.flashcardService.flashcards().find((f) => f.id === sched.itemId);
      return card?.question ?? sched.title;
    }
    return `Recall key concepts and examples for topic: ${sched.title}`;
  }

  activeAnswer(sched: ReviewSchedule): string {
    if (sched.itemType === 'Flashcard') {
      const card = this.flashcardService.flashcards().find((f) => f.id === sched.itemId);
      return card ? `${card.answer}${card.explanation ? ' — ' + card.explanation : ''}` : '—';
    }
    return 'Self-evaluate whether you can explain this topic without notes.';
  }

  submitReview(sched: ReviewSchedule, quality: number): void {
    const ok = this.reviewService.completeReview({
      scheduleId: sched.id,
      quality,
      confidenceRating: this.reviewConfidence,
      notes: this.reviewNotes,
    });
    if (ok) {
      this.activeSchedule.set(null);
      this.notifications.success('Review recorded', 'Next review date updated adaptively.');
    }
  }

  overrideDate(scheduleId: string, newDate: string): void {
    if (!newDate) return;
    if (this.reviewService.overrideScheduleDate(scheduleId, newDate)) {
      this.notifications.info('Schedule updated', `Moved to ${newDate}`);
    }
  }

  goToRecall(): void {
    window.location.assign('/active-recall');
  }
}
