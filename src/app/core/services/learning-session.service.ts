import { computed, inject, Injectable, OnDestroy, signal } from '@angular/core';
import {
  ActiveSessionState,
  LearningActivityType,
  LearningSession,
  SessionOutcome,
} from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';
import { LearningGoalService } from './learning-goal.service';

@Injectable({ providedIn: 'root' })
export class LearningSessionService implements OnDestroy {
  private readonly storage = inject(LocalStorageService);
  private readonly goalService = inject(LearningGoalService);

  private readonly _nowTickMs = signal<number>(Date.now());
  private intervalId: ReturnType<typeof setInterval> | null = null;

  readonly sessions = computed(() =>
    [...this.storage.data().learningSessions].sort((a, b) =>
      b.startTime.localeCompare(a.startTime)
    )
  );
  readonly activeSession = computed(() => this.storage.data().activeSession);

  /**
   * Computes exact elapsed milliseconds using wall-clock timestamps rather than interval ticks
   * so inactive browser tabs or page refreshes never drift.
   */
  readonly activeElapsedSeconds = computed(() => {
    const active = this.activeSession();
    const now = this._nowTickMs();
    if (!active) return 0;
    const runningDelta =
      active.isRunning && active.phaseStartedAtMs !== null
        ? Math.max(0, now - active.phaseStartedAtMs)
        : 0;
    return Math.floor((active.accumulatedElapsedMs + runningDelta) / 1000);
  });

  readonly activePhaseElapsedSeconds = computed(() => {
    const active = this.activeSession();
    const now = this._nowTickMs();
    if (!active) return 0;
    const runningDelta =
      active.isRunning && active.phaseStartedAtMs !== null
        ? Math.max(0, now - active.phaseStartedAtMs)
        : 0;
    return Math.floor((active.phaseAccumulatedMs + runningDelta) / 1000);
  });

  readonly pomodoroRemainingSeconds = computed(() => {
    const active = this.activeSession();
    if (!active || !active.pomodoroMode) return 0;
    const targetMinutes =
      active.pomodoroPhase === 'focus'
        ? active.pomodoroFocusMinutes
        : active.pomodoroBreakMinutes;
    return Math.max(0, targetMinutes * 60 - this.activePhaseElapsedSeconds());
  });

  constructor() {
    this.startUiTicker();
  }

