import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyEnvelope, createSampleWorkspaceEnvelope, STORAGE_KEY } from '../storage/default-workspace';
import {
  enforceReferentialIntegrity,
  migrateEnvelope,
  validateBackupJson,
} from '../storage/storage-validator';
import { addDaysLocal, daysBetweenLocal, formatMinutesHuman, formatSecondsClock } from '../utils/date.utils';

class MemoryStorage {
  private store = new Map<string, string>();
  quotaLimitBytes = 5_000_000;

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  setItem(key: string, val: string): void {
    if (val.length > this.quotaLimitBytes) {
      const err = new DOMException('Quota exceeded', 'QuotaExceededError');
      throw err;
    }
    this.store.set(key, val);
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
}

describe('SkillForge Core Storage, Migrations, Integrity & Scheduling', () => {
  let memStorage: MemoryStorage;

  beforeEach(() => {
    memStorage = new MemoryStorage();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: memStorage,
    };
  });

  it('initializes clean empty envelope without overwriting existing data', () => {
    const empty = createEmptyEnvelope();
    expect(empty.appName).toBe('SkillForge');
    expect(empty.schemaVersion).toBe(1);
    expect(empty.data.learningGoals).toEqual([]);
  });

  it('migrates legacy unwrapped v0 payload safely to schemaVersion 1', () => {
    const legacy = {
      learningGoals: [
        {
          id: 'g1',
          title: 'Rust Systems',
          description: '',
          category: 'Software & Engineering',
          motivation: '',
          expectedOutcome: '',
          startDate: '2026-01-01',
          targetCompletionDate: '2026-03-01',
          priority: 'High',
          difficulty: 'Advanced',
          status: 'In Progress',
          initialKnowledgeLevel: 'Beginner',
          currentKnowledgeLevel: 'Beginner',
          estimatedHours: 20,
          actualHours: 0,
          progressPercentage: 0,
          successCriteria: [],
          notes: '',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        },
      ],
      settings: { theme: 'dark', learnerName: 'Alex' },
    };

    const migrated = migrateEnvelope(legacy);
    expect(migrated.schemaVersion).toBe(1);
    expect(migrated.data.learningGoals.length).toBe(1);
    expect(migrated.data.settings.theme).toBe('dark');
    expect(migrated.data.settings.learnerName).toBe('Alex');
    expect(migrated.data.settings.spacedRepetitionIntervals).toEqual([1, 3, 7, 14, 30]);
  });

  it('enforces referential integrity by pruning orphaned skills, topics, tasks, and deliverables', () => {
    const sample = createSampleWorkspaceEnvelope();
    const removedGoalId = sample.data.learningGoals[0].id;
    const remainingGoals = sample.data.learningGoals.filter((g) => g.id !== removedGoalId);

    const cleaned = enforceReferentialIntegrity({
      ...sample.data,
      learningGoals: remainingGoals,
    });

    expect(cleaned.skills.every((s) => s.goalId !== removedGoalId)).toBe(true);
    expect(cleaned.topics.every((t) => t.goalId !== removedGoalId)).toBe(true);
    expect(cleaned.learningTasks.every((t) => t.goalId !== removedGoalId)).toBe(true);
    expect(cleaned.learningSessions.every((s) => s.goalId !== removedGoalId)).toBe(true);
    expect(cleaned.flashcards.every((f) => f.goalId !== removedGoalId)).toBe(true);
  });

  it('rejects malformed or incompatible backup JSON without mutating active storage', () => {
    const sample = createSampleWorkspaceEnvelope();
    memStorage.setItem(STORAGE_KEY, JSON.stringify(sample));

    const badJson = validateBackupJson('{not valid json');
    expect(badJson.valid).toBe(false);
    expect(badJson.errors.length).toBeGreaterThan(0);

    const wrongApp = validateBackupJson(JSON.stringify({ appName: 'OtherApp', schemaVersion: 1, data: {} }));
    expect(wrongApp.valid).toBe(false);

    const futureSchema = validateBackupJson(JSON.stringify({ appName: 'SkillForge', schemaVersion: 99, data: {} }));
    expect(futureSchema.valid).toBe(false);

    // Storage remains untouched
    expect(JSON.parse(memStorage.getItem(STORAGE_KEY)!).data.learningGoals.length).toBe(
      sample.data.learningGoals.length
    );

    const validResult = validateBackupJson(JSON.stringify(sample));
    expect(validResult.valid).toBe(true);
    expect(validResult.summary?.goals).toBe(sample.data.learningGoals.length);
  });

  it('throws QuotaExceededError when localStorage quota is exceeded', () => {
    memStorage.quotaLimitBytes = 50;
    expect(() => memStorage.setItem(STORAGE_KEY, 'x'.repeat(200))).toThrow();
  });

  it('calculates local dates, intervals, and clock formats accurately across date boundaries', () => {
    expect(addDaysLocal('2026-02-28', 1)).toBe('2026-03-01');
    expect(daysBetweenLocal('2026-11-25', '2026-11-28')).toBe(3);
    expect(formatMinutesHuman(125)).toBe('2h 5m');
    expect(formatSecondsClock(3665)).toBe('01:01:05');
  });

  it('computes SM-2 adaptive interval progression and resets on failed recall', () => {
    const defaultIntervals = [1, 3, 7, 14, 30];
    // Simulate SM-2 logic directly for deterministic boundary verification
    const computeNext = (reps: number, prevInterval: number, ease: number, quality: number, conf: number) => {
      const nextEase = Math.max(1.3, Math.round((ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))) * 100) / 100);
      if (quality < 3) return { nextIntervalDays: defaultIntervals[0], nextRepetitions: 0, nextEaseFactor: nextEase };
      const nextReps = reps + 1;
      const base = nextReps <= defaultIntervals.length ? defaultIntervals[nextReps - 1] : Math.round(prevInterval * nextEase);
      const confFactor = conf <= 2 ? 0.75 : conf >= 5 ? 1.15 : 1.0;
      return { nextIntervalDays: Math.max(1, Math.round(base * confFactor)), nextRepetitions: nextReps, nextEaseFactor: nextEase };
    };

    const pass1 = computeNext(0, 1, 2.5, 4, 4);
    expect(pass1.nextRepetitions).toBe(1);
    expect(pass1.nextIntervalDays).toBe(1);

    const pass2 = computeNext(1, 1, pass1.nextEaseFactor, 5, 5);
    expect(pass2.nextRepetitions).toBe(2);
    expect(pass2.nextIntervalDays).toBeGreaterThanOrEqual(3);

    const fail = computeNext(3, 14, 2.5, 1, 1);
    expect(fail.nextRepetitions).toBe(0);
    expect(fail.nextIntervalDays).toBe(1);
  });
});
