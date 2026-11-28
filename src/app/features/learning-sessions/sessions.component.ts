import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { LearningActivityType, SessionOutcome } from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { LearningSessionService } from '../../core/services/learning-session.service';
import { NotificationService } from '../../core/services/notification.service';
import { RoadmapService } from '../../core/services/roadmap.service';
import {
  formatMinutesHuman,
  formatSecondsClock,
  todayLocalDate,
} from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-sessions',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule, PageHeaderComponent, EmptyStateComponent],
  template: `
    <sf-page-header
      title="Learning Sessions & Time Tracking"
      subtitle="Run timestamp-accurate live study timers with Pomodoro support or log completed sessions."
    >
      <button
        type="button"
        class="sf-btn sf-btn-secondary"
        (click)="showManualForm.set(!showManualForm())"
      >
        <fa-icon icon="plus" aria-hidden="true"></fa-icon>
        <span>Log Past Session</span>
      </button>
    </sf-page-header>

    @if (goals().length === 0) {
      <sf-empty-state
        icon="clock"
        title="Create a learning goal to track sessions"
        description="Every study session connects to a goal so your hours and streaks update accurately."
        actionLabel="Create Learning Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else {
      <!-- Active Session Recovery & Timer Panel -->
      <section class="sf-surface p-4 mb-4" aria-label="Live session timer">
        @if (sessionService.activeSession(); as active) {
          <div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
            <div>
              <div class="sf-meta-inline mb-1">
                <span>Active Session · {{ goalTitle(active.goalId) }}</span>
                <span aria-hidden="true">·</span>
                <span>{{ active.activityType }}</span>
                @if (active.pomodoroMode) {
                  <span aria-hidden="true">·</span>
                  <span>Pomodoro {{ active.pomodoroPhase === 'focus' ? 'Focus' : 'Break' }} (Cycles: {{ active.pomodoroCyclesCompleted }})</span>
                }
              </div>
              <div class="display-5 fw-bold sf-mono sf-tabular my-1">
                {{ formatClock(sessionService.activeElapsedSeconds()) }}
              </div>
              @if (active.pomodoroMode) {
                <div class="small sf-text-secondary sf-mono">
                  Phase remaining: {{ formatClock(sessionService.pomodoroRemainingSeconds()) }}
                </div>
              }
            </div>

            <div class="d-flex flex-wrap gap-2">
              @if (active.isRunning) {
                <button type="button" class="sf-btn sf-btn-secondary" (click)="sessionService.pauseLiveSession()">
                  <fa-icon icon="pause" aria-hidden="true"></fa-icon>
                  <span>Pause</span>
                </button>
              } @else {
                <button type="button" class="sf-btn sf-btn-primary" (click)="sessionService.resumeLiveSession()">
                  <fa-icon icon="play" aria-hidden="true"></fa-icon>
                  <span>Resume</span>
                </button>
              }
              @if (active.pomodoroMode) {
                <button
                  type="button"
                  class="sf-btn sf-btn-secondary"
                  (click)="switchPomodoro(active.pomodoroPhase === 'focus' ? 'break' : 'focus', active.pomodoroPhase === 'focus')"
                >
                  Switch to {{ active.pomodoroPhase === 'focus' ? 'Break' : 'Focus' }}
                </button>
              }
              <button type="button" class="sf-btn sf-btn-primary" (click)="showFinishModal.set(true)">
                <fa-icon icon="stop" aria-hidden="true"></fa-icon>
                <span>End &amp; Save</span>
              </button>
              <button type="button" class="sf-btn sf-btn-ghost sf-status-danger" (click)="discardLive()">
                Discard
              </button>
            </div>
          </div>
        } @else {
          <form (ngSubmit)="startLive()" class="row g-3 align-items-end">
            <div class="col-md-4">
              <label for="live-goal" class="sf-label">Goal *</label>
              <select id="live-goal" class="sf-select" name="liveGoal" [(ngModel)]="liveSetup.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <label for="live-topic" class="sf-label">Topic (Optional)</label>
              <select id="live-topic" class="sf-select" name="liveTopic" [(ngModel)]="liveSetup.topicId">
                <option value="">General Goal Study</option>
                @for (t of topicsForLiveGoal(); track t.id) {
                  <option [value]="t.id">{{ t.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <label for="live-activity" class="sf-label">Activity Type</label>
              <select id="live-activity" class="sf-select" name="liveActivity" [(ngModel)]="liveSetup.activityType">
                @for (t of activityTypes; track t) {
                  <option [value]="t">{{ t }}</option>
                }
              </select>
            </div>
            <div class="col-md-2 d-flex flex-column gap-2">
              <label class="d-flex align-items-center gap-2 small">
                <input type="checkbox" name="pomo" [(ngModel)]="liveSetup.pomodoroMode" />
                <span>Pomodoro</span>
              </label>
              <button type="submit" class="sf-btn sf-btn-primary w-100">
                <fa-icon icon="play" aria-hidden="true"></fa-icon>
                <span>Start Timer</span>
              </button>
            </div>
          </form>
        }
      </section>

      <!-- Finish Live Session Modal -->
      @if (showFinishModal()) {
        <div class="sf-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="finish-session-title">
          <form (ngSubmit)="completeLive()" class="sf-modal-dialog p-4">
            <h2 id="finish-session-title" class="h5 mb-3">Complete &amp; Reflect on Session</h2>
            <div class="row g-3">
              <div class="col-12">
                <label class="sf-label">What I Learned *</label>
                <textarea rows="2" class="sf-textarea" name="whatLearned" [(ngModel)]="finishDraft.whatILearned" required></textarea>
              </div>
              <div class="col-12">
                <label class="sf-label">Challenges Encountered</label>
                <textarea rows="2" class="sf-textarea" name="challenges" [(ngModel)]="finishDraft.challengesEncountered"></textarea>
              </div>
              <div class="col-6">
                <label class="sf-label">Focus Level (1-5)</label>
                <input type="number" min="1" max="5" class="sf-input" name="focus" [(ngModel)]="finishDraft.focusLevel" />
              </div>
              <div class="col-6">
                <label class="sf-label">Session Outcome</label>
                <select class="sf-select" name="outcome" [(ngModel)]="finishDraft.outcome">
                  <option value="Breakthrough">Breakthrough</option>
                  <option value="Solid Progress">Solid Progress</option>
                  <option value="Partial Progress">Partial Progress</option>
                  <option value="Struggled">Struggled</option>
                </select>
              </div>
              <div class="col-12">
                <label class="sf-label">Notes</label>
                <input type="text" class="sf-input" name="notes" [(ngModel)]="finishDraft.notes" />
              </div>
            </div>
            <div class="d-flex justify-content-end gap-2 mt-4">
              <button type="button" class="sf-btn sf-btn-secondary" (click)="showFinishModal.set(false)">Back</button>
              <button type="submit" class="sf-btn sf-btn-primary">Save Session</button>
            </div>
          </form>
        </div>
      }

      <!-- Manual Past Session Form -->
      @if (showManualForm()) {
        <form (ngSubmit)="logManual()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">Record Past Learning Session</h2>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="sf-label">Goal *</label>
              <select class="sf-select" name="mGoal" [(ngModel)]="manualForm.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-3">
              <label class="sf-label">Date *</label>
              <input type="date" class="sf-input" name="mDate" [(ngModel)]="manualForm.sessionDate" required />
            </div>
            <div class="col-md-2">
              <label class="sf-label">Start Time</label>
              <input type="time" class="sf-input" name="mTime" [(ngModel)]="manualForm.startTimeClock" />
            </div>
            <div class="col-md-3">
              <label class="sf-label">Duration (mins) *</label>
              <input type="number" min="1" class="sf-input" name="mDur" [(ngModel)]="manualForm.durationMinutes" required />
            </div>
            <div class="col-md-4">
              <label class="sf-label">Activity Type</label>
              <select class="sf-select" name="mAct" [(ngModel)]="manualForm.activityType">
                @for (t of activityTypes; track t) {
                  <option [value]="t">{{ t }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Focus Level (1-5)</label>
              <input type="number" min="1" max="5" class="sf-input" name="mFocus" [(ngModel)]="manualForm.focusLevel" />
            </div>
            <div class="col-md-4">
              <label class="sf-label">Outcome</label>
              <select class="sf-select" name="mOut" [(ngModel)]="manualForm.outcome">
                <option value="Breakthrough">Breakthrough</option>
                <option value="Solid Progress">Solid Progress</option>
                <option value="Partial Progress">Partial Progress</option>
                <option value="Struggled">Struggled</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="sf-label">What I Learned</label>
              <input type="text" class="sf-input" name="mLearned" [(ngModel)]="manualForm.whatILearned" />
            </div>
            <div class="col-md-6">
              <label class="sf-label">Challenges Encountered</label>
              <input type="text" class="sf-input" name="mChal" [(ngModel)]="manualForm.challengesEncountered" />
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showManualForm.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Session</button>
          </div>
        </form>
      }

      <!-- Session History & Filters -->
      <section class="sf-surface p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h2 class="h6 mb-0">Session History ({{ filteredSessions().length }})</h2>
          <div class="d-flex flex-wrap gap-2">
            <select class="sf-select sf-btn-sm" style="width: auto;" [ngModel]="filterGoalId()" (ngModelChange)="filterGoalId.set($event)">
              <option value="">All Goals</option>
              @for (g of goals(); track g.id) {
                <option [value]="g.id">{{ g.title }}</option>
              }
            </select>
            <select class="sf-select sf-btn-sm" style="width: auto;" [ngModel]="filterActivity()" (ngModelChange)="filterActivity.set($event)">
              <option value="">All Activities</option>
              @for (t of activityTypes; track t) {
                <option [value]="t">{{ t }}</option>
              }
            </select>
          </div>
        </div>

        @if (filteredSessions().length === 0) {
          <p class="small sf-text-muted mb-0">No sessions match the selected filters.</p>
        } @else {
          <div class="table-responsive">
            <table class="sf-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Goal</th>
                  <th>Activity &amp; Outcome</th>
                  <th>What I Learned</th>
                  <th class="text-end">Duration</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (s of filteredSessions(); track s.id) {
                  <tr>
                    <td class="small sf-tabular">{{ s.sessionDate }}</td>
                    <td class="small fw-medium">{{ goalTitle(s.goalId) }}</td>
                    <td class="small">
                      <div>{{ s.activityType }}</div>
                      <div class="sf-text-muted">{{ s.outcome }} · Focus {{ s.focusLevel }}/5</div>
                    </td>
                    <td class="small sf-text-secondary" style="max-width: 320px;">
                      {{ s.whatILearned || '—' }}
                    </td>
                    <td class="text-end sf-mono small">{{ formatMins(s.durationMinutes) }}</td>
                    <td class="text-end">
                      <button
                        type="button"
                        class="btn btn-sm border-0 sf-status-danger"
                        aria-label="Delete session"
                        (click)="deleteSession(s.id)"
                      >
                        <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                      </button>
                    </td>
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
export class SessionsComponent {
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  private readonly roadmap = inject(RoadmapService);
  readonly sessionService = inject(LearningSessionService);
  private readonly notifications = inject(NotificationService);

  readonly goals = this.goalService.goals;
  readonly showManualForm = signal(false);
  readonly showFinishModal = signal(false);
  readonly filterGoalId = signal('');
  readonly filterActivity = signal('');

  readonly activityTypes: LearningActivityType[] = [
    'Study',
    'Practice',
    'Reading',
    'Video / Lecture',
    'Project Work',
    'Active Recall',
    'Spaced Review',
    'Assessment',
  ];

  liveSetup = {
    goalId: this.goals()[0]?.id ?? '',
    topicId: '',
    activityType: 'Study' as LearningActivityType,
    pomodoroMode: false,
  };

  finishDraft = {
    whatILearned: '',
    challengesEncountered: '',
    notes: '',
    focusLevel: 4,
    outcome: 'Solid Progress' as SessionOutcome,
  };

  manualForm = {
    goalId: this.goals()[0]?.id ?? '',
    sessionDate: todayLocalDate(),
    startTimeClock: '09:00',
    durationMinutes: 45,
    activityType: 'Study' as LearningActivityType,
    whatILearned: '',
    challengesEncountered: '',
    notes: '',
    focusLevel: 4,
    outcome: 'Solid Progress' as SessionOutcome,
  };

  readonly topicsForLiveGoal = computed(() =>
    this.roadmap.getTopicsForGoal(this.liveSetup.goalId || this.goals()[0]?.id || '')
  );

  readonly filteredSessions = computed(() =>
    this.sessionService.sessions().filter((s) => {
      if (this.filterGoalId() && s.goalId !== this.filterGoalId()) return false;
      if (this.filterActivity() && s.activityType !== this.filterActivity()) return false;
      return true;
    })
  );

  goalTitle(id: string): string {
    return this.goalService.getGoalById(id)?.title ?? 'Goal';
  }

  formatClock(secs: number): string {
    return formatSecondsClock(secs);
  }

  formatMins(mins: number): string {
    return formatMinutesHuman(mins);
  }

  startLive(): void {
    const goalId = this.liveSetup.goalId || this.goals()[0]?.id;
    if (!goalId) return;
    const topic = this.liveSetup.topicId
      ? this.roadmap.topics().find((t) => t.id === this.liveSetup.topicId)
      : undefined;

    this.sessionService.startLiveSession({
      goalId,
      skillId: topic?.skillId,
      topicId: topic?.id,
      activityType: this.liveSetup.activityType,
      pomodoroMode: this.liveSetup.pomodoroMode,
    });
    this.notifications.success('Learning session started');
  }

  switchPomodoro(next: 'focus' | 'break', incrementCycle: boolean): void {
    this.sessionService.switchPomodoroPhase(next, incrementCycle);
  }

  completeLive(): void {
    const saved = this.sessionService.completeLiveSession(this.finishDraft);
    if (saved) {
      this.showFinishModal.set(false);
      this.finishDraft = {
        whatILearned: '',
        challengesEncountered: '',
        notes: '',
        focusLevel: 4,
        outcome: 'Solid Progress',
      };
      this.notifications.success('Session recorded', `${saved.durationMinutes}m logged.`);
    }
  }

  async discardLive(): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Discard active timer?',
      text: 'Elapsed time will not be logged.',
      confirmText: 'Discard',
      destructive: true,
    });
    if (ok) {
      this.sessionService.discardActiveSession();
    }
  }

  logManual(): void {
    const goalId = this.manualForm.goalId || this.goals()[0]?.id;
    if (!goalId) return;
    const created = this.sessionService.logManualSession({
      ...this.manualForm,
      goalId,
    });
    if (created) {
      this.showManualForm.set(false);
      this.manualForm.whatILearned = '';
      this.manualForm.challengesEncountered = '';
      this.notifications.success('Past session logged');
    }
  }

  async deleteSession(id: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Delete session record?',
      text: 'This updates your total study hours and goal progress.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (ok) {
      this.sessionService.deleteSession(id);
      this.notifications.success('Session deleted');
    }
  }
}