  ngOnDestroy(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private startUiTicker(): void {
    if (typeof window === 'undefined') return;
    if (this.intervalId !== null) clearInterval(this.intervalId);
    this.intervalId = setInterval(() => {
      this._nowTickMs.set(Date.now());
    }, 500);
  }

  startLiveSession(input: {
    goalId: string;
    skillId?: string;
    topicId?: string;
    taskId?: string;
    activityType: LearningActivityType;
    pomodoroMode: boolean;
  }): boolean {
    const settings = this.storage.settings();
    const nowMs = Date.now();
    const state: ActiveSessionState = {
      id: generateId('live'),
      goalId: input.goalId,
      skillId: input.skillId || undefined,
      topicId: input.topicId || undefined,
      taskId: input.taskId || undefined,
      activityType: input.activityType,
      isRunning: true,
      pomodoroMode: input.pomodoroMode,
      pomodoroPhase: 'focus',
      pomodoroFocusMinutes: settings.defaultPomodoroFocusMinutes,
      pomodoroBreakMinutes: settings.defaultPomodoroBreakMinutes,
      pomodoroCyclesCompleted: 0,
      phaseStartedAtMs: nowMs,
      accumulatedElapsedMs: 0,
      phaseAccumulatedMs: 0,
      sessionStartedAtIso: new Date(nowMs).toISOString(),
      draftNotes: '',
      draftWhatILearned: '',
      draftChallenges: '',
    };
    this._nowTickMs.set(nowMs);
    return this.storage.updateData((data) => ({ ...data, activeSession: state }));
  }

  pauseLiveSession(): boolean {
    const active = this.activeSession();
    if (!active || !active.isRunning) return false;
    const nowMs = Date.now();
    const delta =
      active.phaseStartedAtMs !== null ? Math.max(0, nowMs - active.phaseStartedAtMs) : 0;

    return this.storage.updateData((data) => ({
      ...data,
      activeSession: data.activeSession
        ? {
            ...data.activeSession,
            isRunning: false,
            phaseStartedAtMs: null,
            accumulatedElapsedMs: data.activeSession.accumulatedElapsedMs + delta,
            phaseAccumulatedMs: data.activeSession.phaseAccumulatedMs + delta,
          }
        : null,
    }));
  }

  resumeLiveSession(): boolean {
    const active = this.activeSession();
    if (!active || active.isRunning) return false;
    const nowMs = Date.now();
    this._nowTickMs.set(nowMs);
    return this.storage.updateData((data) => ({
      ...data,
      activeSession: data.activeSession
        ? {
            ...data.activeSession,
            isRunning: true,
            phaseStartedAtMs: nowMs,
          }
        : null,
    }));
  }

  switchPomodoroPhase(nextPhase: 'focus' | 'break', incrementCycle = false): boolean {
    const active = this.activeSession();
    if (!active) return false;
    const nowMs = Date.now();
    const delta =
      active.isRunning && active.phaseStartedAtMs !== null
        ? Math.max(0, nowMs - active.phaseStartedAtMs)
        : 0;
    return this.storage.updateData((data) => ({
      ...data,
      activeSession: data.activeSession
        ? {
            ...data.activeSession,
            pomodoroPhase: nextPhase,
            pomodoroCyclesCompleted:
              data.activeSession.pomodoroCyclesCompleted + (incrementCycle ? 1 : 0),
            phaseAccumulatedMs: 0,
            accumulatedElapsedMs: data.activeSession.accumulatedElapsedMs + delta,
            phaseStartedAtMs: data.activeSession.isRunning ? nowMs : null,
          }
        : null,
    }));
  }

  updateActiveDraft(patch: {
    draftWhatILearned?: string;
    draftChallenges?: string;
    draftNotes?: string;
  }): void {
    if (!this.activeSession()) return;
    this.storage.updateData((data) => ({
      ...data,
      activeSession: data.activeSession ? { ...data.activeSession, ...patch } : null,
    }));
  }

  discardActiveSession(): boolean {
    return this.storage.updateData((data) => ({ ...data, activeSession: null }));
  }

  completeLiveSession(completion: {
    whatILearned: string;
    challengesEncountered: string;
    notes: string;
    focusLevel: number;
    outcome: SessionOutcome;
  }): LearningSession | null {
    const active = this.activeSession();
    if (!active) return null;

    const nowMs = Date.now();
    const delta =
      active.isRunning && active.phaseStartedAtMs !== null
        ? Math.max(0, nowMs - active.phaseStartedAtMs)
        : 0;
    const totalMs = active.accumulatedElapsedMs + delta;
    const durationMinutes = Math.max(1, Math.round(totalMs / 60000));

    const record: LearningSession = {
      id: generateId('sess'),
      goalId: active.goalId,
      skillId: active.skillId,
      topicId: active.topicId,
      taskId: active.taskId,
      sessionDate: todayLocalDate(),
      startTime: active.sessionStartedAtIso,
      endTime: new Date(nowMs).toISOString(),
      durationMinutes,
      activityType: active.activityType,
      whatILearned: completion.whatILearned.trim(),
      challengesEncountered: completion.challengesEncountered.trim(),
      notes: completion.notes.trim(),
      focusLevel: completion.focusLevel,
      outcome: completion.outcome,
      pomodoroMode: active.pomodoroMode,
      pomodoroCyclesCompleted: active.pomodoroCyclesCompleted,
      createdAt: new Date(nowMs).toISOString(),
    };

    const ok = this.storage.updateData((data) => {
      const next = this.applySessionDurationToRoadmap(
        {
          ...data,
          activeSession: null,
          learningSessions: [record, ...data.learningSessions],
        },
        record,
        1
      );
      return this.goalService.recalculateGoalMetrics(next, record.goalId);
    });

    return ok ? record : null;
  }

  logManualSession(input: {
    goalId: string;
    skillId?: string;
    topicId?: string;
    sessionDate: string;
    startTimeClock: string; // HH:mm
    durationMinutes: number;
    activityType: LearningActivityType;
    whatILearned: string;
    challengesEncountered: string;
    notes: string;
    focusLevel: number;
    outcome: SessionOutcome;
  }): LearningSession | null {
    const startIso = `${input.sessionDate}T${input.startTimeClock || '09:00'}:00`;
    const startMs = Date.parse(startIso);
    const durationMinutes = Math.max(1, Math.round(input.durationMinutes));
    const endIso = Number.isNaN(startMs)
      ? new Date().toISOString()
      : new Date(startMs + durationMinutes * 60000).toISOString();

    const record: LearningSession = {
      id: generateId('sess'),
      goalId: input.goalId,
      skillId: input.skillId || undefined,
      topicId: input.topicId || undefined,
      sessionDate: input.sessionDate,
      startTime: Number.isNaN(startMs) ? new Date().toISOString() : startIso,
      endTime: endIso,
      durationMinutes,
      activityType: input.activityType,
      whatILearned: input.whatILearned.trim(),
      challengesEncountered: input.challengesEncountered.trim(),
      notes: input.notes.trim(),
      focusLevel: input.focusLevel,
      outcome: input.outcome,
      pomodoroMode: false,
      pomodoroCyclesCompleted: 0,
      createdAt: new Date().toISOString(),
    };

    const ok = this.storage.updateData((data) => {
      const next = this.applySessionDurationToRoadmap(
        {
          ...data,
          learningSessions: [record, ...data.learningSessions],
        },
        record,
        1
      );
      return this.goalService.recalculateGoalMetrics(next, record.goalId);
    });

    return ok ? record : null;
  }

  deleteSession(sessionId: string): boolean {
    const target = this.sessions().find((s) => s.id === sessionId);
    if (!target) return false;
    return this.storage.updateData((data) => {
      const next = this.applySessionDurationToRoadmap(
        {
          ...data,
          learningSessions: data.learningSessions.filter((s) => s.id !== sessionId),
        },
        target,
        -1
      );
      return this.goalService.recalculateGoalMetrics(next, target.goalId);
    });
  }

  private applySessionDurationToRoadmap(
    data: ReturnType<LocalStorageService['data']>,
    session: LearningSession,
    sign: 1 | -1
  ) {
    const delta = session.durationMinutes * sign;
    const skills = session.skillId
      ? data.skills.map((s) =>
          s.id === session.skillId
            ? { ...s, actualMinutes: Math.max(0, s.actualMinutes + delta) }
            : s
        )
      : data.skills;
    const topics = session.topicId
      ? data.topics.map((t) =>
          t.id === session.topicId
            ? { ...t, actualMinutes: Math.max(0, t.actualMinutes + delta) }
            : t
        )
      : data.topics;
    return { ...data, skills, topics };
  }
}
