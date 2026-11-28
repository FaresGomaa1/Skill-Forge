import { computed, inject, Injectable } from '@angular/core';
import {
  FeedbackEntry,
  PracticeTask,
  WeaknessRecommendation,
} from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class PracticeService {
  private readonly storage = inject(LocalStorageService);

  readonly practiceTasks = computed(() => this.storage.data().practiceTasks);
  readonly feedbackEntries = computed(() =>
    [...this.storage.data().feedbackEntries].sort((a, b) =>
      b.entryDate.localeCompare(a.entryDate)
    )
  );

  /**
   * Transparent rule-based weakness detection across flashcards, topics, assessments, tasks, and sessions.
   */
  readonly weaknesses = computed<WeaknessRecommendation[]>(() => {
    const data = this.storage.data();
    const today = todayLocalDate();
    const goalMap = new Map(data.learningGoals.map((g) => [g.id, g.title]));
    const topicMap = new Map(data.topics.map((t) => [t.id, t]));
    const items: WeaknessRecommendation[] = [];

    // 1. Frequently incorrect flashcards (incorrect >= 2 and accuracy < 65%)
    for (const fc of data.flashcards) {
      const total = fc.correctCount + fc.incorrectCount;
      if (fc.incorrectCount >= 2 && total > 0 && fc.correctCount / total < 0.65) {
        const accuracy = Math.round((fc.correctCount / total) * 100);
        items.push({
          id: `weak_fc_${fc.id}`,
          category: 'IncorrectFlashcard',
          severity: accuracy < 40 ? 'High' : 'Medium',
          goalId: fc.goalId,
          goalTitle: goalMap.get(fc.goalId) ?? 'Goal',
          topicId: fc.topicId,
          topicTitle: fc.topicId ? topicMap.get(fc.topicId)?.title : undefined,
          title: `Low recall accuracy (${accuracy}%): ${fc.question.slice(0, 72)}`,
          evidence: `${fc.incorrectCount} incorrect vs ${fc.correctCount} correct attempts; last confidence ${fc.lastConfidence}/5.`,
          recommendedAction: 'Create a deliberate retrieval drill and review the underlying explanation before retesting.',
        });
      }
    }

    // 2. Low-confidence topics (confidence <= 2 or Unknown/Beginner while in progress)
    for (const topic of data.topics) {
      if (topic.confidenceRating <= 2) {
        items.push({
          id: `weak_topic_conf_${topic.id}`,
          category: 'LowConfidenceTopic',
          severity: topic.confidenceRating <= 1 ? 'High' : 'Medium',
          goalId: topic.goalId,
          goalTitle: goalMap.get(topic.goalId) ?? 'Goal',
          topicId: topic.id,
          topicTitle: topic.title,
          title: `Low confidence (${topic.confidenceRating}/5) in "${topic.title}"`,
          evidence: `Knowledge level is ${topic.knowledgeLevel}; logged ${topic.actualMinutes}m of practice.`,
          recommendedAction: 'Schedule targeted explanation + solved-example drills for this topic.',
        });
      }
    }

    // 3. Poor assessment results (< 70%)
    for (const att of data.assessmentAttempts) {
      if (att.scorePercentage < 70) {
        const assm = data.placementAssessments.find((a) => a.id === att.assessmentId);
        items.push({
          id: `weak_assm_${att.id}`,
          category: 'PoorAssessment',
          severity: att.scorePercentage < 50 ? 'High' : 'Medium',
          goalId: att.goalId,
          goalTitle: goalMap.get(att.goalId) ?? 'Goal',
          topicId: att.weakTopicIds[0],
          topicTitle: att.weakTopicIds[0]
            ? topicMap.get(att.weakTopicIds[0])?.title
            : undefined,
          title: `Assessment below 70% (${att.scorePercentage}%): ${assm?.title ?? 'Assessment'}`,
          evidence: `${att.weakTopicIds.length} weak topic(s) identified; average confidence ${att.averageConfidence}/5.`,
          recommendedAction: 'Focus deliberate practice on missed assessment concepts before advancing.',
        });
      }
    }

    // 4. Overdue learning tasks
    for (const task of data.learningTasks) {
      if (task.status !== 'Completed' && task.dueDate && task.dueDate < today) {
        items.push({
          id: `weak_task_${task.id}`,
          category: 'OverdueTask',
          severity: task.priority === 'Critical' || task.priority === 'High' ? 'High' : 'Medium',
          goalId: task.goalId,
          goalTitle: goalMap.get(task.goalId) ?? 'Goal',
          topicId: task.topicId,
          topicTitle: topicMap.get(task.topicId)?.title,
          title: `Overdue task: ${task.title}`,
          evidence: `Was due on ${task.dueDate}; current status: ${task.status}.`,
          recommendedAction: 'Break into a 25-minute focused session or adjust scope.',
        });
      }
    }

    // 5. Topics with insufficient practice (< 30m logged while In Progress or estimated >= 90m)
    for (const topic of data.topics) {
      if (
        topic.status !== 'Completed' &&
        topic.estimatedMinutes >= 90 &&
        topic.actualMinutes < 30 &&
        topic.knowledgeLevel !== 'Mastered'
      ) {
        items.push({
          id: `weak_under_${topic.id}`,
          category: 'InsufficientPractice',
          severity: 'Low',
          goalId: topic.goalId,
          goalTitle: goalMap.get(topic.goalId) ?? 'Goal',
          topicId: topic.id,
          topicTitle: topic.title,
          title: `Under-practiced topic: ${topic.title}`,
          evidence: `Only ${topic.actualMinutes}m logged against ${topic.estimatedMinutes}m estimated.`,
          recommendedAction: 'Allocate dedicated practice blocks to build fluency.',
        });
      }
    }

    const severityOrder = { High: 0, Medium: 1, Low: 2 };
    return items.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  });

  createPracticeTask(input: {
    goalId: string;
    topicId?: string;
    title: string;
    description: string;
    weaknessReason: string;
    priority: PracticeTask['priority'];
    targetReps: number;
    dueDate?: string;
  }): PracticeTask | null {
    const now = new Date().toISOString();
    const task: PracticeTask = {
      id: generateId('prac'),
      goalId: input.goalId,
      topicId: input.topicId || undefined,
      title: input.title.trim(),
      description: input.description.trim(),
      weaknessReason: input.weaknessReason.trim(),
      priority: input.priority,
      targetReps: Math.max(1, input.targetReps),
      completedReps: 0,
      status: 'Open',
      dueDate: input.dueDate || undefined,
      createdAt: now,
      updatedAt: now,
    };
    const ok = this.storage.updateData((data) => ({
      ...data,
      practiceTasks: [task, ...data.practiceTasks],
    }));
    return ok ? task : null;
  }

  incrementPracticeRep(taskId: string): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      practiceTasks: data.practiceTasks.map((t) => {
        if (t.id !== taskId) return t;
        const completedReps = Math.min(t.targetReps, t.completedReps + 1);
        return {
          ...t,
          completedReps,
          status: completedReps >= t.targetReps ? 'Completed' : 'In Progress',
          updatedAt: now,
        };
      }),
    }));
  }

  deletePracticeTask(taskId: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      practiceTasks: data.practiceTasks.filter((t) => t.id !== taskId),
    }));
  }

  createFeedbackEntry(input: Omit<FeedbackEntry, 'id' | 'createdAt'>): FeedbackEntry | null {
    const entry: FeedbackEntry = {
      ...input,
      id: generateId('fb'),
      createdAt: new Date().toISOString(),
    };
    const ok = this.storage.updateData((data) => ({
      ...data,
      feedbackEntries: [entry, ...data.feedbackEntries],
    }));
    return ok ? entry : null;
  }

  deleteFeedbackEntry(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      feedbackEntries: data.feedbackEntries.filter((f) => f.id !== id),
    }));
  }
}
