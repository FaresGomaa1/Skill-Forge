import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { GoalStatus } from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusLabelComponent } from '../../shared/components/status-label.component';

@Component({
  selector: 'sf-goals-list',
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
      title="Learning Goals"
      subtitle="Define clear outcomes, motivation, measurable success criteria, and target timelines."
    >
      <a routerLink="/goals/new" class="sf-btn sf-btn-primary text-decoration-none">
        <fa-icon icon="plus" aria-hidden="true"></fa-icon>
        <span>Create Learning Goal</span>
      </a>
    </sf-page-header>

    <!-- Search, Filter, Sort Toolbar -->
    <section class="sf-surface p-3 mb-4" aria-label="Filter and sort goals">
      <div class="row g-2 align-items-center">
        <div class="col-md-4">
          <label for="goal-search" class="visually-hidden">Search goals</label>
          <input
            id="goal-search"
            type="search"
            class="sf-input"
            placeholder="Search goals by title or description..."
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
          />
        </div>
        <div class="col-6 col-md-3">
          <label for="goal-status-filter" class="visually-hidden">Filter by status</label>
          <select
            id="goal-status-filter"
            class="sf-select"
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
          >
            <option value="ACTIVE_ALL">All Non-Archived</option>
            <option value="Not Started">Not Started</option>
            <option value="Planning">Planning</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
        <div class="col-6 col-md-3">
          <label for="goal-category-filter" class="visually-hidden">Filter by category</label>
          <select
            id="goal-category-filter"
            class="sf-select"
            [ngModel]="categoryFilter()"
            (ngModelChange)="categoryFilter.set($event)"
          >
            <option value="">All Categories</option>
            @for (cat of goalService.categories(); track cat.id) {
              <option [value]="cat.name">{{ cat.name }}</option>
            }
          </select>
        </div>
        <div class="col-md-2">
          <label for="goal-sort" class="visually-hidden">Sort goals</label>
          <select
            id="goal-sort"
            class="sf-select"
            [ngModel]="sortBy()"
            (ngModelChange)="sortBy.set($event)"
          >
            <option value="updated">Recently Updated</option>
            <option value="progress">Highest Progress</option>
            <option value="priority">Priority</option>
            <option value="targetDate">Target Date</option>
          </select>
        </div>
      </div>
    </section>

    @if (filteredGoals().length === 0) {
      <sf-empty-state
        icon="bullseye"
        title="No matching learning goals"
        description="Create a new learning goal for any subject or skill, or adjust your search and status filters."
        actionLabel="Create Learning Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else {
      <div class="row g-3">
        @for (goal of filteredGoals(); track goal.id) {
          <div class="col-md-6 col-xl-4">
            <article class="sf-surface p-4 h-100 d-flex flex-column justify-content-between gap-3">
              <div>
                <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div class="sf-meta-inline">
                    <span>{{ goal.category }}</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ goal.difficulty }}</span>
                  </div>
                  <sf-status-label
                    [label]="goal.status"
                    [tone]="toneForStatus(goal.status)"
                  ></sf-status-label>
                </div>

                <h2 class="h5 mb-2">
                  <a
                    [routerLink]="['/goals', goal.id]"
                    class="text-decoration-none sf-text-primary"
                  >
                    {{ goal.title }}
                  </a>
                </h2>
                <p class="small sf-text-secondary mb-3">
                  {{ goal.description || 'No description provided.' }}
                </p>
              </div>

              <div>
                <div class="d-flex justify-content-between small mb-1">
                  <span class="sf-text-muted">Progress</span>
                  <span class="fw-semibold sf-tabular">{{ goal.progressPercentage }}%</span>
                </div>
                <div class="sf-progress mb-3">
                  <div class="sf-progress-fill" [style.width.%]="goal.progressPercentage"></div>
                </div>

                <div class="sf-meta-inline mb-3">
                  <span>Priority: {{ goal.priority }}</span>
                  <span aria-hidden="true">·</span>
                  <span class="sf-tabular">{{ goal.actualHours }}h / {{ goal.estimatedHours }}h</span>
                  @if (goal.targetCompletionDate) {
                    <span aria-hidden="true">·</span>
                    <time [attr.datetime]="goal.targetCompletionDate">Due {{ goal.targetCompletionDate }}</time>
                  }
                </div>

                <div class="d-flex flex-wrap gap-2 pt-2 border-top" style="border-color: var(--sf-border) !important;">
                  <a
                    [routerLink]="['/goals', goal.id]"
                    class="sf-btn sf-btn-secondary sf-btn-sm text-decoration-none"
                  >
                    <fa-icon icon="eye" aria-hidden="true"></fa-icon>
                    <span>Details</span>
                  </a>
                  <a
                    [routerLink]="['/goals', goal.id, 'edit']"
                    class="sf-btn sf-btn-ghost sf-btn-sm text-decoration-none"
                  >
                    <fa-icon icon="pen-to-square" aria-hidden="true"></fa-icon>
                    <span>Edit</span>
                  </a>
                  @if (goal.status !== 'Archived') {
                    <button
                      type="button"
                      class="sf-btn sf-btn-ghost sf-btn-sm"
                      (click)="archiveGoal(goal.id)"
                    >
                      <fa-icon icon="box-archive" aria-hidden="true"></fa-icon>
                      <span>Archive</span>
                    </button>
                  } @else {
                    <button
                      type="button"
                      class="sf-btn sf-btn-ghost sf-btn-sm"
                      (click)="restoreGoal(goal.id)"
                    >
                      <fa-icon icon="rotate-left" aria-hidden="true"></fa-icon>
                      <span>Restore</span>
                    </button>
                  }
                  <button
                    type="button"
                    class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger ms-auto"
                    aria-label="Delete goal"
                    (click)="deleteGoal(goal.id, goal.title)"
                  >
                    <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                  </button>
                </div>
              </div>
            </article>
          </div>
        }
      </div>
    }
  `,
})
export class GoalsListComponent {
  readonly goalService = inject(LearningGoalService);
  private readonly notifications = inject(NotificationService);
  readonly router = inject(Router);

  readonly searchTerm = signal('');
  readonly statusFilter = signal<string>('ACTIVE_ALL');
  readonly categoryFilter = signal<string>('');
  readonly sortBy = signal<string>('updated');

  readonly filteredGoals = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const category = this.categoryFilter();
    const sort = this.sortBy();

    const priorityRank = { Critical: 0, High: 1, Medium: 2, Low: 3 };

    return this.goalService
      .goals()
      .filter((g) => {
        if (status === 'ACTIVE_ALL' && g.status === 'Archived') return false;
        if (status !== 'ACTIVE_ALL' && g.status !== status) return false;
        if (category && g.category !== category) return false;
        if (
          term &&
          !g.title.toLowerCase().includes(term) &&
          !g.description.toLowerCase().includes(term) &&
          !g.category.toLowerCase().includes(term)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === 'progress') return b.progressPercentage - a.progressPercentage;
        if (sort === 'priority') return priorityRank[a.priority] - priorityRank[b.priority];
        if (sort === 'targetDate')
          return (a.targetCompletionDate || '9999-12-31').localeCompare(
            b.targetCompletionDate || '9999-12-31'
          );
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  });

  toneForStatus(status: GoalStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
    switch (status) {
      case 'Completed':
        return 'success';
      case 'In Progress':
        return 'info';
      case 'On Hold':
        return 'warning';
      case 'Archived':
      case 'Not Started':
        return 'neutral';
      default:
        return 'info';
    }
  }

  archiveGoal(id: string): void {
    if (this.goalService.setGoalStatus(id, 'Archived')) {
      this.notifications.info('Goal archived');
    }
  }

  restoreGoal(id: string): void {
    if (this.goalService.setGoalStatus(id, 'In Progress')) {
      this.notifications.success('Goal restored to In Progress');
    }
  }

  async deleteGoal(id: string, title: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: `Delete "${title}"?`,
      text: 'This permanently removes the goal and all linked skills, topics, tasks, sessions, and flashcards.',
      confirmText: 'Delete Goal',
      destructive: true,
    });
    if (!ok) return;
    if (this.goalService.deleteGoal(id)) {
      this.notifications.success('Learning goal deleted');
    }
  }
}
