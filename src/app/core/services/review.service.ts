import { computed, inject, Injectable } from '@angular/core';
import { DifficultyLevel, ReviewHistoryEntry, ReviewSchedule } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { addDaysLocal, generateId, todayLocalDate } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly storage = inject(LocalStorageService);

  readonly schedules = computed(() =>
    [...this.storage.data().reviewSchedules].sort((a, b) =>
      a.nextReviewDate.localeCompare(b.nextReviewDate)
    )
  );
  readonly history = computed(() =>
    [...this.storage.data().reviewHistory].sort((a, b) =>
      b.reviewedAt.localeCompare(a.reviewedAt)
    )
  );

  readonly dueTodaySchedules = computed(() => {
    const today = todayLocalDate();
    return this.schedules().filter((s) => s.nextReviewDate === today);
  });

  readonly overdueSchedules = computed(() => {
    const today = todayLocalDate();
    return this.schedules().filter((s) => s.nextReviewDate < today);
  });

  readonly upcomingSchedules = computed(() => {
    const today = todayLocalDate();
    return this.schedules().filter((s) => s.nextReviewDate > today);
  });

  readonly actionRequiredCount = computed(
    () => this.overdueSchedules().length + this.dueTodaySchedules().length
  );

  /**
   * SM-2 inspired adaptive spaced repetition calculation using configurable default intervals,
   * user quality rating (0-5), confidence (1-5), and item difficulty.
   */
  calculateNextInterval(params: {
    repetitions: number;
    previousIntervalDays: number;
    easeFactor: number;
    quality: number; // 0 - 5
    confidenceRating: number; // 1 - 5
    difficulty?: DifficultyLevel;
    defaultIntervals: number[];
  }): { nextIntervalDays: number; nextRepetitions: number; nextEaseFactor: number } {
    const intervals =
      params.defaultIntervals.length > 0 ? params.defaultIntervals : [1, 3, 7, 14, 30];

    const q = Math.max(0, Math.min(5, Math.round(params.quality)));
    const difficultyPenalty =
      params.difficulty === 'Expert'
        ? 0.85
        : params.difficulty === 'Advanced'
          ? 0.92
          : params.difficulty === 'Beginner'
            ? 1.08
            : 1.0;

    // SM-2 ease factor update
    let nextEaseFactor =
      params.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    nextEaseFactor = Math.max(1.3, Math.round(nextEaseFactor * 100) / 100);

    if (q < 3) {
      return {
        nextIntervalDays: intervals[0] ?? 1,
        nextRepetitions: 0,
        nextEaseFactor,
      };
    }

    const nextRepetitions = params.repetitions + 1;
    let rawInterval: number;

    if (nextRepetitions <= intervals.length) {
      rawInterval = intervals[nextRepetitions - 1];
    } else {
      rawInterval = Math.round(params.previousIntervalDays * nextEaseFactor);
    }

    // Confidence and difficulty adaptation
    const confidenceFactor =
      params.confidenceRating <= 2 ? 0.75 : params.confidenceRating >= 5 ? 1.15 : 1.0;

    const adapted = Math.max(1, Math.round(rawInterval * difficultyPenalty * confidenceFactor));
    return {
      nextIntervalDays: adapted,
      nextRepetitions,
      nextEaseFactor,
    };
  }

  scheduleTopicReview(topicId: string, nextReviewDate = todayLocalDate()): ReviewSchedule | null {
    const topic = this.storage.data().topics.find((t) => t.id === topicId);
    if (!topic) return null;

    const existing = this.schedules().find(
      (s) => s.itemType === 'Topic' && s.itemId === topicId
    );
    if (existing) return existing;

    const now = new Date().toISOString();
    const schedule: ReviewSchedule = {
      id: generateId('rev'),
      itemType: 'Topic',
      itemId: topic.id,
      goalId: topic.goalId,
      topicId: topic.id,
      title: topic.title,
      repetitions: 0,
      intervalDays: this.storage.settings().spacedRepetitionIntervals[0] ?? 1,
      easeFactor: 2.5,
      nextReviewDate,
      createdAt: now,
      updatedAt: now,
    };

    const ok = this.storage.updateData((data) => ({
      ...data,
      reviewSchedules: [...data.reviewSchedules, schedule],
    }));
    return ok ? schedule : null;
  }

  completeReview(input: {
    scheduleId: string;
    quality: number; // 0-5
    confidenceRating: number; // 1-5
    notes?: string;
  }): boolean {
    const schedule = this.schedules().find((s) => s.id === input.scheduleId);
    if (!schedule) return false;

    const flashcard =
      schedule.itemType === 'Flashcard'
        ? this.storage.data().flashcards.find((f) => f.id === schedule.itemId)
        : undefined;

    const calc = this.calculateNextInterval({
      repetitions: schedule.repetitions,
      previousIntervalDays: schedule.intervalDays,
      easeFactor: schedule.easeFactor,
      quality: input.quality,
      confidenceRating: input.confidenceRating,
      difficulty: flashcard?.difficulty,
      defaultIntervals: this.storage.settings().spacedRepetitionIntervals,
    });

    const today = todayLocalDate();
    const nextDate = addDaysLocal(today, calc.nextIntervalDays);
    const nowIso = new Date().toISOString();
    const wasCorrect = input.quality >= 3;

    const historyEntry: ReviewHistoryEntry = {
      id: generateId('rh'),
      scheduleId: schedule.id,
      itemType: schedule.itemType,
      itemId: schedule.itemId,
      goalId: schedule.goalId,
      topicId: schedule.topicId,
      reviewedAt: nowIso,
      reviewDate: today,
      quality: input.quality,
      wasCorrect,
      confidenceRating: input.confidenceRating,
      previousIntervalDays: schedule.intervalDays,
      newIntervalDays: calc.nextIntervalDays,
      notes: input.notes?.trim() ?? '',
    };

    return this.storage.updateData((data) => {
      const reviewSchedules = data.reviewSchedules.map((s) =>
        s.id === schedule.id
          ? {
              ...s,
              repetitions: calc.nextRepetitions,
              intervalDays: calc.nextIntervalDays,
              easeFactor: calc.nextEaseFactor,
              lastReviewedAt: today,
              nextReviewDate: nextDate,
              manualOverrideDate: undefined,
              updatedAt: nowIso,
            }
          : s
      );

      const flashcards =
        schedule.itemType === 'Flashcard'
          ? data.flashcards.map((f) =>
              f.id === schedule.itemId
                ? {
                    ...f,
                    correctCount: f.correctCount + (wasCorrect ? 1 : 0),
                    incorrectCount: f.incorrectCount + (wasCorrect ? 0 : 1),
                    lastConfidence: input.confidenceRating,
                    updatedAt: nowIso,
                  }
                : f
            )
          : data.flashcards;

      const topics =
        schedule.topicId
          ? data.topics.map((t) =>
              t.id === schedule.topicId
                ? { ...t, confidenceRating: input.confidenceRating, updatedAt: nowIso }
                : t
            )
          : data.topics;

      return {
        ...data,
        reviewSchedules,
        flashcards,
        topics,
        reviewHistory: [historyEntry, ...data.reviewHistory],
      };
    });
  }

  overrideScheduleDate(scheduleId: string, newDate: string): boolean {
    const nowIso = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      reviewSchedules: data.reviewSchedules.map((s) =>
        s.id === scheduleId
          ? { ...s, nextReviewDate: newDate, manualOverrideDate: newDate, updatedAt: nowIso }
          : s
      ),
    }));
  }

  deleteSchedule(scheduleId: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      reviewSchedules: data.reviewSchedules.filter((s) => s.id !== scheduleId),
    }));
  }
}
