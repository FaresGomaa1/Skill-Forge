import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { KnowledgeLevel, PriorityLevel, RoadmapItemStatus } from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReviewService } from '../../core/services/review.service';
import { RoadmapService } from '../../core/services/roadmap.service';
import { formatMinutesHuman } from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-roadmap',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    FontAwesomeModule,
    PageHeaderComponent,
    EmptyStateComponent,
  ],
  template: `
    <sf-page-header
      title="Learning Roadmap & Curriculum"
      subtitle="Structure every goal into Skills, Topics, and actionable Learning Tasks."
    >
      <div class="sf-segmented" role="group" aria-label="Roadmap view mode">
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="viewMode() === 'tree'"
          (click)="viewMode.set('tree')"
        >
          Hierarchical
        </button>
        <button
          type="button"
          class="sf-segmented-btn"
          [class.is-active]="viewMode() === 'visual'"
          (click)="viewMode.set('visual')"
        >
          Visual Pipeline
        </button>
      </div>
    </sf-page-header>

    @if (goals().length === 0) {
      <sf-empty-state
        icon="route"
        title="No learning goals yet"
        description="Create a learning goal first, then break it down into skills, topics, and tasks."
        actionLabel="Create First Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else {
      <!-- Goal Picker + Add Skill -->
      <section class="sf-surface p-3 mb-4 d-flex flex-wrap align-items-end justify-content-between gap-3">
        <div class="flex-grow-1" style="min-width: 240px; max-width: 440px;">
          <label for="roadmap-goal-select" class="sf-label">Select Learning Goal</label>
          <select
            id="roadmap-goal-select"
            class="sf-select"
            [ngModel]="selectedGoalId()"
            (ngModelChange)="selectedGoalId.set($event)"
          >
            @for (g of goals(); track g.id) {
              <option [value]="g.id">{{ g.title }} ({{ g.progressPercentage }}%)</option>
            }
          </select>
        </div>
        <button
          type="button"
          class="sf-btn sf-btn-primary"
          (click)="showAddSkill.set(!showAddSkill())"
        >
          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
          <span>Add Skill</span>
        </button>
      </section>

      @if (showAddSkill()) {
        <form (ngSubmit)="addSkill()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">New Skill Module</h2>
          <div class="row g-3">
            <div class="col-md-5">
              <label for="new-skill-title" class="sf-label">Skill Title *</label>
              <input
                id="new-skill-title"
                type="text"
                class="sf-input"
                name="skillTitle"
                [(ngModel)]="newSkill.title"
                required
                placeholder="e.g., Verb Conjugation or Web API Architecture"
              />
            </div>
            <div class="col-md-3">
              <label for="new-skill-priority" class="sf-label">Priority</label>
              <select id="new-skill-priority" class="sf-select" name="skillPriority" [(ngModel)]="newSkill.priority">
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div class="col-md-2">
              <label for="new-skill-est" class="sf-label">Est. Minutes</label>
              <input
                id="new-skill-est"
                type="number"
                min="15"
                class="sf-input"
                name="skillEst"
                [(ngModel)]="newSkill.estimatedMinutes"
              />
            </div>
            <div class="col-md-2">
              <label for="new-skill-due" class="sf-label">Due Date</label>
              <input id="new-skill-due" type="date" class="sf-input" name="skillDue" [(ngModel)]="newSkill.dueDate" />
            </div>
            <div class="col-12">
              <label for="new-skill-desc" class="sf-label">Description</label>
              <input id="new-skill-desc" type="text" class="sf-input" name="skillDesc" [(ngModel)]="newSkill.description" />
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showAddSkill.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Skill</button>
          </div>
        </form>
      }

      @if (goalSkills().length === 0) {
        <sf-empty-state
          icon="layer-group"
          title="No skills in this roadmap yet"
          description="Break your goal into core skill areas, then add topics and concrete learning tasks."
          actionLabel="Add First Skill"
          actionIcon="plus"
          (actionClick)="showAddSkill.set(true)"
        ></sf-empty-state>
      } @else if (viewMode() === 'tree') {
        <!-- HIERARCHICAL TREE VIEW -->
        <div class="d-flex flex-column gap-4">
          @for (skill of goalSkills(); track skill.id; let sIdx = $index; let sLast = $last) {
            <article class="sf-surface p-4">
              <div class="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
                <div class="min-w-0">
                  <div class="sf-meta-inline mb-1">
                    <span>Skill {{ sIdx + 1 }}</span>
                    <span aria-hidden="true">·</span>
                    <span>Priority: {{ skill.priority }}</span>
                    <span aria-hidden="true">·</span>
                    <span class="sf-tabular">{{ formatMins(skill.actualMinutes) }} / {{ formatMins(skill.estimatedMinutes) }}</span>
                  </div>
                  <h2 class="h5 mb-1">{{ skill.title }}</h2>
                  @if (skill.description) {
                    <p class="small sf-text-secondary mb-0">{{ skill.description }}</p>
                  }
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2">
                  <select
                    class="sf-select sf-btn-sm"
                    style="width: auto;"
                    [attr.aria-label]="'Status for ' + skill.title"
                    [ngModel]="skill.status"
                    (ngModelChange)="updateSkillStatus(skill.id, $event)"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Blocked">Blocked</option>
                  </select>
                  <button
                    type="button"
                    class="sf-btn sf-btn-secondary sf-btn-sm"
                    [disabled]="sIdx === 0"
                    aria-label="Move skill up"
                    (click)="roadmapService.reorderSkill(skill.id, 'up')"
                  >
                    <fa-icon icon="arrow-up" aria-hidden="true"></fa-icon>
                  </button>
                  <button
                    type="button"
                    class="sf-btn sf-btn-secondary sf-btn-sm"
                    [disabled]="sLast"
                    aria-label="Move skill down"
                    (click)="roadmapService.reorderSkill(skill.id, 'down')"
                  >
                    <fa-icon icon="arrow-down" aria-hidden="true"></fa-icon>
                  </button>
                  <button
                    type="button"
                    class="sf-btn sf-btn-primary sf-btn-sm"
                    (click)="activeTopicSkillId.set(activeTopicSkillId() === skill.id ? null : skill.id)"
                  >
                    <fa-icon icon="plus" aria-hidden="true"></fa-icon>
                    <span>Topic</span>
                  </button>
                  <button
                    type="button"
                    class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                    aria-label="Delete skill"
                    (click)="deleteSkill(skill.id, skill.title)"
                  >
                    <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                  </button>
                </div>
              </div>

              @if (activeTopicSkillId() === skill.id) {
                <form (ngSubmit)="addTopic(skill.id)" class="sf-surface-subtle p-3 mb-3">
                  <div class="row g-2 align-items-end">
                    <div class="col-md-4">
                      <label class="sf-label">Topic Title *</label>
                      <input type="text" class="sf-input" name="topicTitle" [(ngModel)]="newTopic.title" required />
                    </div>
                    <div class="col-md-3">
                      <label class="sf-label">Knowledge Level</label>
                      <select class="sf-select" name="topicLevel" [(ngModel)]="newTopic.knowledgeLevel">
                        <option value="Unknown">Unknown</option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                        <option value="Mastered">Mastered</option>
                      </select>
                    </div>
                    <div class="col-md-2">
                      <label class="sf-label">Est. Mins</label>
                      <input type="number" min="10" class="sf-input" name="topicEst" [(ngModel)]="newTopic.estimatedMinutes" />
                    </div>
                    <div class="col-md-3 d-flex gap-2">
                      <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Add Topic</button>
                      <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="activeTopicSkillId.set(null)">Cancel</button>
                    </div>
                  </div>
                </form>
              }

              <!-- Topics List -->
              <div class="d-flex flex-column gap-3 ps-md-3 border-start" style="border-color: var(--sf-border) !important;">
                @for (topic of roadmapService.getTopicsForSkill(skill.id); track topic.id) {
                  <div class="sf-surface-subtle p-3">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                      <div>
                        <div class="fw-semibold">{{ topic.title }}</div>
                        <div class="sf-meta-inline">
                          <span>Knowledge: {{ topic.knowledgeLevel }}</span>
                          <span aria-hidden="true">·</span>
                          <span>Confidence: {{ topic.confidenceRating }}/5</span>
                          <span aria-hidden="true">·</span>
                          <span class="sf-tabular">{{ formatMins(topic.actualMinutes) }} logged</span>
                        </div>
                      </div>
                      <div class="d-flex flex-wrap align-items-center gap-2">
                        <select
                          class="sf-select sf-btn-sm"
                          style="width: auto;"
                          [attr.aria-label]="'Knowledge level for ' + topic.title"
                          [ngModel]="topic.knowledgeLevel"
                          (ngModelChange)="updateTopicKnowledge(topic.id, $event)"
                        >
                          <option value="Unknown">Unknown</option>
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                          <option value="Mastered">Mastered</option>
                        </select>
                        <select
                          class="sf-select sf-btn-sm"
                          style="width: auto;"
                          [attr.aria-label]="'Status for ' + topic.title"
                          [ngModel]="topic.status"
                          (ngModelChange)="updateTopicStatus(topic.id, $event)"
                        >
                          <option value="Not Started">Not Started</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                          <option value="Blocked">Blocked</option>
                        </select>
                        <button
                          type="button"
                          class="sf-btn sf-btn-secondary sf-btn-sm"
                          title="Schedule spaced repetition review"
                          (click)="scheduleTopicReview(topic.id)"
                        >
                          <fa-icon icon="calendar-check" aria-hidden="true"></fa-icon>
                          <span>Review</span>
                        </button>
                        <button
                          type="button"
                          class="sf-btn sf-btn-secondary sf-btn-sm"
                          (click)="activeTaskTopicId.set(activeTaskTopicId() === topic.id ? null : topic.id)"
                        >
                          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
                          <span>Task</span>
                        </button>
                        <button
                          type="button"
                          class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                          aria-label="Delete topic"
                          (click)="deleteTopic(topic.id, topic.title)"
                        >
                          <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                        </button>
                      </div>
                    </div>

                    @if (activeTaskTopicId() === topic.id) {
                      <form (ngSubmit)="addTask(skill.id, topic.id)" class="sf-surface p-2 mb-2">
                        <div class="row g-2 align-items-end">
                          <div class="col-md-5">
                            <input
                              type="text"
                              class="sf-input"
                              name="taskTitle"
                              placeholder="Task title (e.g., Solve 15 practice problems)"
                              [(ngModel)]="newTask.title"
                              required
                            />
                          </div>
                          <div class="col-md-2">
                            <select class="sf-select" name="taskPrio" [(ngModel)]="newTask.priority">
                              <option value="Low">Low</option>
                              <option value="Medium">Medium</option>
                              <option value="High">High</option>
                              <option value="Critical">Critical</option>
                            </select>
                          </div>
                          <div class="col-md-2">
                            <input type="date" class="sf-input" name="taskDue" [(ngModel)]="newTask.dueDate" />
                          </div>
                          <div class="col-md-3 d-flex gap-2">
                            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Task</button>
                            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="activeTaskTopicId.set(null)">Cancel</button>
                          </div>
                        </div>
                      </form>
                    }

                    <!-- Tasks -->
                    @for (task of roadmapService.getTasksForTopic(topic.id); track task.id) {
                      <div class="d-flex align-items-center justify-content-between gap-2 py-1 border-top" style="border-color: var(--sf-border) !important;">
                        <label class="d-flex align-items-center gap-2 small mb-0 cursor-pointer">
                          <input
                            type="checkbox"
                            class="form-check-input"
                            [checked]="task.status === 'Completed'"
                            (change)="toggleTask(task.id, task.status)"
                          />
                          <span [class.text-decoration-line-through]="task.status === 'Completed'" [class.sf-text-muted]="task.status === 'Completed'">
                            {{ task.title }}
                          </span>
                          @if (task.dueDate) {
                            <span class="sf-text-muted small">· Due {{ task.dueDate }}</span>
                          }
                        </label>
                        <button
                          type="button"
                          class="btn btn-sm border-0 sf-text-muted"
                          aria-label="Delete task"
                          (click)="roadmapService.deleteTask(task.id)"
                        >
                          <fa-icon icon="xmark" aria-hidden="true"></fa-icon>
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            </article>
          }
        </div>
      } @else {
        <!-- VISUAL PIPELINE VIEW -->
        <div class="row g-3">
          @for (skill of goalSkills(); track skill.id; let idx = $index) {
            <div class="col-md-6 col-xl-4">
              <article class="sf-surface p-4 h-100">
                <div class="small sf-mono sf-text-accent mb-1">Stage {{ idx + 1 }} · {{ skill.status }}</div>
                <h2 class="h5 mb-3">{{ skill.title }}</h2>
                <div class="d-flex flex-column gap-2">
                  @for (topic of roadmapService.getTopicsForSkill(skill.id); track topic.id) {
                    <div class="sf-surface-subtle p-2">
                      <div class="d-flex justify-content-between align-items-center small fw-semibold">
                        <span>{{ topic.title }}</span>
                        <span>{{ topic.knowledgeLevel }}</span>
                      </div>
                      <div class="small sf-text-muted sf-tabular mt-1">
                        {{ roadmapService.getTasksForTopic(topic.id).length }} tasks · Status: {{ topic.status }}
                      </div>
                    </div>
                  }
                </div>
              </article>
            </div>
          }
        </div>
      }
    }
  `,
})
export class RoadmapComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  readonly roadmapService = inject(RoadmapService);
  private readonly reviewService = inject(ReviewService);
  private readonly notifications = inject(NotificationService);

  readonly goals = this.goalService.goals;
  readonly selectedGoalId = signal<string>('');
  readonly viewMode = signal<'tree' | 'visual'>('tree');
  readonly showAddSkill = signal(false);
  readonly activeTopicSkillId = signal<string | null>(null);
  readonly activeTaskTopicId = signal<string | null>(null);

  newSkill = {
    title: '',
    description: '',
    priority: 'Medium' as PriorityLevel,
    estimatedMinutes: 180,
    dueDate: '',
  };

  newTopic = {
    title: '',
    knowledgeLevel: 'Beginner' as KnowledgeLevel,
    estimatedMinutes: 90,
  };

  newTask = {
    title: '',
    priority: 'Medium' as PriorityLevel,
    dueDate: '',
  };

  readonly goalSkills = computed(() =>
    this.roadmapService.getSkillsForGoal(this.selectedGoalId())
  );

  ngOnInit(): void {
    const qGoalId = this.route.snapshot.queryParamMap.get('goalId');
    const goals = this.goals();
    if (qGoalId && goals.some((g) => g.id === qGoalId)) {
      this.selectedGoalId.set(qGoalId);
    } else if (goals.length > 0) {
      this.selectedGoalId.set(goals[0].id);
    }
  }

  addSkill(): void {
    if (!this.newSkill.title.trim()) return;
    const created = this.roadmapService.createSkill({
      goalId: this.selectedGoalId(),
      title: this.newSkill.title,
      description: this.newSkill.description,
      priority: this.newSkill.priority,
      estimatedMinutes: Number(this.newSkill.estimatedMinutes) || 60,
      dueDate: this.newSkill.dueDate || undefined,
    });
    if (created) {
      this.newSkill = { title: '', description: '', priority: 'Medium', estimatedMinutes: 180, dueDate: '' };
      this.showAddSkill.set(false);
      this.notifications.success('Skill added to roadmap');
    }
  }

  updateSkillStatus(skillId: string, status: RoadmapItemStatus): void {
    this.roadmapService.updateSkill(skillId, { status });
  }

  async deleteSkill(id: string, title: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: `Delete skill "${title}"?`,
      text: 'All topics and learning tasks inside this skill will also be removed.',
      confirmText: 'Delete Skill',
      destructive: true,
    });
    if (!ok) return;
    this.roadmapService.deleteSkill(id);
    this.notifications.success('Skill deleted');
  }

  addTopic(skillId: string): void {
    if (!this.newTopic.title.trim()) return;
    const created = this.roadmapService.createTopic({
      goalId: this.selectedGoalId(),
      skillId,
      title: this.newTopic.title,
      description: '',
      priority: 'Medium',
      knowledgeLevel: this.newTopic.knowledgeLevel,
      confidenceRating: 3,
      estimatedMinutes: Number(this.newTopic.estimatedMinutes) || 60,
    });
    if (created) {
      this.newTopic = { title: '', knowledgeLevel: 'Beginner', estimatedMinutes: 90 };
      this.activeTopicSkillId.set(null);
      this.notifications.success('Topic added');
    }
  }

  updateTopicStatus(topicId: string, status: RoadmapItemStatus): void {
    this.roadmapService.updateTopic(topicId, { status });
  }

  updateTopicKnowledge(topicId: string, knowledgeLevel: KnowledgeLevel): void {
    this.roadmapService.updateTopic(topicId, { knowledgeLevel });
    this.notifications.info('Topic knowledge level updated');
  }

  async deleteTopic(id: string, title: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: `Delete topic "${title}"?`,
      text: 'All tasks under this topic will also be removed.',
      confirmText: 'Delete Topic',
      destructive: true,
    });
    if (!ok) return;
    this.roadmapService.deleteTopic(id);
    this.notifications.success('Topic deleted');
  }

  addTask(skillId: string, topicId: string): void {
    if (!this.newTask.title.trim()) return;
    const created = this.roadmapService.createTask({
      goalId: this.selectedGoalId(),
      skillId,
      topicId,
      title: this.newTask.title,
      description: '',
      priority: this.newTask.priority,
      estimatedMinutes: 30,
      dueDate: this.newTask.dueDate || undefined,
    });
    if (created) {
      this.newTask = { title: '', priority: 'Medium', dueDate: '' };
      this.activeTaskTopicId.set(null);
      this.notifications.success('Task added');
    }
  }

  toggleTask(taskId: string, current: RoadmapItemStatus): void {
    const next: RoadmapItemStatus = current === 'Completed' ? 'Not Started' : 'Completed';
    this.roadmapService.updateTaskStatus(taskId, next);
  }

  scheduleTopicReview(topicId: string): void {
    const sched = this.reviewService.scheduleTopicReview(topicId);
    if (sched) {
      this.notifications.success('Topic scheduled in Review Center', `Next review: ${sched.nextReviewDate}`);
    }
  }

  formatMins(mins: number): string {
    return formatMinutesHuman(mins);
  }
}
