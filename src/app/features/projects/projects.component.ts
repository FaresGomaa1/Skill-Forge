import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ProjectKind, ProjectStatus } from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { ProjectService } from '../../core/services/project.service';
import { todayLocalDate } from '../../core/utils/date.utils';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusLabelComponent } from '../../shared/components/status-label.component';

@Component({
  selector: 'sf-projects',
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
      title="Practical Projects & Transfer of Learning"
      subtitle="Apply your knowledge in real-world exercises, case studies, and portfolio deliverables."
    >
      @if (goals().length > 0) {
        <button type="button" class="sf-btn sf-btn-primary" (click)="showForm.set(!showForm())">
          <fa-icon icon="plus" aria-hidden="true"></fa-icon>
          <span>New Project</span>
        </button>
      }
    </sf-page-header>

    @if (goals().length === 0) {
      <sf-empty-state
        icon="hammer"
        title="Create a learning goal first"
        description="Practical projects demonstrate transfer of learning for a specific goal."
        actionLabel="Create Learning Goal"
        actionIcon="plus"
        (actionClick)="router.navigate(['/goals/new'])"
      ></sf-empty-state>
    } @else {
      @if (showForm()) {
        <form (ngSubmit)="createProject()" class="sf-surface p-4 mb-4">
          <h2 class="h6 mb-3">Create Practical Project / Challenge</h2>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="sf-label">Related Goal *</label>
              <select class="sf-select" name="pGoal" [(ngModel)]="newProject.goalId">
                @for (g of goals(); track g.id) {
                  <option [value]="g.id">{{ g.title }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Type</label>
              <select class="sf-select" name="pKind" [(ngModel)]="newProject.kind">
                <option value="Project">Project</option>
                <option value="Practical Challenge">Practical Challenge</option>
                <option value="Real-World Exercise">Real-World Exercise</option>
                <option value="Case Study">Case Study</option>
                <option value="Portfolio Activity">Portfolio Activity</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="sf-label">Due Date</label>
              <input type="date" class="sf-input" name="pDue" [(ngModel)]="newProject.dueDate" />
            </div>
            <div class="col-12">
              <label class="sf-label">Project Title *</label>
              <input type="text" class="sf-input" name="pTitle" [(ngModel)]="newProject.title" required />
            </div>
            <div class="col-12">
              <label class="sf-label">Description</label>
              <textarea rows="2" class="sf-textarea" name="pDesc" [(ngModel)]="newProject.description"></textarea>
            </div>
            <div class="col-md-6">
              <label class="sf-label">Deliverables (one per line)</label>
              <textarea rows="2" class="sf-textarea" name="pDeliv" [(ngModel)]="newProject.deliverablesText" placeholder="Build prototype&#10;Write evaluation summary"></textarea>
            </div>
            <div class="col-md-6">
              <label class="sf-label">Evaluation Criteria (one per line)</label>
              <textarea rows="2" class="sf-textarea" name="pCrit" [(ngModel)]="newProject.criteriaText" placeholder="Passes edge cases without hints"></textarea>
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showForm.set(false)">Cancel</button>
            <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Project</button>
          </div>
        </form>
      }

      @if (projectService.projects().length === 0) {
        <sf-empty-state
          icon="hammer"
          title="No practical projects yet"
          description="Turn theory into durable skill by creating a real-world challenge, case study, or project."
          actionLabel="Create First Project"
          actionIcon="plus"
          (actionClick)="showForm.set(true)"
        ></sf-empty-state>
      } @else {
        <div class="d-flex flex-column gap-3">
          @for (proj of projectService.projects(); track proj.id) {
            <article class="sf-surface p-4">
              <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <div class="sf-meta-inline mb-1">
                    <span>{{ goalTitle(proj.goalId) }}</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ proj.kind }}</span>
                    @if (proj.dueDate) {
                      <span aria-hidden="true">·</span>
                      <span>Due {{ proj.dueDate }}</span>
                    }
                  </div>
                  <h2 class="h5 mb-1">{{ proj.title }}</h2>
                  <p class="small sf-text-secondary mb-0">{{ proj.description }}</p>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <select
                    class="sf-select sf-btn-sm"
                    style="width: auto;"
                    [ngModel]="proj.status"
                    (ngModelChange)="updateStatus(proj.id, $event)"
                  >
                    <option value="Planned">Planned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                    <option value="Evaluated">Evaluated</option>
                  </select>
                  <button
                    type="button"
                    class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                    aria-label="Delete project"
                    (click)="deleteProject(proj.id, proj.title)"
                  >
                    <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                  </button>
                </div>
              </div>

              <div class="row g-3">
                <!-- Deliverables -->
                <div class="col-md-6">
                  <div class="sf-surface-subtle p-3 h-100">
                    <div class="small fw-semibold mb-2">Deliverables</div>
                    @for (deliv of projectService.getDeliverablesForProject(proj.id); track deliv.id) {
                      <div class="d-flex justify-content-between align-items-center py-1 small">
                        <label class="d-flex align-items-center gap-2 mb-0 cursor-pointer">
                          <input
                            type="checkbox"
                            class="form-check-input"
                            [checked]="deliv.completed"
                            (change)="projectService.toggleDeliverable(deliv.id)"
                          />
                          <span [class.text-decoration-line-through]="deliv.completed" [class.sf-text-muted]="deliv.completed">
                            {{ deliv.title }}
                          </span>
                        </label>
                        <button
                          type="button"
                          class="btn btn-sm border-0 sf-text-muted"
                          aria-label="Remove deliverable"
                          (click)="projectService.deleteDeliverable(deliv.id)"
                        >
                          <fa-icon icon="xmark" aria-hidden="true"></fa-icon>
                        </button>
                      </div>
                    }
                    <div class="d-flex gap-2 mt-2">
                      <input
                        type="text"
                        class="sf-input sf-btn-sm"
                        placeholder="Add deliverable..."
                        [(ngModel)]="newDeliverable[proj.id]"
                      />
                      <button
                        type="button"
                        class="sf-btn sf-btn-secondary sf-btn-sm"
                        (click)="addDeliverable(proj.id)"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Transfer Evaluation -->
                <div class="col-md-6">
                  <div class="sf-surface-subtle p-3 h-100">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <span class="small fw-semibold">Transfer Evaluation</span>
                      <sf-status-label [label]="proj.status" [tone]="proj.status === 'Evaluated' || proj.status === 'Completed' ? 'success' : 'info'"></sf-status-label>
                    </div>
                    @if (proj.evaluationCriteria.length > 0) {
                      <ul class="small sf-text-secondary ps-3 mb-2">
                        @for (crit of proj.evaluationCriteria; track crit) {
                          <li>{{ crit }}</li>
                        }
                      </ul>
                    }
                    <div class="row g-2 small">
                      <div class="col-md-5">
                        <label class="sf-label">Transfer Rating (1-5)</label>
                        <input
                          type="number"
                          min="1"
                          max="5"
                          class="sf-input"
                          [ngModel]="proj.transferEffectivenessRating"
                          (ngModelChange)="projectService.updateProject(proj.id, { transferEffectivenessRating: $event })"
                        />
                      </div>
                      <div class="col-md-7">
                        <label class="sf-label">Lessons Learned</label>
                        <input
                          type="text"
                          class="sf-input"
                          [ngModel]="proj.lessonsLearned"
                          (blur)="saveLessons(proj.id, $event)"
                          placeholder="Key takeaways from applying this skill"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          }
        </div>
      }
    }
  `,
})
export class ProjectsComponent {
  readonly router = inject(Router);
  private readonly goalService = inject(LearningGoalService);
  readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);

  readonly goals = this.goalService.goals;
  readonly showForm = signal(false);
  newDeliverable: Record<string, string> = {};

  newProject = {
    goalId: this.goals()[0]?.id ?? '',
    kind: 'Project' as ProjectKind,
    title: '',
    description: '',
    dueDate: '',
    deliverablesText: '',
    criteriaText: '',
  };

  goalTitle(id: string): string {
    return this.goalService.getGoalById(id)?.title ?? 'Goal';
  }

  createProject(): void {
    const goalId = this.newProject.goalId || this.goals()[0]?.id;
    if (!goalId || !this.newProject.title.trim()) return;
    const created = this.projectService.createProject({
      goalId,
      skillIds: [],
      kind: this.newProject.kind,
      title: this.newProject.title,
      description: this.newProject.description,
      startDate: todayLocalDate(),
      dueDate: this.newProject.dueDate || undefined,
      status: 'Planned',
      evaluationCriteria: this.newProject.criteriaText.split('\n'),
      deliverableTitles: this.newProject.deliverablesText.split('\n'),
    });
    if (created) {
      this.newProject = {
        goalId,
        kind: 'Project',
        title: '',
        description: '',
        dueDate: '',
        deliverablesText: '',
        criteriaText: '',
      };
      this.showForm.set(false);
      this.notifications.success('Practical project created');
    }
  }

  updateStatus(id: string, status: ProjectStatus): void {
    this.projectService.updateProject(id, { status });
  }

  addDeliverable(projectId: string): void {
    const title = this.newDeliverable[projectId] ?? '';
    if (this.projectService.addDeliverable(projectId, title)) {
      this.newDeliverable[projectId] = '';
    }
  }

  saveLessons(projectId: string, event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.projectService.updateProject(projectId, { lessonsLearned: val });
  }

  async deleteProject(id: string, title: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: `Delete "${title}"?`,
      text: 'This removes the project and its deliverables.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (ok) {
      this.projectService.deleteProject(id);
      this.notifications.success('Project deleted');
    }
  }
}
