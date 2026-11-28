import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  AssessmentQuestionType,
  QuestionAnswerRecord,
} from '../../core/models';
import { AssessmentService } from '../../core/services/assessment.service';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { RoadmapService } from '../../core/services/roadmap.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-assessments',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule, PageHeaderComponent, EmptyStateComponent],
  template: `
    <sf-page-header
      title="Prior Knowledge & Assessments"
      subtitle="Diagnose existing knowledge, track confidence ratings, and pinpoint topic gaps before diving in."
    >
      @if (goals().length > 0) {
        <button
          type="button"
          class="sf-btn sf-btn-primary"
          (click)="showCreateForm.set(!showCreateForm())"
        >
          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
          <span>Create Assessment</span>
        </button>
      }
    </sf-page-header>

    @if (goals().length === 0) {
      <sf-empty-state
        icon="clipboard-check"
        title="Create a learning goal first"
        description="Assessments are linked to your learning goals and topics so results accurately identify knowledge gaps."
        actionLabel="Create Learning Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else {
      @if (showCreateForm()) {
        <form (ngSubmit)="createAssessment()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">New Placement / Progress Assessment</h2>
          <div class="row g-3">
            <div class="col-md-5">
              <label class="sf-label">Goal *</label>
              <select class="sf-select" name="goalId" [(ngModel)]="newAssessment.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Title *</label>
              <input type="text" class="sf-input" name="assmTitle" [(ngModel)]="newAssessment.title" required />
            </div>
            <div class="col-md-3">
              <label class="sf-label">Type</label>
              <select class="sf-select" name="assmKind" [(ngModel)]="newAssessment.assessmentKind">
                <option value="Placement">Placement</option>
                <option value="ProgressCheck">Progress Check</option>
              </select>
            </div>
            <div class="col-12">
              <label class="sf-label">Description</label>
              <input type="text" class="sf-input" name="assmDesc" [(ngModel)]="newAssessment.description" />
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showCreateForm.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Create Assessment</button>
          </div>
        </form>
      }

      <!-- Active Assessment Taking Mode -->
      @if (takingAssessmentId(); as activeId) {
        <section class="sf-surface p-4 mb-4" aria-label="Assessment runner">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h2 class="h5 mb-0">Taking: {{ activeAssessment()?.title }}</h2>
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="takingAssessmentId.set(null)">
              Exit
            </button>
          </div>

          @for (q of activeQuestions(); track q.id; let idx = $index) {
            <div class="sf-surface-subtle p-3 mb-3">
              <div class="small sf-text-muted mb-1">
                Question {{ idx + 1 }} · {{ q.type }} · {{ q.points }} pts
              </div>
              <p class="fw-semibold mb-2">{{ q.prompt }}</p>

              @if (q.type === 'MultipleChoice' || q.type === 'TrueFalse') {
                <div class="d-flex flex-column gap-1 mb-2">
                  @for (opt of q.options; track opt) {
                    <label class="d-flex align-items-center gap-2 small cursor-pointer">
                      <input
                        type="radio"
                        [name]="'q_' + q.id"
                        [value]="opt"
                        [(ngModel)]="draftAnswers[q.id].userAnswer"
                      />
                      <span>{{ opt }}</span>
                    </label>
                  }
                </div>
              } @else if (q.type === 'OpenEnded') {
                <textarea
                  rows="2"
                  class="sf-textarea mb-2"
                  placeholder="Write your answer..."
                  [(ngModel)]="draftAnswers[q.id].userAnswer"
                ></textarea>
                <label class="d-flex align-items-center gap-2 small mb-2">
                  <input type="checkbox" [(ngModel)]="draftAnswers[q.id].isCorrect" />
                  <span>Mark self-evaluated response as correct (Expected: {{ q.correctAnswer }})</span>
                </label>
              } @else {
                <div class="mb-2">
                  <label class="sf-label">Self-Assessment Mastery Rating (1 = No clue, 5 = Can teach it)</label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    class="form-range"
                    [(ngModel)]="draftAnswers[q.id].selfRating"
                  />
                  <div class="small sf-mono">Self-rating: {{ draftAnswers[q.id].selfRating }}/5</div>
                </div>
              }

              <div class="d-flex align-items-center gap-3 small">
                <label class="mb-0 sf-text-secondary">Confidence (1-5):</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  class="sf-input"
                  style="width: 80px;"
                  [(ngModel)]="draftAnswers[q.id].confidenceRating"
                />
              </div>
            </div>
          }

          <div class="mb-3">
            <label class="d-flex align-items-center gap-2 small">
              <input type="checkbox" [(ngModel)]="applyLevelsToTopics" />
              <span>Update linked topic knowledge levels based on these assessment scores</span>
            </label>
          </div>
          <div class="d-flex justify-content-end">
            <button type="button" class="sf-btn sf-btn-primary" (click)="submitAttempt()">
              <fa-icon icon="check" aria-hidden="true"></fa-icon>
              <span>Submit Assessment</span>
            </button>
          </div>
        </section>
      }

      <!-- Assessments List & Question Builder -->
      <div class="row g-3 mb-4">
        @for (assm of assessmentService.assessments(); track assm.id) {
          <div class="col-lg-6">
            <article class="sf-surface p-4 h-100">
              <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <div class="sf-meta-inline mb-1">
                    <span>{{ goalTitle(assm.goalId) }}</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ assm.assessmentKind }}</span>
                  </div>
                  <h2 class="h5 mb-1">{{ assm.title }}</h2>
                  <p class="small sf-text-secondary mb-0">{{ assm.description }}</p>
                </div>
                <button
                  type="button"
                  class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                  aria-label="Delete assessment"
                  (click)="deleteAssessment(assm.id)"
                >
                  <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                </button>
              </div>

              <div class="sf-meta-inline my-3">
                <span>{{ assessmentService.getQuestionsForAssessment(assm.id).length }} questions</span>
                <span aria-hidden="true">·</span>
                <span>{{ assessmentService.getAttemptsForAssessment(assm.id).length }} attempts</span>
              </div>

              <div class="d-flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  class="sf-btn sf-btn-primary sf-btn-sm"
                  [disabled]="assessmentService.getQuestionsForAssessment(assm.id).length === 0"
                  (click)="startAssessment(assm.id)"
                >
                  <fa-icon icon="play" aria-hidden="true"></fa-icon>
                  <span>Take Assessment</span>
                </button>
                <button
                  type="button"
                  class="sf-btn sf-btn-secondary sf-btn-sm"
                  (click)="editingQuestionsForId.set(editingQuestionsForId() === assm.id ? null : assm.id)"
                >
                  <fa-icon icon="plus" aria-hidden="true"></fa-icon>
                  <span>Add Question</span>
                </button>
              </div>

              @if (editingQuestionsForId() === assm.id) {
                <form (ngSubmit)="addQuestion(assm.id)" class="sf-surface-subtle p-3 mb-3">
                  <div class="row g-2">
                    <div class="col-md-6">
                      <label class="sf-label">Question Type</label>
                      <select class="sf-select" name="qType" [(ngModel)]="newQuestion.type">
                        <option value="MultipleChoice">Multiple Choice</option>
                        <option value="TrueFalse">True / False</option>
                        <option value="OpenEnded">Open-Ended</option>
                        <option value="SelfAssessment">Self-Assessment</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label class="sf-label">Linked Topic (optional)</label>
                      <select class="sf-select" name="qTopic" [(ngModel)]="newQuestion.topicId">
                        <option value="">None</option>
                        @for (t of roadmap.getTopicsForGoal(assm.goalId); track t.id) {
                          <option [value]="t.id">{{ t.title }}</option>
                        }
                      </select>
                    </div>
                    <div class="col-12">
                      <label class="sf-label">Prompt *</label>
                      <input type="text" class="sf-input" name="qPrompt" [(ngModel)]="newQuestion.prompt" required />
                    </div>
                    @if (newQuestion.type === 'MultipleChoice') {
                      <div class="col-12">
                        <label class="sf-label">Options (comma-separated)</label>
                        <input type="text" class="sf-input" name="qOpts" [(ngModel)]="newQuestion.optionsCsv" placeholder="Option A, Option B, Option C, Option D" />
                      </div>
                    }
                    @if (newQuestion.type !== 'SelfAssessment') {
                      <div class="col-12">
                        <label class="sf-label">Correct Answer *</label>
                        <input type="text" class="sf-input" name="qAns" [(ngModel)]="newQuestion.correctAnswer" placeholder="Exact option or True/False" />
                      </div>
                    }
                  </div>
                  <div class="d-flex justify-content-end gap-2 mt-2">
                    <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Question</button>
                  </div>
                </form>
              }

              @for (q of assessmentService.getQuestionsForAssessment(assm.id); track q.id) {
                <div class="d-flex justify-content-between align-items-center small py-1 border-top" style="border-color: var(--sf-border) !important;">
                  <span class="sf-truncate">{{ q.prompt }} ({{ q.type }})</span>
                  <button
                    type="button"
                    class="btn btn-sm border-0 sf-text-muted"
                    aria-label="Delete question"
                    (click)="assessmentService.deleteQuestion(q.id)"
                  >
                    <fa-icon icon="xmark" aria-hidden="true"></fa-icon>
                  </button>
                </div>
              }
            </article>
          </div>
        }
      </div>

      <!-- Recent Attempts & Gap History -->
      @if (assessmentService.attempts().length > 0) {
        <section class="sf-surface p-4">
          <h2 class="h6 mb-3">Assessment Results &amp; Knowledge Gaps</h2>
          <div class="table-responsive">
            <table class="sf-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Goal</th>
                  <th>Score</th>
                  <th>Avg Confidence</th>
                  <th>Diagnosed Level</th>
                  <th>Weak Topics Flagged</th>
                </tr>
              </thead>
              <tbody>
                @for (att of assessmentService.attempts(); track att.id) {
                  <tr>
                    <td class="sf-tabular small">{{ att.completedAt }}</td>
                    <td class="small fw-medium">{{ goalTitle(att.goalId) }}</td>
                    <td class="sf-mono fw-semibold">{{ att.scorePercentage }}%</td>
                    <td class="sf-tabular small">{{ att.averageConfidence }}/5</td>
                    <td class="small">{{ att.recommendedLevel }}</td>
                    <td class="small sf-text-muted">{{ att.weakTopicIds.length }} topic(s)</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    }
  `,
})
export class AssessmentsComponent {
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  readonly roadmap = inject(RoadmapService);
  readonly assessmentService = inject(AssessmentService);
  private readonly notifications = inject(NotificationService);

