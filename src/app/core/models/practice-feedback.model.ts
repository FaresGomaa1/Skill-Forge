import { PriorityLevel } from './common.model';

export interface PracticeTask {
  id: string;
  goalId: string;
  topicId?: string;
  title: string;
  description: string;
  weaknessReason: string;
  priority: PriorityLevel;
  targetReps: number;
  completedReps: number;
  status: 'Open' | 'In Progress' | 'Completed';
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export type WeaknessCategory =
  | 'IncorrectFlashcard'
  | 'LowConfidenceTopic'
  | 'PoorAssessment'
  | 'OverdueTask'
  | 'InsufficientPractice';

export interface WeaknessRecommendation {
  id: string;
  category: WeaknessCategory;
  severity: 'High' | 'Medium' | 'Low';
  goalId: string;
  goalTitle: string;
  topicId?: string;
  topicTitle?: string;
  title: string;
  evidence: string;
  recommendedAction: string;
}

export interface FeedbackEntry {
  id: string;
  goalId: string;
  sessionId?: string;
  taskId?: string;
  assessmentAttemptId?: string;
  entryDate: string; // YYYY-MM-DD
  wentWell: string;
  wasDifficult: string;
  mistakesMade: string;
  toImprove: string;
  confidenceRating: number; // 1 - 5
  nextStep: string;
  createdAt: string;
}
