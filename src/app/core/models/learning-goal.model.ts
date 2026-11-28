import { DifficultyLevel, GoalStatus, KnowledgeLevel, PriorityLevel } from './common.model';

export interface SuccessCriterion {
  id: string;
  description: string;
  achieved: boolean;
}

export interface LearningCategory {
  id: string;
  name: string;
  color: string;
}

export interface LearningGoal {
  id: string;
  title: string;
  description: string;
  category: string;
  motivation: string;
  expectedOutcome: string;
  startDate: string; // YYYY-MM-DD
  targetCompletionDate: string; // YYYY-MM-DD
  priority: PriorityLevel;
  difficulty: DifficultyLevel;
  status: GoalStatus;
  initialKnowledgeLevel: KnowledgeLevel;
  currentKnowledgeLevel: KnowledgeLevel;
  estimatedHours: number;
  actualHours: number;
  progressPercentage: number;
  successCriteria: SuccessCriterion[];
  notes: string;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
  completedAt?: string;
}
