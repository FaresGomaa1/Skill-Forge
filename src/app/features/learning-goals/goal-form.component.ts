import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  DifficultyLevel,
  GoalStatus,
  KnowledgeLevel,
  PriorityLevel,
  SuccessCriterion,
} from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { addDaysLocal, generateId, todayLocalDate } from '../../core/utils/date.utils';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-goal-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FontAwesomeModule, PageHeaderComponent],
  template: `
    <sf-page-header
      [title]="isEditMode() ? 'Edit Learning Goal' : 'Create Learning Goal'"
      subtitle="Define your outcome, motivation, difficulty, and measurable success criteria."
      [breadcrumbs]="[
        { label: 'Goals', route: '/goals' },
        { label: isEditMode() ? 'Edit' : 'New Goal' }
      ]"
    >
      <a routerLink="/goals" class="sf-btn sf-btn-secondary text-decoration-none">
        <fa-icon icon="arrow-left" aria-hidden="true"></fa-icon>
        <span>Cancel</span>
      </a>
    </sf-page-header>

    <form [formGroup]="form" (ngSubmit)="submit()" class="sf-surface p-4" novalidate>
      <div class="row g-3">
        <div class="col-md-8">
          <label for="title" class="sf-label">Goal Title *</label>
          <input
            id="title"
            type="text"
            class="sf-input"
            formControlName="title"
            placeholder="e.g., Master Conversational Spanish or Distributed Systems"
          />
          @if (form.controls.title.touched && form.controls.title.invalid) {
            <div class="sf-error-text">Goal title is required (min 3 characters).</div>
          }
        </div>

        <div class="col-md-4">
          <label for="category" class="sf-label">Category *</label>
          <select id="category" class="sf-select" formControlName="category">
            @for (cat of goalService.categories(); track cat.id) {
              <option [value]="cat.name">{{ cat.name }}</option>
            }
          </select>
        </div>

        <div class="col-12">
          <label for="description" class="sf-label">Description</label>
          <textarea
            id="description"
            rows="2"
            class="sf-textarea"
            formControlName="description"
            placeholder="Scope and focus of what you are learning"
          ></textarea>
        </div>

        <div class="col-md-6">
          <label for="motivation" class="sf-label">Motivation (Why I want to learn this)</label>
          <textarea
            id="motivation"
            rows="2"
            class="sf-textarea"
            formControlName="motivation"
            placeholder="Personal or professional reason driving this goal"
          ></textarea>
        </div>

        <div class="col-md-6">
          <label for="expectedOutcome" class="sf-label">Expected Outcome</label>
          <textarea
            id="expectedOutcome"
            rows="2"
            class="sf-textarea"
            formControlName="expectedOutcome"
            placeholder="Concrete capability you want to achieve"
          ></textarea>
        </div>

        <div class="col-6 col-md-3">
          <label for="startDate" class="sf-label">Start Date *</label>
          <input id="startDate" type="date" class="sf-input" formControlName="startDate" />
        </div>

        <div class="col-6 col-md-3">
          <label for="targetCompletionDate" class="sf-label">Target Completion Date *</label>
          <input
            id="targetCompletionDate"
            type="date"
            class="sf-input"
            formControlName="targetCompletionDate"
          />
        </div>

        <div class="col-6 col-md-3">
          <label for="priority" class="sf-label">Priority</label>
          <select id="priority" class="sf-select" formControlName="priority">
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>

        <div class="col-6 col-md-3">
          <label for="difficulty" class="sf-label">Difficulty Level</label>
          <select id="difficulty" class="sf-select" formControlName="difficulty">
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Expert">Expert</option>
          </select>
        </div>

        <div class="col-6 col-md-3">
          <label for="status" class="sf-label">Current Status</label>
          <select id="status" class="sf-select" formControlName="status">
            <option value="Not Started">Not Started</option>
            <option value="Planning">Planning</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
        </div>

        <div class="col-6 col-md-3">
          <label for="initialKnowledgeLevel" class="sf-label">Initial Knowledge</label>
          <select id="initialKnowledgeLevel" class="sf-select" formControlName="initialKnowledgeLevel">
            <option value="Unknown">Unknown</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Mastered">Mastered</option>
          </select>
        </div>

        <div class="col-6 col-md-3">
          <label for="currentKnowledgeLevel" class="sf-label">Current Knowledge</label>
          <select id="currentKnowledgeLevel" class="sf-select" formControlName="currentKnowledgeLevel">
            <option value="Unknown">Unknown</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
            <option value="Mastered">Mastered</option>
          </select>
        </div>

        <div class="col-6 col-md-3">
          <label for="estimatedHours" class="sf-label">Estimated Hours *</label>
          <input
            id="estimatedHours"
            type="number"
            min="1"
            max="5000"
            class="sf-input"
            formControlName="estimatedHours"
          />
        </div>

        <!-- Measurable Success Criteria -->
        <div class="col-12">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <label class="sf-label mb-0">Measurable Success Criteria</label>
            <button
              type="button"
              class="sf-btn sf-btn-secondary sf-btn-sm"
              (click)="addCriterion()"
            >
              <fa-icon icon="plus" aria-hidden="true"></fa-icon>
              <span>Add Criterion</span>
            </button>
          </div>
          <div class="d-flex flex-column gap-2" formArrayName="criteriaControls">
            @for (ctrl of criteriaArray.controls; track $index) {
              <div class="d-flex gap-2">
                <input
                  type="text"
                  class="sf-input"
                  [formControlName]="$index"
                  placeholder="e.g., Score >= 85% on comprehensive practice exam"
                />
                <button
                  type="button"
                  class="sf-btn sf-btn-secondary sf-btn-sm"
                  aria-label="Remove criterion"
                  (click)="removeCriterion($index)"
                >
                  <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                </button>
              </div>
            }
          </div>
        </div>

        <div class="col-12">
          <label for="notes" class="sf-label">Notes</label>
          <textarea id="notes" rows="2" class="sf-textarea" formControlName="notes"></textarea>
        </div>
      </div>

      <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top" style="border-color: var(--sf-border) !important;">
        <a routerLink="/goals" class="sf-btn sf-btn-secondary text-decoration-none">Cancel</a>
        <button type="submit" class="sf-btn sf-btn-primary" [disabled]="submitting()">
          <fa-icon icon="check" aria-hidden="true"></fa-icon>
          <span>{{ isEditMode() ? 'Save Changes' : 'Create Goal' }}</span>
        </button>
      </div>
    </form>
  `,
})
export class GoalFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly goalService = inject(LearningGoalService);
  private readonly notifications = inject(NotificationService);

  readonly isEditMode = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly submitting = signal(false);
  private existingCriteria: SuccessCriterion[] = [];

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    category: ['Software & Engineering', Validators.required],
    motivation: [''],
    expectedOutcome: [''],
    startDate: [todayLocalDate(), Validators.required],
    targetCompletionDate: [addDaysLocal(todayLocalDate(), 30), Validators.required],
    priority: ['High' as PriorityLevel],
    difficulty: ['Intermediate' as DifficultyLevel],
    status: ['Planning' as GoalStatus],
    initialKnowledgeLevel: ['Beginner' as KnowledgeLevel],
    currentKnowledgeLevel: ['Beginner' as KnowledgeLevel],
    estimatedHours: [20, [Validators.required, Validators.min(1)]],
    notes: [''],
    criteriaControls: this.fb.array<FormControl<string>>([]),
  });

  get criteriaArray(): FormArray<FormControl<string>> {
    return this.form.controls.criteriaControls;
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      const goal = this.goalService.getGoalById(id);
      if (!goal) {
        this.notifications.error('Goal not found');
        this.router.navigate(['/goals']);
        return;
      }
      this.isEditMode.set(true);
      this.editingId.set(id);
      this.existingCriteria = goal.successCriteria;
      this.form.patchValue({
        title: goal.title,
        description: goal.description,
        category: goal.category,
        motivation: goal.motivation,
        expectedOutcome: goal.expectedOutcome,
        startDate: goal.startDate,
        targetCompletionDate: goal.targetCompletionDate,
        priority: goal.priority,
        difficulty: goal.difficulty,
        status: goal.status,
        initialKnowledgeLevel: goal.initialKnowledgeLevel,
        currentKnowledgeLevel: goal.currentKnowledgeLevel,
        estimatedHours: goal.estimatedHours,
        notes: goal.notes,
      });
      goal.successCriteria.forEach((c) => {
        this.criteriaArray.push(this.fb.nonNullable.control(c.description));
      });
    } else {
      this.addCriterion();
    }
  }

  addCriterion(): void {
    this.criteriaArray.push(this.fb.nonNullable.control(''));
  }

  removeCriterion(index: number): void {
    this.criteriaArray.removeAt(index);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notifications.warning('Validation required', 'Please fill out required fields.');
      return;
    }

    this.submitting.set(true);
    const val = this.form.getRawValue();
    const successCriteria: SuccessCriterion[] = val.criteriaControls
      .map((text, idx) => {
        const prev = this.existingCriteria[idx];
        return {
          id: prev?.id ?? generateId('sc'),
          description: text.trim(),
          achieved: prev?.achieved ?? false,
        };
      })
      .filter((c) => c.description.length > 0);

    const payload = {
      title: val.title.trim(),
      description: val.description.trim(),
      category: val.category,
      motivation: val.motivation.trim(),
      expectedOutcome: val.expectedOutcome.trim(),
      startDate: val.startDate,
      targetCompletionDate: val.targetCompletionDate,
      priority: val.priority,
      difficulty: val.difficulty,
      status: val.status,
      initialKnowledgeLevel: val.initialKnowledgeLevel,
      currentKnowledgeLevel: val.currentKnowledgeLevel,
      estimatedHours: Number(val.estimatedHours),
      successCriteria,
      notes: val.notes.trim(),
    };

    if (this.isEditMode() && this.editingId()) {
      const ok = this.goalService.updateGoal(this.editingId()!, payload);
      this.submitting.set(false);
      if (ok) {
        this.notifications.success('Goal updated');
        this.router.navigate(['/goals', this.editingId()]);
      }
    } else {
      const created = this.goalService.createGoal(payload);
      this.submitting.set(false);
      if (created) {
        this.notifications.success('Learning goal created');
        this.router.navigate(['/goals', created.id]);
      }
    }
  }
}
