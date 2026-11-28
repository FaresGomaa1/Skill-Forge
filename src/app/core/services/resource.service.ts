import { computed, inject, Injectable } from '@angular/core';
import { LearningResource, ResourceCompletionStatus } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private readonly storage = inject(LocalStorageService);

  readonly resources = computed(() => this.storage.data().learningResources);

  createResource(input: {
    title: string;
    description: string;
    url: string;
    localFileName?: string;
    resourceType: LearningResource['resourceType'];
    goalId?: string;
    skillId?: string;
    topicId?: string;
    rating: number;
    completionStatus: ResourceCompletionStatus;
    notes: string;
  }): LearningResource | null {
    const now = new Date().toISOString();
    const resource: LearningResource = {
      id: generateId('res'),
      title: input.title.trim(),
      description: input.description.trim(),
      url: input.url.trim(),
      localFileName: input.localFileName || undefined,
      resourceType: input.resourceType,
      goalId: input.goalId || undefined,
      skillId: input.skillId || undefined,
      topicId: input.topicId || undefined,
      rating: Math.max(0, Math.min(5, input.rating)),
      completionStatus: input.completionStatus,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    const ok = this.storage.updateData((data) => ({
      ...data,
      learningResources: [resource, ...data.learningResources],
    }));
    return ok ? resource : null;
  }

  updateResource(id: string, patch: Partial<LearningResource>): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      learningResources: data.learningResources.map((r) =>
        r.id === id ? { ...r, ...patch, updatedAt: now } : r
      ),
    }));
  }

  deleteResource(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      learningResources: data.learningResources.filter((r) => r.id !== id),
    }));
  }
}
