import { computed, inject, Injectable } from '@angular/core';
import {
  KnowledgeLevel,
  LearningTask,
  RoadmapItemStatus,
  Skill,
  Topic,
} from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';
import { LearningGoalService } from './learning-goal.service';

@Injectable({ providedIn: 'root' })
export class RoadmapService {
  private readonly storage = inject(LocalStorageService);
  private readonly goalService = inject(LearningGoalService);

  readonly skills = computed(() =>
    [...this.storage.data().skills].sort((a, b) => a.order - b.order)
  );
  readonly topics = computed(() =>
    [...this.storage.data().topics].sort((a, b) => a.order - b.order)
  );
  readonly tasks = computed(() =>
    [...this.storage.data().learningTasks].sort((a, b) => a.order - b.order)
  );

  getSkillsForGoal(goalId: string): Skill[] {
    return this.skills().filter((s) => s.goalId === goalId);
  }

  getTopicsForSkill(skillId: string): Topic[] {
    return this.topics().filter((t) => t.skillId === skillId);
  }

  getTopicsForGoal(goalId: string): Topic[] {
    return this.topics().filter((t) => t.goalId === goalId);
  }

  getTasksForTopic(topicId: string): LearningTask[] {
    return this.tasks().filter((t) => t.topicId === topicId);
  }

  getTasksForGoal(goalId: string): LearningTask[] {
    return this.tasks().filter((t) => t.goalId === goalId);
  }

  createSkill(input: {
    goalId: string;
    title: string;
    description: string;
    priority: Skill['priority'];
    estimatedMinutes: number;
    dueDate?: string;
    notes?: string;
  }): Skill | null {
    const now = new Date().toISOString();
    const existingCount = this.getSkillsForGoal(input.goalId).length;
    const skill: Skill = {
      id: generateId('skill'),
      goalId: input.goalId,
      title: input.title.trim(),
      description: input.description.trim(),
      status: 'Not Started',
      priority: input.priority,
      order: existingCount,
      estimatedMinutes: Math.max(0, input.estimatedMinutes),
      actualMinutes: 0,
      dueDate: input.dueDate || undefined,
      notes: input.notes?.trim() ?? '',
      resourceIds: [],
      createdAt: now,
      updatedAt: now,
    };

    const ok = this.storage.updateData((data) =>
      this.goalService.recalculateGoalMetrics(
        { ...data, skills: [...data.skills, skill] },
        input.goalId
      )
    );
    return ok ? skill : null;
  }

  updateSkill(id: string, patch: Partial<Skill>): boolean {
    const target = this.skills().find((s) => s.id === id);
    if (!target) return false;
    const now = new Date().toISOString();
    return this.storage.updateData((data) => {
      const skills = data.skills.map((s) =>
        s.id === id
          ? {
              ...s,
              ...patch,
              updatedAt: now,
              completedAt:
                patch.status === 'Completed'
                  ? s.completedAt ?? todayLocalDate()
                  : patch.status
                    ? undefined
                    : s.completedAt,
            }
          : s
      );
      return this.goalService.recalculateGoalMetrics({ ...data, skills }, target.goalId);
    });
  }

  deleteSkill(id: string): boolean {
    const target = this.skills().find((s) => s.id === id);
    if (!target) return false;
    return this.storage.updateData((data) => {
      const skills = data.skills.filter((s) => s.id !== id);
      return this.goalService.recalculateGoalMetrics({ ...data, skills }, target.goalId);
    });
  }

