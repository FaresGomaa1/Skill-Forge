export type ProjectKind =
  | 'Project'
  | 'Practical Challenge'
  | 'Real-World Exercise'
  | 'Case Study'
  | 'Portfolio Activity';

export type ProjectStatus = 'Planned' | 'In Progress' | 'Completed' | 'Evaluated';

export interface ProjectDeliverable {
  id: string;
  projectId: string;
  title: string;
  completed: boolean;
  completedAt?: string;
}

export interface PracticalProject {
  id: string;
  goalId: string;
  skillIds: string[];
  kind: ProjectKind;
  title: string;
  description: string;
  startDate: string;
  dueDate?: string;
  status: ProjectStatus;
  evaluationCriteria: string[];
  transferEffectivenessRating: number; // 1 - 5
  finalResult: string;
  lessonsLearned: string;
  createdAt: string;
  updatedAt: string;
}

export type ResourceType =
  | 'Website'
  | 'Book'
  | 'Video'
  | 'Course'
  | 'PDF'
  | 'Documentation'
  | 'Personal Note';

export type ResourceCompletionStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface LearningResource {
  id: string;
  title: string;
  description: string;
  url: string;
  localFileName?: string;
  resourceType: ResourceType;
  goalId?: string;
  skillId?: string;
  topicId?: string;
  rating: number; // 0 - 5
  completionStatus: ResourceCompletionStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
