import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { CustomQuiz, DifficultyLevel, Flashcard, QuizQuestion } from '../../core/models';
import { FlashcardService } from '../../core/services/flashcard.service';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { RoadmapService } from '../../core/services/roadmap.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-active-recall',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule, PageHeaderComponent, EmptyStateComponent],
  template: `
    <sf-page-header
      title="Retrieval Practice & Active Recall"
      subtitle="Attempt answers from memory before revealing explanations to strengthen long-term retention."
    >
      <div class="sf-segmented" role="group" aria-label="Active recall mode">
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="activeTab() === 'flashcards'"
          (click)="activeTab.set('flashcards')"
        >
          Flashcards ({{ flashcardService.flashcards().length }})
        </button>
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="activeTab() === 'quizzes'"
          (click)="activeTab.set('quizzes')"
        >
          Custom Quizzes ({{ flashcardService.quizzes().length }})
        </button>
      </div>
    </sf-page-header>

    @if (goals().length === 0) {
      <sf-empty-state
        icon="brain"
        title="Create a learning goal first"
        description="Flashcards and quizzes connect directly to your learning goals and topics."
        actionLabel="Create Learning Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else if (activeTab() === 'flashcards') {
      <!-- Study Mode -->
      @if (studyQueue().length > 0 && studyIndex() < studyQueue().length) {
        @let card = studyQueue()[studyIndex()];
        <section class="sf-surface p-4 mb-4" aria-label="Active flashcard study">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <span class="small sf-mono sf-text-muted">
              Card {{ studyIndex() + 1 }} of {{ studyQueue().length }} · {{ goalTitle(card.goalId) }} · {{ card.difficulty }}
            </span>
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="stopStudy()">
              Exit Study
            </button>
          </div>
          <h2 class="h5 mb-3">{{ card.question }}</h2>

          <div class="mb-3">
            <label for="recall-attempt" class="sf-label">Your Recall Attempt (try answering before revealing)</label>
            <textarea
              id="recall-attempt"
              rows="2"
              class="sf-textarea"
              placeholder="Write or summarize your answer before checking..."
              [(ngModel)]="userRecallAttempt"
            ></textarea>
          </div>

          @if (!answerRevealed()) {
            <button type="button" class="sf-btn sf-btn-primary" (click)="answerRevealed.set(true)">
              <fa-icon icon="eye" aria-hidden="true"></fa-icon>
              <span>Reveal Answer</span>
            </button>
          } @else {
            <div class="sf-surface-subtle p-3 mb-3">
              <div class="small fw-semibold sf-text-muted mb-1">Correct Answer</div>
              <p class="mb-2 fw-medium">{{ card.answer }}</p>
              @if (card.explanation) {
                <div class="small sf-text-secondary">Explanation: {{ card.explanation }}</div>
              }
            </div>
            <div class="d-flex flex-wrap align-items-center gap-3">
              <div class="d-flex align-items-center gap-2 small">
                <label for="fc-conf" class="mb-0">Confidence (1-5):</label>
                <input
                  id="fc-conf"
                  type="number"
                  min="1"
                  max="5"
                  class="sf-input"
                  style="width: 72px;"
                  [(ngModel)]="studyConfidence"
                />
              </div>
              <button type="button" class="sf-btn sf-btn-secondary" (click)="gradeCard(card, false)">
                <fa-icon icon="xmark" class="sf-status-danger" aria-hidden="true"></fa-icon>
                <span>Needs Practice</span>
              </button>
              <button type="button" class="sf-btn sf-btn-primary" (click)="gradeCard(card, true)">
                <fa-icon icon="check" aria-hidden="true"></fa-icon>
                <span>Recalled Correctly</span>
              </button>
            </div>
          }
        </section>
      }

      <!-- Toolbar & Add Flashcard -->
      <section class="sf-surface p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div class="d-flex flex-wrap align-items-center gap-2">
          <select class="sf-select sf-btn-sm" style="width: auto;" [ngModel]="filterGoalId()" (ngModelChange)="filterGoalId.set($event)">
            <option value="">All Goals</option>
            @for (g of goals(); track g.id) {
              <option [value]="g.id">{{ g.title }}</option>
            }
          </select>
          <button
            type="button"
            class="sf-btn sf-btn-primary sf-btn-sm"
            [disabled]="filteredCards().length === 0"
            (click)="startStudy()"
          >
            <fa-icon icon="play" aria-hidden="true"></fa-icon>
            <span>Practice Deck ({{ filteredCards().length }})</span>
          </button>
        </div>
        <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showAddCard.set(!showAddCard())">
          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
          <span>New Flashcard</span>
        </button>
      </section>

      @if (showAddCard()) {
        <form (ngSubmit)="createFlashcard()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">Create Flashcard</h2>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="sf-label">Goal *</label>
              <select class="sf-select" name="fcGoal" [(ngModel)]="newCard.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Topic (Optional)</label>
              <select class="sf-select" name="fcTopic" [(ngModel)]="newCard.topicId">
                <option value="">None</option>
                @for (t of roadmap.getTopicsForGoal(newCard.goalId || goals()[0].id); track t.id) {
                  <option [value]="t.id">{{ t.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Difficulty</label>
              <select class="sf-select" name="fcDiff" [(ngModel)]="newCard.difficulty">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="sf-label">Question *</label>
              <textarea rows="2" class="sf-textarea" name="fcQ" [(ngModel)]="newCard.question" required></textarea>
            </div>
            <div class="col-md-6">
              <label class="sf-label">Answer *</label>
              <textarea rows="2" class="sf-textarea" name="fcA" [(ngModel)]="newCard.answer" required></textarea>
            </div>
            <div class="col-12">
              <label class="sf-label">Explanation / Context</label>
              <input type="text" class="sf-input" name="fcExp" [(ngModel)]="newCard.explanation" />
            </div>
            <div class="col-12">
              <label class="d-flex align-items-center gap-2 small">
                <input type="checkbox" name="fcSpaced" [(ngModel)]="newCard.scheduleForSpacedRepetition" />
                <span>Automatically enroll in Spaced Repetition Review Center</span>
              </label>
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showAddCard.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Flashcard</button>
          </div>
        </form>
      }

      @if (filteredCards().length === 0) {
        <sf-empty-state
          icon="brain"
          title="No flashcards yet"
          description="Create active recall flashcards with questions, answers, and explanations to test your memory."
          actionLabel="Create First Flashcard"
          actionIcon="plus"
          (actionClick)="showAddCard.set(true)"
        ></sf-empty-state>
      } @else {
        <div class="row g-3">
          @for (card of filteredCards(); track card.id) {
            <div class="col-md-6">
              <article class="sf-surface p-4 h-100 d-flex flex-column justify-content-between gap-2">
                <div>
                  <div class="sf-meta-inline mb-2">
                    <span>{{ goalTitle(card.goalId) }}</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ card.difficulty }}</span>
                    <span aria-hidden="true">·</span>
                    <span class="sf-tabular">
                      {{ card.correctCount }}/{{ card.correctCount + card.incorrectCount }} correct
                    </span>
                  </div>
                  <h3 class="h6 mb-2">{{ card.question }}</h3>
                  <p class="small sf-text-secondary mb-0">{{ card.answer }}</p>
                </div>
                <div class="d-flex justify-content-between align-items-center pt-2 border-top small" style="border-color: var(--sf-border) !important;">
                  <span class="sf-text-muted">Confidence: {{ card.lastConfidence }}/5</span>
                  <button
                    type="button"
                    class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                    aria-label="Delete flashcard"
                    (click)="deleteCard(card.id)"
                  >
                    <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                  </button>
                </div>
              </article>
            </div>
          }
        </div>
      }
    } @else {
      <!-- CUSTOM QUIZZES TAB -->
      <section class="sf-surface p-3 mb-4 d-flex justify-content-between align-items-center">
        <span class="small sf-text-secondary">Build quick self-quizzes combining multiple-choice and open-ended prompts.</span>
        <button type="button" class="sf-btn sf-btn-primary sf-btn-sm" (click)="showAddQuiz.set(!showAddQuiz())">
          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
          <span>Create Quiz</span>
        </button>
      </section>

      @if (showAddQuiz()) {
        <form (ngSubmit)="saveQuiz()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">New Custom Quiz</h2>
          <div class="row g-3 mb-3">
            <div class="col-md-5">
              <label class="sf-label">Goal *</label>
              <select class="sf-select" name="qGoal" [(ngModel)]="quizDraft.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-7">
              <label class="sf-label">Quiz Title *</label>
              <input type="text" class="sf-input" name="qTitle" [(ngModel)]="quizDraft.title" required />
            </div>
          </div>
          <div class="sf-surface-subtle p-3 mb-3">
            <div class="small fw-semibold mb-2">Add Question to Quiz ({{ quizDraft.questions.length }} added)</div>
            <div class="row g-2">
              <div class="col-md-3">
                <select class="sf-select" name="qqType" [(ngModel)]="quizQuestionDraft.type">
                  <option value="MultipleChoice">Multiple Choice</option>
                  <option value="OpenEnded">Open-Ended</option>
                </select>
              </div>
              <div class="col-md-9">
                <input type="text" class="sf-input" name="qqPrompt" placeholder="Question prompt" [(ngModel)]="quizQuestionDraft.prompt" />
              </div>
              @if (quizQuestionDraft.type === 'MultipleChoice') {
                <div class="col-md-6">
                  <input type="text" class="sf-input" name="qqOpts" placeholder="Comma-separated options" [(ngModel)]="quizQuestionDraft.optionsCsv" />
                </div>
              }
              <div class="col-md-6">
                <input type="text" class="sf-input" name="qqAns" placeholder="Correct / reference answer" [(ngModel)]="quizQuestionDraft.correctAnswer" />
              </div>
            </div>
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm mt-2" (click)="appendQuizQuestion()">
              Add Question
            </button>
          </div>
          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showAddQuiz.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm" [disabled]="quizDraft.questions.length === 0">Save Quiz</button>
          </div>
        </form>
      }

      @if (runningQuiz(); as quiz) {
        <section class="sf-surface p-4 mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h2 class="h5 mb-0">{{ quiz.title }}</h2>
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="runningQuiz.set(null)">Close</button>
          </div>
          @for (q of quiz.questions; track q.id; let idx = $index) {
            <div class="sf-surface-subtle p-3 mb-3">
              <div class="fw-semibold small mb-2">{{ idx + 1 }}. {{ q.prompt }}</div>
              @if (q.type === 'MultipleChoice') {
                @for (opt of q.options; track opt) {
                  <label class="d-flex align-items-center gap-2 small mb-1 cursor-pointer">
                    <input type="radio" [name]="'quiz_' + q.id" [value]="opt" [(ngModel)]="quizAnswers[q.id]" />
                    <span>{{ opt }}</span>
                  </label>
                }
              } @else {
                <textarea rows="2" class="sf-textarea" [(ngModel)]="quizAnswers[q.id]" placeholder="Write your response..."></textarea>
              }
            </div>
          }
          <button type="button" class="sf-btn sf-btn-primary" (click)="gradeQuiz(quiz)">Submit Quiz</button>
        </section>
      }

      <div class="row g-3">
        @for (quiz of flashcardService.quizzes(); track quiz.id) {
          <div class="col-md-6">
            <article class="sf-surface p-4">
              <div class="sf-meta-inline mb-1">
                <span>{{ goalTitle(quiz.goalId) }}</span>
                <span aria-hidden="true">·</span>
                <span>{{ quiz.questions.length }} questions</span>
                @if (quiz.lastScorePercentage !== undefined) {
                  <span aria-hidden="true">·</span>
                  <span class="sf-tabular">Last score: {{ quiz.lastScorePercentage }}%</span>
                }
              </div>
              <h3 class="h5 mb-3">{{ quiz.title }}</h3>
              <div class="d-flex gap-2">
                <button type="button" class="sf-btn sf-btn-primary sf-btn-sm" (click)="startQuiz(quiz)">
                  <fa-icon icon="play" aria-hidden="true"></fa-icon>
                  <span>Start Quiz</span>
                </button>
                <button type="button" class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger" (click)="flashcardService.deleteQuiz(quiz.id)">
                  Delete
                </button>
              </div>
            </article>
          </div>
        }
      </div>
    }
  `,
})
export class ActiveRecallComponent {
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  readonly roadmap = inject(RoadmapService);
  readonly flashcardService = inject(FlashcardService);
  private readonly notifications = inject(NotificationService);

