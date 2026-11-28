import { KnowledgeLevel } from './common.model';

export type AssessmentQuestionType =
  | 'MultipleChoice'
  | 'TrueFalse'
  | 'OpenEnded'
  | 'SelfAssessment';

export interface AssessmentQuestion {
  id: string;
  assessmentId: string;
  topicId?: string;
  type: AssessmentQuestionType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  points: number;
}

export interface PlacementAssessment {
  id: string;
  goalId: string;
  skillId?: string;
  title: string;
  description: string;
  assessmentKind: 'Placement' | 'ProgressCheck';
  createdAt: string;
  updatedAt: string;
}

export interface QuestionAnswerRecord {
  questionId: string;
  topicId?: string;
  userAnswer: string;
  isCorrect: boolean;
  confidenceRating: number; // 1 - 5
  selfRating: number; // 1 - 5
}

export interface AssessmentAttempt {
  id: string;
  assessmentId: string;
  goalId: string;
  scorePercentage: number;
  totalPoints: number;
  earnedPoints: number;
  averageConfidence: number; // 1 - 5
  recommendedLevel: KnowledgeLevel;
  weakTopicIds: string[];
  answers: QuestionAnswerRecord[];
  notes: string;
  completedAt: string; // ISO-8601
}
