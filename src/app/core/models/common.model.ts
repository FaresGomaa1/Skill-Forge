export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';

export type KnowledgeLevel = 'Unknown' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Mastered';

export type GoalStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'On Hold'
  | 'Completed'
  | 'Archived';

export type RoadmapItemStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Blocked';

export type LearningActivityType =
  | 'Study'
  | 'Practice'
  | 'Reading'
  | 'Video / Lecture'
  | 'Project Work'
  | 'Active Recall'
  | 'Spaced Review'
  | 'Assessment';

export type SessionOutcome = 'Breakthrough' | 'Solid Progress' | 'Partial Progress' | 'Struggled';

export type ThemeMode = 'light' | 'dark';

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  createdAt: number;
}