  readonly goals = this.goalService.goals;
  readonly activeTab = signal<'flashcards' | 'quizzes'>('flashcards');
  readonly filterGoalId = signal('');
  readonly showAddCard = signal(false);
  readonly showAddQuiz = signal(false);

  // Study mode
  readonly studyQueue = signal<Flashcard[]>([]);
  readonly studyIndex = signal(0);
  readonly answerRevealed = signal(false);
  userRecallAttempt = '';
  studyConfidence = 3;

  // Quiz mode
  readonly runningQuiz = signal<CustomQuiz | null>(null);
  quizAnswers: Record<string, string> = {};

  newCard = {
    goalId: this.goals()[0]?.id ?? '',
    topicId: '',
    question: '',
    answer: '',
    explanation: '',
    difficulty: 'Intermediate' as DifficultyLevel,
    scheduleForSpacedRepetition: true,
  };

  quizDraft: {
    goalId: string;
    title: string;
    questions: Omit<QuizQuestion, 'id'>[];
  } = {
    goalId: this.goals()[0]?.id ?? '',
    title: '',
    questions: [],
  };

  quizQuestionDraft = {
    type: 'MultipleChoice' as 'MultipleChoice' | 'OpenEnded',
    prompt: '',
    optionsCsv: '',
    correctAnswer: '',
  };

