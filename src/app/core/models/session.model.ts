import { LearningActivityType, SessionOutcome } from './common.model';

export interface LearningSession {
  id: string;
  goalId: string;
  skillId?: string;
  topicId?: string;
  taskId?: string;
  sessionDate: string; // YYYY-MM-DD local date
  startTime: string; // ISO-8601
  endTime: string; // ISO-8601
  durationMinutes: number;
  activityType: LearningActivityType;
  whatILearned: string;
  challengesEncountered: string;
  notes: string;
  focusLevel: number; // 1 - 5
  outcome: SessionOutcome;
  pomodoroMode: boolean;
  pomodoroCyclesCompleted: number;
  createdAt: string;
}

export interface ActiveSessionState {
  id: string;
  goalId: string;
  skillId?: string;
  topicId?: string;
  taskId?: string;
  activityType: LearningActivityType;
  isRunning: boolean;
  pomodoroMode: boolean;
  pomodoroPhase: 'focus' | 'break';
  pomodoroFocusMinutes: number;
  pomodoroBreakMinutes: number;
  pomodoroCyclesCompleted: number;
  phaseStartedAtMs: number | null;
  accumulatedElapsedMs: number;
  phaseAccumulatedMs: number;
  sessionStartedAtIso: string;
  draftNotes: string;
  draftWhatILearned: string;
  draftChallenges: string;
}