  readonly goals = this.goalService.goals;
  readonly showCreateForm = signal(false);
  readonly editingQuestionsForId = signal<string | null>(null);
  readonly takingAssessmentId = signal<string | null>(null);

  newAssessment = {
    goalId: this.goals()[0]?.id ?? '',
    title: '',
    description: '',
    assessmentKind: 'Placement' as 'Placement' | 'ProgressCheck',
  };

  newQuestion = {
    type: 'MultipleChoice' as AssessmentQuestionType,
    topicId: '',
    prompt: '',
    optionsCsv: '',
    correctAnswer: '',
  };

  draftAnswers: Record<string, QuestionAnswerRecord> = {};
  applyLevelsToTopics = true;

  readonly activeAssessment = computed(() =>
    this.assessmentService.assessments().find((a) => a.id === this.takingAssessmentId())
  );
  readonly activeQuestions = computed(() =>
    this.takingAssessmentId()
      ? this.assessmentService.getQuestionsForAssessment(this.takingAssessmentId()!)
      : []
  );

  goalTitle(goalId: string): string {
    return this.goalService.getGoalById(goalId)?.title ?? 'Goal';
  }

  createAssessment(): void {
    const goalId = this.newAssessment.goalId || this.goals()[0]?.id;
    if (!goalId || !this.newAssessment.title.trim()) return;
    const created = this.assessmentService.createAssessment({
      goalId,
      title: this.newAssessment.title,
      description: this.newAssessment.description,
      assessmentKind: this.newAssessment.assessmentKind,
    });
    if (created) {
      this.newAssessment.title = '';
      this.newAssessment.description = '';
      this.showCreateForm.set(false);
      this.editingQuestionsForId.set(created.id);
      this.notifications.success('Assessment created', 'Add questions below to begin testing.');
    }
  }

