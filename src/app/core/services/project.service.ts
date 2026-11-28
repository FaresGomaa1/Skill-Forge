import { computed, inject, Injectable } from '@angular/core';
import { PracticalProject, ProjectDeliverable } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly storage = inject(LocalStorageService);

  readonly projects = computed(() => this.storage.data().practicalProjects);
  readonly deliverables = computed(() => this.storage.data().projectDeliverables);

  getDeliverablesForProject(projectId: string): ProjectDeliverable[] {
    return this.deliverables().filter((d) => d.projectId === projectId);
  }

  createProject(input: {
    goalId: string;
    skillIds: string[];
    kind: PracticalProject['kind'];
    title: string;
    description: string;
    startDate: string;
    dueDate?: string;
    status: PracticalProject['status'];
    evaluationCriteria: string[];
    deliverableTitles: string[];
  }): PracticalProject | null {
    const now = new Date().toISOString();
    const project: PracticalProject = {
      id: generateId('proj'),
      goalId: input.goalId,
      skillIds: input.skillIds,
      kind: input.kind,
      title: input.title.trim(),
      description: input.description.trim(),
      startDate: input.startDate,
      dueDate: input.dueDate || undefined,
      status: input.status,
      evaluationCriteria: input.evaluationCriteria.filter((c) => c.trim().length > 0),
      transferEffectivenessRating: 3,
      finalResult: '',
      lessonsLearned: '',
      createdAt: now,
      updatedAt: now,
    };

    const newDeliverables: ProjectDeliverable[] = input.deliverableTitles
      .map((t) => t.trim())
      .filter(Boolean)
      .map((title) => ({
        id: generateId('deliv'),
        projectId: project.id,
        title,
        completed: false,
      }));

    const ok = this.storage.updateData((data) => ({
      ...data,
      practicalProjects: [project, ...data.practicalProjects],
      projectDeliverables: [...data.projectDeliverables, ...newDeliverables],
    }));
    return ok ? project : null;
  }

  updateProject(id: string, patch: Partial<PracticalProject>): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      practicalProjects: data.practicalProjects.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: now } : p
      ),
    }));
  }

  deleteProject(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      practicalProjects: data.practicalProjects.filter((p) => p.id !== id),
    }));
  }

  addDeliverable(projectId: string, title: string): boolean {
    const trimmed = title.trim();
    if (!trimmed) return false;
    const deliverable: ProjectDeliverable = {
      id: generateId('deliv'),
      projectId,
      title: trimmed,
      completed: false,
    };
    return this.storage.updateData((data) => ({
      ...data,
      projectDeliverables: [...data.projectDeliverables, deliverable],
    }));
  }

  toggleDeliverable(deliverableId: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      projectDeliverables: data.projectDeliverables.map((d) =>
        d.id === deliverableId
          ? {
              ...d,
              completed: !d.completed,
              completedAt: !d.completed ? todayLocalDate() : undefined,
            }
          : d
      ),
    }));
  }

  deleteDeliverable(deliverableId: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      projectDeliverables: data.projectDeliverables.filter((d) => d.id !== deliverableId),
    }));
  }
}
