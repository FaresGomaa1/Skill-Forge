import { computed, inject, Injectable } from '@angular/core';
import { CustomQuiz, DifficultyLevel, Flashcard, QuizQuestion } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class FlashcardService {
  private readonly storage = inject(LocalStorageService);

  readonly flashcards = computed(() => this.storage.data().flashcards);
  readonly quizzes = computed(() => this.storage.data().quizzes);

  createFlashcard(input: {
    goalId: string;
    skillId?: string;
    topicId?: string;
    question: string;
    answer: string;
    explanation: string;
    difficulty: DifficultyLevel;
    scheduleForSpacedRepetition?: boolean;
  }): Flashcard | null {
    const now = new Date().toISOString();
    const card: Flashcard = {
      id: generateId('fc'),
      goalId: input.goalId,
      skillId: input.skillId || undefined,
      topicId: input.topicId || undefined,
      question: input.question.trim(),
      answer: input.answer.trim(),
      explanation: input.explanation.trim(),
      difficulty: input.difficulty,
      correctCount: 0,
      incorrectCount: 0,
      lastConfidence: 3,
      createdAt: now,
      updatedAt: now,
    };

    const ok = this.storage.updateData((data) => {
      const schedules = input.scheduleForSpacedRepetition
        ? [
            ...data.reviewSchedules,
            {
              id: generateId('rev'),
              itemType: 'Flashcard' as const,
              itemId: card.id,
              goalId: card.goalId,
              topicId: card.topicId,
              title: card.question.slice(0, 90),
              repetitions: 0,
              intervalDays: 1,
              easeFactor: 2.5,
              nextReviewDate: todayLocalDate(),
              createdAt: now,
              updatedAt: now,
            },
          ]
        : data.reviewSchedules;

      return {
        ...data,
        flashcards: [card, ...data.flashcards],
        reviewSchedules: schedules,
      };
    });

    return ok ? card : null;
  }

  updateFlashcard(id: string, patch: Partial<Flashcard>): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      flashcards: data.flashcards.map((f) =>
        f.id === id ? { ...f, ...patch, updatedAt: now } : f
      ),
    }));
  }

  recordFlashcardAttempt(
    flashcardId: string,
    wasCorrect: boolean,
    confidenceRating: number
  ): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      flashcards: data.flashcards.map((f) => {
        if (f.id !== flashcardId) return f;
        return {
          ...f,
          correctCount: f.correctCount + (wasCorrect ? 1 : 0),
          incorrectCount: f.incorrectCount + (wasCorrect ? 0 : 1),
          lastConfidence: confidenceRating,
          updatedAt: now,
        };
      }),
    }));
  }

  deleteFlashcard(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      flashcards: data.flashcards.filter((f) => f.id !== id),
    }));
  }

  createQuiz(input: {
    goalId: string;
    topicId?: string;
    title: string;
    description: string;
    questions: Omit<QuizQuestion, 'id'>[];
  }): CustomQuiz | null {
    const now = new Date().toISOString();
    const quiz: CustomQuiz = {
      id: generateId('quiz'),
      goalId: input.goalId,
      topicId: input.topicId || undefined,
      title: input.title.trim(),
      description: input.description.trim(),
      questions: input.questions.map((q) => ({ ...q, id: generateId('qq') })),
      attemptsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    const ok = this.storage.updateData((data) => ({
      ...data,
      quizzes: [quiz, ...data.quizzes],
    }));
    return ok ? quiz : null;
  }

  recordQuizScore(quizId: string, scorePercentage: number): boolean {
    const now = new Date().toISOString();
    return this.storage.updateData((data) => ({
      ...data,
      quizzes: data.quizzes.map((q) =>
        q.id === quizId
          ? {
              ...q,
              lastScorePercentage: scorePercentage,
              attemptsCount: q.attemptsCount + 1,
              updatedAt: now,
            }
          : q
      ),
    }));
  }

  deleteQuiz(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      quizzes: data.quizzes.filter((q) => q.id !== id),
    }));
  }
}
