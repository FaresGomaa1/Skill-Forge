import { computed, inject, Injectable } from '@angular/core';
import {
  GoalStatus,
  LearningCategory,
  LearningGoal,
  SkillForgeData,
  SuccessCriterion,
} from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';

export type GoalInput = Omit<
  LearningGoal,
  'id' | 'actualHours' | 'progressPercentage' | 'createdAt' | 'updatedAt' | 'completedAt'
>;

@Injectable({ providedIn: 'root' })
export class LearningGoalService {
  private readonly storage = inject(LocalStorageService);

  readonly goals = computed(() => this.storage.data().learningGoals);
  readonly categories = computed(() => this.storage.data().learningCategories);
  readonly activeGoals = computed(() =>
    this.goals().filter((g) => g.status === 'In Progress' || g.status === 'Planning')
  );
  readonly completedGoals = computed(() =>
    this.goals().filter((g) => g.status === 'Completed')
  );

  getGoalById(id: string): LearningGoal | undefined {
    return this.goals().find((g) => g.id === id);
  }

  createGoal(input: GoalInput): LearningGoal | null {
    const now = new Date().toISOString();
    const newGoal: LearningGoal = {
      ...input,
      id: generateId('goal'),
      actualHours: 0,
      progressPercentage: this.computeGoalProgressFromCriteria(input.successCriteria),
      createdAt: now,
      updatedAt: now,
      completedAt: input.status === 'Completed' ? todayLocalDate() : undefined,
    };

    const ok = this.storage.updateData((data) => ({
      ...data,
      learningGoals: [newGoal, ...data.learningGoals],
    }));

    return ok ? newGoal : null;
  }

  updateGoal(id: string, patch: Partial<GoalInput>): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => {
      const updatedGoals = data.learningGoals.map((goal) => {
        if (goal.id !== id) return goal;
        const merged: LearningGoal = {
          ...goal,
          ...patch,
          updatedAt: now,
          completedAt:
            patch.status === 'Completed'
              ? goal.completedAt ?? todayLocalDate()
              : patch.status
                ? undefined
                : goal.completedAt,
        };
        return merged;
      });
      return this.recalculateGoalMetrics({ ...data, learningGoals: updatedGoals }, id);
    });
  }

  setGoalStatus(id: string, status: GoalStatus): boolean {
    return this.updateGoal(id, { status });
  }

  toggleCriterion(goalId: string, criterionId: string): boolean {
    return this.storage.updateData((data) => {
      const now = new Date().toISOString();
      const goals = data.learningGoals.map((g) => {
        if (g.id !== goalId) return g;
        const criteria = g.successCriteria.map((c) =>
          c.id === criterionId ? { ...c, achieved: !c.achieved } : c
        );
        return { ...g, successCriteria: criteria, updatedAt: now };
      });
      return this.recalculateGoalMetrics({ ...data, learningGoals: goals }, goalId);
    });
  }

  deleteGoal(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      learningGoals: data.learningGoals.filter((g) => g.id !== id),
    }));
  }

  addCategory(name: string, color = '#1d4ed8'): LearningCategory | null {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const existing = this.categories().find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const category: LearningCategory = {
      id: generateId('cat'),
      name: trimmed,
      color,
    };
    const ok = this.storage.updateData((data) => ({
      ...data,
      learningCategories: [...data.learningCategories, category],
    }));
    return ok ? category : null;
  }

  recalculateGoalMetrics(data: SkillForgeData, goalId: string): SkillForgeData {
    const goal = data.learningGoals.find((g) => g.id === goalId);
    if (!goal) return data;

    const sessionsMinutes = data.learningSessions
      .filter((s) => s.goalId === goalId)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const actualHours = Math.round((sessionsMinutes / 60) * 100) / 100;

    const tasks = data.learningTasks.filter((t) => t.goalId === goalId);
    const topics = data.topics.filter((t) => t.goalId === goalId);
    const criteria = goal.successCriteria;

    let progressPercentage = goal.progressPercentage;
    if (goal.status === 'Completed') {
      progressPercentage = 100;
    } else if (tasks.length > 0 || topics.length > 0 || criteria.length > 0) {
      const weights: number[] = [];
      if (tasks.length > 0) {
        const doneTasks = tasks.filter((t) => t.status === 'Completed').length;
        weights.push((doneTasks / tasks.length) * 100);
      }
      if (topics.length > 0) {
        const doneTopics = topics.filter((t) => t.status === 'Completed').length;
        weights.push((doneTopics / topics.length) * 100);
      }
      if (criteria.length > 0) {
        const doneCrit = criteria.filter((c) => c.achieved).length;
        weights.push((doneCrit / criteria.length) * 100);
      }
      progressPercentage = Math.round(
        weights.reduce((a, b) => a + b, 0) / weights.length
      );
    } else if (goal.estimatedHours > 0) {
      progressPercentage = Math.min(
        95,
        Math.round((actualHours / goal.estimatedHours) * 100)
      );
    } else {
      progressPercentage = 0;
    }

    const updatedGoals = data.learningGoals.map((g) =>
      g.id === goalId ? { ...g, actualHours, progressPercentage } : g
    );

    return { ...data, learningGoals: updatedGoals };
  }

  private computeGoalProgressFromCriteria(criteria: SuccessCriterion[]): number {
    if (!criteria.length) return 0;
    const done = criteria.filter((c) => c.achieved).length;
    return Math.round((done / criteria.length) * 100);
  }
}
