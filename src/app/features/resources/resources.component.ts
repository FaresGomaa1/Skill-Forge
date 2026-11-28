import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { ResourceCompletionStatus, ResourceType } from '../../core/models';
import { LearningGoalService } from '../../core/services/learning-goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { ResourceService } from '../../core/services/resource.service';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';

@Component({
  selector: 'sf-resources',
  standalone: true,
  imports: [FormsModule, FontAwesomeModule, PageHeaderComponent, EmptyStateComponent],
  template: `
    <sf-page-header
      title="Learning Resources Library"
      subtitle="Organize websites, books, videos, courses, documentation, PDF metadata, and personal notes."
    >
      <button type="button" class="sf-btn sf-btn-primary" (click)="showForm.set(!showForm())">
        <fa-icon icon="plus" aria-hidden="true"></fa-icon>
        <span>Add Resource</span>
      </button>
    </sf-page-header>

    <!-- Browser Limitation Disclosure -->
    <div class="sf-surface-subtle p-3 mb-4 small sf-text-secondary d-flex align-items-start gap-2">
      <fa-icon icon="circle-info" class="mt-1 sf-status-info" aria-hidden="true"></fa-icon>
      <div>
        <strong>Browser Storage Note:</strong> SkillForge saves resource metadata and URLs in localStorage. If you select a local PDF file for temporary in-session viewing, the browser cannot persist arbitrary local file paths or large binary files after you close or reload the tab.
      </div>
    </div>

    @if (showForm()) {
      <form (ngSubmit)="createResource()" class="sf-surface p-4 mb-4">
        <h2 class="h6 mb-3">Save Learning Resource</h2>
        <div class="row g-3">
          <div class="col-md-5">
            <label class="sf-label">Title *</label>
            <input type="text" class="sf-input" name="rTitle" [(ngModel)]="newResource.title" required />
          </div>
          <div class="col-md-3">
            <label class="sf-label">Type</label>
            <select class="sf-select" name="rType" [(ngModel)]="newResource.resourceType">
              <option value="Website">Website</option>
              <option value="Book">Book</option>
              <option value="Video">Video</option>
              <option value="Course">Course</option>
              <option value="PDF">PDF</option>
              <option value="Documentation">Documentation</option>
              <option value="Personal Note">Personal Note</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="sf-label">Related Goal</label>
            <select class="sf-select" name="rGoal" [(ngModel)]="newResource.goalId">
              <option value="">General / Unassigned</option>
              @for (g of goalService.goals(); track g.id) {
                <option [value]="g.id">{{ g.title }}</option>
              }
            </select>
          </div>
          <div class="col-md-6">
            <label class="sf-label">URL (optional)</label>
            <input type="url" class="sf-input" name="rUrl" [(ngModel)]="newResource.url" placeholder="https://..." />
          </div>
          <div class="col-md-3">
            <label class="sf-label">Status</label>
            <select class="sf-select" name="rStatus" [(ngModel)]="newResource.completionStatus">
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="sf-label">Rating (0-5)</label>
            <input type="number" min="0" max="5" class="sf-input" name="rRating" [(ngModel)]="newResource.rating" />
          </div>
          <div class="col-12">
            <label class="sf-label">Description / Notes</label>
            <textarea rows="2" class="sf-textarea" name="rDesc" [(ngModel)]="newResource.description"></textarea>
          </div>
          @if (newResource.resourceType === 'PDF') {
            <div class="col-12">
              <label class="sf-label">Temporary Local PDF Selection (current browser session only)</label>
              <input type="file" accept="application/pdf" class="form-control" (change)="onLocalPdfSelected($event)" />
            </div>
          }
        </div>
        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="sf-btn sf-btn-secondary sf-btn-sm" (click)="showForm.set(false)">Cancel</button>
          <button type="submit" class="sf-btn sf-btn-primary sf-btn-sm">Save Resource</button>
        </div>
      </form>
    }

    <!-- Filter Bar -->
    <section class="sf-surface p-3 mb-4">
      <div class="row g-2">
        <div class="col-md-5">
          <input
            type="search"
            class="sf-input"
            placeholder="Search resources..."
            [ngModel]="search()"
            (ngModelChange)="search.set($event)"
          />
        </div>
        <div class="col-6 col-md-4">
          <select class="sf-select" [ngModel]="filterType()" (ngModelChange)="filterType.set($event)">
            <option value="">All Types</option>
            <option value="Website">Website</option>
            <option value="Book">Book</option>
            <option value="Video">Video</option>
            <option value="Course">Course</option>
            <option value="PDF">PDF</option>
            <option value="Documentation">Documentation</option>
            <option value="Personal Note">Personal Note</option>
          </select>
        </div>
        <div class="col-6 col-md-3">
          <select class="sf-select" [ngModel]="filterStatus()" (ngModelChange)="filterStatus.set($event)">
            <option value="">All Statuses</option>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>
    </section>

    @if (filteredResources().length === 0) {
      <sf-empty-state
        icon="book"
        title="No matching resources"
        description="Save books, articles, courses, documentation, or study notes linked to your goals."
        actionLabel="Add First Resource"
        actionIcon="plus"
        (actionClick)="showForm.set(true)"
      ></sf-empty-state>
    } @else {
      <div class="row g-3">
        @for (res of filteredResources(); track res.id) {
          <div class="col-md-6 col-xl-4">
            <article class="sf-surface p-4 h-100 d-flex flex-column justify-content-between gap-2">
              <div>
                <div class="sf-meta-inline mb-2">
                  <span>{{ res.resourceType }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ goalTitle(res.goalId) }}</span>
                  @if (res.rating > 0) {
                    <span aria-hidden="true">·</span>
                    <span class="sf-tabular">Rating {{ res.rating }}/5</span>
                  }
                </div>
                <h2 class="h6 mb-2">{{ res.title }}</h2>
                <p class="small sf-text-secondary mb-2">{{ res.description || 'No description.' }}</p>
                @if (res.url) {
                  <a
                    [href]="res.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="small text-decoration-none sf-text-accent d-inline-flex align-items-center gap-1"
                  >
                    <fa-icon icon="link" aria-hidden="true"></fa-icon>
                    <span>Open Resource</span>
                  </a>
                }
                @if (res.localFileName) {
                  <div class="small sf-text-muted mt-1">
                    File metadata: {{ res.localFileName }}
                    @if (tempSessionUrls[res.id]) {
                      · <a [href]="tempSessionUrls[res.id]" target="_blank" rel="noopener noreferrer" class="sf-text-accent">Preview (this session)</a>
                    }
                  </div>
                }
              </div>

              <div class="d-flex justify-content-between align-items-center pt-2 border-top" style="border-color: var(--sf-border) !important;">
                <select
                  class="sf-select sf-btn-sm"
                  style="width: auto;"
                  [ngModel]="res.completionStatus"
                  (ngModelChange)="resourceService.updateResource(res.id, { completionStatus: $event })"
                >
                  <option value="Not Started">Not Started</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
                <button
                  type="button"
                  class="sf-btn sf-btn-ghost sf-btn-sm sf-status-danger"
                  aria-label="Delete resource"
                  (click)="deleteResource(res.id)"
                >
                  <fa-icon icon="trash" aria-hidden="true"></fa-icon>
                </button>
              </div>
            </article>
          </div>
        }
      </div>
    }
  `,
})
export class ResourcesComponent {
  readonly goalService = inject(LearningGoalService);
  readonly resourceService = inject(ResourceService);
  private readonly notifications = inject(NotificationService);