  reorderSkill(skillId: string, direction: 'up' | 'down'): boolean {
    const target = this.skills().find((s) => s.id === skillId);
    if (!target) return false;
    const siblings = this.getSkillsForGoal(target.goalId);
    const idx = siblings.findIndex((s) => s.id === skillId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return false;

    const a = siblings[idx];
    const b = siblings[swapIdx];
    return this.storage.updateData((data) => ({
      ...data,
      skills: data.skills.map((s) => {
        if (s.id === a.id) return { ...s, order: b.order };
        if (s.id === b.id) return { ...s, order: a.order };
        return s;
      }),
    }));
  }

  createTopic(input: {
    goalId: string;
    skillId: string;
    title: string;
    description: string;
    priority: Topic['priority'];
    knowledgeLevel: KnowledgeLevel;
    confidenceRating: number;
    estimatedMinutes: number;
    dueDate?: string;
    notes?: string;
  }): Topic | null {
    const now = new Date().toISOString();
    const existingCount = this.getTopicsForSkill(input.skillId).length;
    const topic: Topic = {
      id: generateId('topic'),
      goalId: input.goalId,
      skillId: input.skillId,
      title: input.title.trim(),
      description: input.description.trim(),
      status: 'Not Started',
      priority: input.priority,
      knowledgeLevel: input.knowledgeLevel,
      confidenceRating: input.confidenceRating,
      order: existingCount,
      estimatedMinutes: Math.max(0, input.estimatedMinutes),
      actualMinutes: 0,
      dueDate: input.dueDate || undefined,
      notes: input.notes?.trim() ?? '',
      resourceIds: [],
      createdAt: now,
      updatedAt: now,
    };

    const ok = this.storage.updateData((data) =>
      this.goalService.recalculateGoalMetrics(
        { ...data, topics: [...data.topics, topic] },
        input.goalId
      )
    );
    return ok ? topic : null;
  }

  updateTopic(id: string, patch: Partial<Topic>): boolean {
    const target = this.topics().find((t) => t.id === id);
    if (!target) return false;
    const now = new Date().toISOString();
    return this.storage.updateData((data) => {
      const topics = data.topics.map((t) =>
        t.id === id
          ? {
              ...t,
              ...patch,
              updatedAt: now,
              completedAt:
                patch.status === 'Completed'
                  ? t.completedAt ?? todayLocalDate()
                  : patch.status
                    ? undefined
                    : t.completedAt,
            }
          : t
      );
      return this.goalService.recalculateGoalMetrics({ ...data, topics }, target.goalId);
    });
  }

  deleteTopic(id: string): boolean {
    const target = this.topics().find((t) => t.id === id);
    if (!target) return false;
    return this.storage.updateData((data) => {
      const topics = data.topics.filter((t) => t.id !== id);
      return this.goalService.recalculateGoalMetrics({ ...data, topics }, target.goalId);
    });
  }

  reorderTopic(topicId: string, direction: 'up' | 'down'): boolean {
    const target = this.topics().find((t) => t.id === topicId);
    if (!target) return false;
    const siblings = this.getTopicsForSkill(target.skillId);
    const idx = siblings.findIndex((t) => t.id === topicId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return false;

    const a = siblings[idx];
    const b = siblings[swapIdx];
    return this.storage.updateData((data) => ({
      ...data,
      topics: data.topics.map((t) => {
        if (t.id === a.id) return { ...t, order: b.order };
        if (t.id === b.id) return { ...t, order: a.order };
        return t;
      }),
    }));
  }

  createTask(input: {
    goalId: string;
    skillId: string;
    topicId: string;
    title: string;
    description: string;
    priority: LearningTask['priority'];
    estimatedMinutes: number;
    dueDate?: string;
    notes?: string;
  }): LearningTask | null {
    const now = new Date().toISOString();
    const existingCount = this.getTasksForTopic(input.topicId).length;
    const task: LearningTask = {
      id: generateId('task'),
      goalId: input.goalId,
      skillId: input.skillId,
      topicId: input.topicId,
      title: input.title.trim(),
      description: input.description.trim(),
      status: 'Not Started',
      priority: input.priority,
      order: existingCount,
      estimatedMinutes: Math.max(0, input.estimatedMinutes),
      actualMinutes: 0,
      dueDate: input.dueDate || undefined,
      notes: input.notes?.trim() ?? '',
      resourceIds: [],
      createdAt: now,
      updatedAt: now,
    };

    const ok = this.storage.updateData((data) =>
      this.goalService.recalculateGoalMetrics(
        { ...data, learningTasks: [...data.learningTasks, task] },
        input.goalId
      )
    );
    return ok ? task : null;
  }

  updateTaskStatus(id: string, status: RoadmapItemStatus): boolean {
    return this.updateTask(id, { status });
  }

  updateTask(id: string, patch: Partial<LearningTask>): boolean {
    const target = this.tasks().find((t) => t.id === id);
    if (!target) return false;
    const now = new Date().toISOString();
    return this.storage.updateData((data) => {
      const learningTasks = data.learningTasks.map((t) =>
        t.id === id
          ? {
              ...t,
              ...patch,
              updatedAt: now,
              completedAt:
                patch.status === 'Completed'
                  ? t.completedAt ?? todayLocalDate()
                  : patch.status
                    ? undefined
                    : t.completedAt,
            }
          : t
      );
      return this.goalService.recalculateGoalMetrics(
        { ...data, learningTasks },
        target.goalId
      );
    });
  }

  deleteTask(id: string): boolean {
    const target = this.tasks().find((t) => t.id === id);
    if (!target) return false;
    return this.storage.updateData((data) => {
      const learningTasks = data.learningTasks.filter((t) => t.id !== id);
      return this.goalService.recalculateGoalMetrics(
        { ...data, learningTasks },
        target.goalId
      );
    });
  }
}