  readonly filteredCards = computed(() =>
    this.flashcardService
      .flashcards()
      .filter((f) => !this.filterGoalId() || f.goalId === this.filterGoalId())
  );

  goalTitle(id: string): string {
    return this.goalService.getGoalById(id)?.title ?? 'Goal';
  }

  createFlashcard(): void {
    const goalId = this.newCard.goalId || this.goals()[0]?.id;
    if (!goalId || !this.newCard.question.trim() || !this.newCard.answer.trim()) return;
    const topic = this.newCard.topicId
      ? this.roadmap.topics().find((t) => t.id === this.newCard.topicId)
      : undefined;
    const created = this.flashcardService.createFlashcard({
      goalId,
      skillId: topic?.skillId,
      topicId: topic?.id,
      question: this.newCard.question,
      answer: this.newCard.answer,
      explanation: this.newCard.explanation,
      difficulty: this.newCard.difficulty,
      scheduleForSpacedRepetition: this.newCard.scheduleForSpacedRepetition,
    });
    if (created) {
      this.newCard.question = '';
      this.newCard.answer = '';
      this.newCard.explanation = '';
      this.showAddCard.set(false);
      this.notifications.success('Flashcard saved');
    }
  }

  async deleteCard(id: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Delete flashcard?',
      text: 'This removes the flashcard and its review schedule.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (ok) {
      this.flashcardService.deleteFlashcard(id);
    }
  }

  startStudy(): void {
    this.studyQueue.set([...this.filteredCards()]);
    this.studyIndex.set(0);
    this.answerRevealed.set(false);
    this.userRecallAttempt = '';
    this.studyConfidence = 3;
  }

  stopStudy(): void {
    this.studyQueue.set([]);
    this.studyIndex.set(0);
  }

  gradeCard(card: Flashcard, correct: boolean): void {
    this.flashcardService.recordFlashcardAttempt(card.id, correct, this.studyConfidence);
    const nextIdx = this.studyIndex() + 1;
    if (nextIdx >= this.studyQueue().length) {
      this.stopStudy();
      this.notifications.success('Recall practice complete!');
    } else {
      this.studyIndex.set(nextIdx);
      this.answerRevealed.set(false);
      this.userRecallAttempt = '';
    }
  }

  appendQuizQuestion(): void {
    if (!this.quizQuestionDraft.prompt.trim()) return;
    const options =
      this.quizQuestionDraft.type === 'MultipleChoice'
        ? this.quizQuestionDraft.optionsCsv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
    this.quizDraft.questions.push({
      type: this.quizQuestionDraft.type,
      prompt: this.quizQuestionDraft.prompt.trim(),
      options,
      correctAnswer: this.quizQuestionDraft.correctAnswer.trim() || (options[0] ?? ''),
      explanation: '',
    });
    this.quizQuestionDraft = {
      type: 'MultipleChoice',
      prompt: '',
      optionsCsv: '',
      correctAnswer: '',
    };
  }

  saveQuiz(): void {
    const goalId = this.quizDraft.goalId || this.goals()[0]?.id;
    if (!goalId || !this.quizDraft.title.trim() || this.quizDraft.questions.length === 0) return;
    const created = this.flashcardService.createQuiz({
      goalId,
      title: this.quizDraft.title,
      description: '',
      questions: this.quizDraft.questions,
    });
    if (created) {
      this.quizDraft = { goalId, title: '', questions: [] };
      this.showAddQuiz.set(false);
      this.notifications.success('Custom quiz saved');
    }
  }

  startQuiz(quiz: CustomQuiz): void {
    this.quizAnswers = {};
    for (const q of quiz.questions) {
      this.quizAnswers[q.id] = q.options[0] ?? '';
    }
    this.runningQuiz.set(quiz);
  }

  gradeQuiz(quiz: CustomQuiz): void {
    let correct = 0;
    for (const q of quiz.questions) {
      const given = (this.quizAnswers[q.id] ?? '').trim().toLowerCase();
      if (q.type === 'MultipleChoice') {
        if (given === q.correctAnswer.trim().toLowerCase()) correct++;
      } else if (given.length > 0) {
        correct++;
      }
    }
    const pct = Math.round((correct / Math.max(1, quiz.questions.length)) * 100);
    this.flashcardService.recordQuizScore(quiz.id, pct);
    this.runningQuiz.set(null);
    this.notifications.success(`Quiz completed: ${pct}%`);
  }
}