  readonly showForm = signal(false);
  readonly search = signal('');
  readonly filterType = signal('');
  readonly filterStatus = signal('');

  tempSessionUrls: Record<string, string> = {};
  private pendingTempUrl: string | null = null;

  newResource = {
    title: '',
    description: '',
    url: '',
    localFileName: '',
    resourceType: 'Website' as ResourceType,
    goalId: '',
    rating: 4,
    completionStatus: 'Not Started' as ResourceCompletionStatus,
  };

  readonly filteredResources = computed(() => {
    const q = this.search().trim().toLowerCase();
    return this.resourceService.resources().filter((r) => {
      if (this.filterType() && r.resourceType !== this.filterType()) return false;
      if (this.filterStatus() && r.completionStatus !== this.filterStatus()) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !r.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  });

  goalTitle(id?: string): string {
    if (!id) return 'General';
    return this.goalService.getGoalById(id)?.title ?? 'Goal';
  }

  onLocalPdfSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.newResource.localFileName = file.name;
    this.pendingTempUrl = URL.createObjectURL(file);
  }

  createResource(): void {
    if (!this.newResource.title.trim()) return;
    const created = this.resourceService.createResource({
      title: this.newResource.title,
      description: this.newResource.description,
      url: this.newResource.url,
      localFileName: this.newResource.localFileName || undefined,
      resourceType: this.newResource.resourceType,
      goalId: this.newResource.goalId || undefined,
      rating: Number(this.newResource.rating),
      completionStatus: this.newResource.completionStatus,
      notes: '',
    });
    if (created) {
      if (this.pendingTempUrl) {
        this.tempSessionUrls[created.id] = this.pendingTempUrl;
        this.pendingTempUrl = null;
      }
      this.newResource = {
        title: '',
        description: '',
        url: '',
        localFileName: '',
        resourceType: 'Website',
        goalId: '',
        rating: 4,
        completionStatus: 'Not Started',
      };
      this.showForm.set(false);
      this.notifications.success('Resource saved');
    }
  }

  async deleteResource(id: string): Promise<void> {
    const ok = await this.notifications.confirm({
      title: 'Delete resource?',
      text: 'This removes the resource from your library.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (ok) {
      this.resourceService.deleteResource(id);
      this.notifications.success('Resource deleted');
    }
  }
}