  async deleteAssessment(id: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Delete assessment?',
      text: 'All questions and attempt records for this assessment will be removed.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (ok) {
      this.assessmentService.deleteAssessment(id);
      this.notifications.success('Assessment deleted');
    }
  }

  addQuestion(assessmentId: string): void {
    if (!this.newQuestion.prompt.trim()) return;
    const options =
      this.newQuestion.type === 'TrueFalse'
        ? ['True', 'False']
        : this.newQuestion.type === 'MultipleChoice'
          ? this.newQuestion.optionsCsv
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

    const created = this.assessmentService.addQuestion({
      assessmentId,
      topicId: this.newQuestion.topicId || undefined,
      type: this.newQuestion.type,
      prompt: this.newQuestion.prompt,
      options,
      correctAnswer: this.newQuestion.correctAnswer || (options[0] ?? ''),
      explanation: '',
      points: 10,
    });
    if (created) {
      this.newQuestion = {
        type: 'MultipleChoice',
        topicId: '',
        prompt: '',
        optionsCsv: '',
        correctAnswer: '',
      };
      this.notifications.success('Question added');
    }
  }

  startAssessment(assessmentId: string): void {
    const qs = this.assessmentService.getQuestionsForAssessment(assessmentId);
    this.draftAnswers = {};
    for (const q of qs) {
      this.draftAnswers[q.id] = {
        questionId: q.id,
        topicId: q.topicId,
        userAnswer: q.options[0] ?? '',
        isCorrect: false,
        confidenceRating: 3,
        selfRating: 3,
      };
    }
    this.takingAssessmentId.set(assessmentId);
  }

  submitAttempt(): void {
    const id = this.takingAssessmentId();
    if (!id) return;
    const attempt = this.assessmentService.submitAttempt({
      assessmentId: id,
      answers: Object.values(this.draftAnswers),
      notes: '',
      applyTopicLevels: this.applyLevelsToTopics,
    });
    if (attempt) {
      this.takingAssessmentId.set(null);
      this.notifications.success(
        `Assessment scored: ${attempt.scorePercentage}%`,
        `Recommended level: ${attempt.recommendedLevel}`
      );
    }
  }
}
