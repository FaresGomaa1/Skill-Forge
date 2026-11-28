import { ThemeMode } from './common.model';
import { LearningCategory, LearningGoal } from './learning-goal.model';
import { LearningTask, Skill, Topic } from './roadmap.model';
import {
  AssessmentAttempt,
  AssessmentQuestion,
  PlacementAssessment,
} from './assessment.model';
import { ActiveSessionState, LearningSession } from './session.model';
import {
  CustomQuiz,
  Flashcard,
  ReviewHistoryEntry,
  ReviewSchedule,
} from './recall-review.model';
import { FeedbackEntry, PracticeTask } from './practice-feedback.model';
import {
  LearningResource,
  PracticalProject,
  ProjectDeliverable,
} from './project-resource.model';

export interface UserSettings {
  theme: ThemeMode;
  learnerName: string;
  weeklyTargetHours: number;
  defaultPomodoroFocusMinutes: number;
  defaultPomodoroBreakMinutes: number;
  spacedRepetitionIntervals: number[]; // e.g. [1, 3, 7, 14, 30]
  sidebarCollapsed: boolean;
}

export interface SkillForgeData {
  learningGoals: LearningGoal[];
  learningCategories: LearningCategory[];
  skills: Skill[];
  topics: Topic[];
  learningTasks: LearningTask[];
  placementAssessments: PlacementAssessment[];
  assessmentQuestions: AssessmentQuestion[];
  assessmentAttempts: AssessmentAttempt[];
  learningSessions: LearningSession[];
  activeSession: ActiveSessionState | null;
  flashcards: Flashcard[];
  quizzes: CustomQuiz[];
  reviewSchedules: ReviewSchedule[];
  reviewHistory: ReviewHistoryEntry[];
  practiceTasks: PracticeTask[];
  feedbackEntries: FeedbackEntry[];
  practicalProjects: PracticalProject[];
  projectDeliverables: ProjectDeliverable[];
  learningResources: LearningResource[];
  settings: UserSettings;
}

export interface SkillForgeStorageEnvelope {
  appName: 'SkillForge';
  schemaVersion: number;
  lastUpdatedAt: string;
  data: SkillForgeData;
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  schemaVersion?: number;
  lastUpdatedAt?: string;
  summary?: {
    goals: number;
    skills: number;
    topics: number;
    tasks: number;
    sessions: number;
    flashcards: number;
    projects: number;
    resources: number;
  };
  parsedEnvelope?: SkillForgeStorageEnvelope;
}

export interface StorageUsageStats {
  bytesUsed: number;
  kbUsed: number;
  estimatedQuotaBytes: number;
  usagePercentage: number;
  lastUpdatedAt: string;
  schemaVersion: number;
}
