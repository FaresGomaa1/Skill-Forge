import { KnowledgeLevel, PriorityLevel, RoadmapItemStatus } from './common.model';

export interface Skill {
  id: string;
  goalId: string;
  title: string;
  description: string;
  status: RoadmapItemStatus;
  priority: PriorityLevel;
  order: number;
  estimatedMinutes: number;
  actualMinutes: number;
  dueDate?: string;
  completedAt?: string;
  notes: string;
  resourceIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Topic {
  id: string;
  goalId: string;
  skillId: string;
  title: string;
  description: string;
  status: RoadmapItemStatus;
  priority: PriorityLevel;
  knowledgeLevel: KnowledgeLevel;
  confidenceRating: number; // 1 - 5
  order: number;
  estimatedMinutes: number;
  actualMinutes: number;
  dueDate?: string;
  completedAt?: string;
  notes: string;
  resourceIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningTask {
  id: string;
  goalId: string;
  skillId: string;
  topicId: string;
  title: string;
  description: string;
  status: RoadmapItemStatus;
  priority: PriorityLevel;
  order: number;
  estimatedMinutes: number;
  actualMinutes: number;
  dueDate?: string;
  completedAt?: string;
  notes: string;
  resourceIds: string[];
  createdAt: string;
  updatedAt: string;
}
