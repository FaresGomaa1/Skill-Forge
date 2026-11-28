import { DifficultyLevel } from './common.model';

export interface Flashcard {
  id: string;
  goalId: string;
  skillId?: string;
  topicId?: string;
  question: string;
  answer: string;
  explanation: string;
  difficulty: DifficultyLevel;
  correctCount: number;
  incorrectCount: number;
  lastConfidence: number; // 1 - 5
  createdAt: string;
  updatedAt: string;
}

export interface QuizQuestion {
  id: string;
  type: 'MultipleChoice' | 'OpenEnded';
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topicId?: string;
}

export interface CustomQuiz {
  id: string;
  goalId: string;
  topicId?: string;
  title: string;
  description: string;
  questions: QuizQuestion[];
  lastScorePercentage?: number;
  attemptsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewSchedule {
  id: string;
  itemType: 'Flashcard' | 'Topic';
  itemId: string; // Flashcard ID or Topic ID
  goalId: string;
  topicId?: string;
  title: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number; // SM-2 default 2.5
  lastReviewedAt?: string; // ISO-8601
  nextReviewDate: string; // YYYY-MM-DD local date
  manualOverrideDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewHistoryEntry {
  id: string;
  scheduleId: string;
  itemType: 'Flashcard' | 'Topic';
  itemId: string;
  goalId: string;
  topicId?: string;
  reviewedAt: string; // ISO-8601
  reviewDate: string; // YYYY-MM-DD
  quality: number; // 0 - 5 SM-2 quality score
  wasCorrect: boolean;
  confidenceRating: number; // 1 - 5
  previousIntervalDays: number;
  newIntervalDays: number;
  notes: string;
}
