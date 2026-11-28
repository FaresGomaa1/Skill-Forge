import {
  BackupValidationResult,
  SkillForgeData,
  SkillForgeStorageEnvelope,
} from '../models';
import {
  createDefaultSettings,
  createEmptyData,
  CURRENT_SCHEMA_VERSION,
  DEFAULT_CATEGORIES,
} from './default-workspace';

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function asArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : [];
}

/**
 * Migrates older schema envelopes to CURRENT_SCHEMA_VERSION without discarding user records.
 */
export function migrateEnvelope(raw: unknown): SkillForgeStorageEnvelope {
  const empty = createEmptyData();
  if (!isObject(raw)) {
    throw new Error('Workspace payload is not a JSON object.');
  }

  // Handle legacy unwrapped data or v0 schema
  const rawVersion = typeof raw['schemaVersion'] === 'number' ? raw['schemaVersion'] : 0;
  const rawData = isObject(raw['data']) ? raw['data'] : raw;

  const settingsRaw = isObject(rawData['settings']) ? rawData['settings'] : {};
  const defaultSettings = createDefaultSettings();

  const mergedData: SkillForgeData = {
    learningGoals: asArray(rawData['learningGoals']),
    learningCategories:
      asArray(rawData['learningCategories']).length > 0
        ? asArray(rawData['learningCategories'])
        : [...DEFAULT_CATEGORIES],
    skills: asArray(rawData['skills']),
    topics: asArray(rawData['topics']),
    learningTasks: asArray(rawData['learningTasks']),
    placementAssessments: asArray(rawData['placementAssessments']),
    assessmentQuestions: asArray(rawData['assessmentQuestions']),
    assessmentAttempts: asArray(rawData['assessmentAttempts']),
    learningSessions: asArray(rawData['learningSessions']),
    activeSession: isObject(rawData['activeSession'])
      ? (rawData['activeSession'] as unknown as SkillForgeData['activeSession'])
      : null,
    flashcards: asArray(rawData['flashcards']),
    quizzes: asArray(rawData['quizzes']),
    reviewSchedules: asArray(rawData['reviewSchedules']),
    reviewHistory: asArray(rawData['reviewHistory']),
    practiceTasks: asArray(rawData['practiceTasks']),
    feedbackEntries: asArray(rawData['feedbackEntries']),
    practicalProjects: asArray(rawData['practicalProjects']),
    projectDeliverables: asArray(rawData['projectDeliverables']),
    learningResources: asArray(rawData['learningResources']),
    settings: {
      ...defaultSettings,
      theme: settingsRaw['theme'] === 'dark' ? 'dark' : 'light',
      learnerName:
        typeof settingsRaw['learnerName'] === 'string' && settingsRaw['learnerName'].trim()
          ? settingsRaw['learnerName'].trim()
          : defaultSettings.learnerName,
      weeklyTargetHours:
        typeof settingsRaw['weeklyTargetHours'] === 'number' &&
        settingsRaw['weeklyTargetHours'] > 0
          ? settingsRaw['weeklyTargetHours']
          : defaultSettings.weeklyTargetHours,
      defaultPomodoroFocusMinutes:
        typeof settingsRaw['defaultPomodoroFocusMinutes'] === 'number' &&
        settingsRaw['defaultPomodoroFocusMinutes'] >= 5
          ? settingsRaw['defaultPomodoroFocusMinutes']
          : defaultSettings.defaultPomodoroFocusMinutes,
      defaultPomodoroBreakMinutes:
        typeof settingsRaw['defaultPomodoroBreakMinutes'] === 'number' &&
        settingsRaw['defaultPomodoroBreakMinutes'] >= 1
          ? settingsRaw['defaultPomodoroBreakMinutes']
          : defaultSettings.defaultPomodoroBreakMinutes,
      spacedRepetitionIntervals:
        Array.isArray(settingsRaw['spacedRepetitionIntervals']) &&
        settingsRaw['spacedRepetitionIntervals'].length >= 3
          ? (settingsRaw['spacedRepetitionIntervals'] as number[]).filter(
              (n) => typeof n === 'number' && n >= 1
            )
          : defaultSettings.spacedRepetitionIntervals,
      sidebarCollapsed: Boolean(settingsRaw['sidebarCollapsed']),
    },
  };

  const sanitizedData = enforceReferentialIntegrity({ ...empty, ...mergedData });

  return {
    appName: 'SkillForge',
    schemaVersion: Math.max(rawVersion, CURRENT_SCHEMA_VERSION),
    lastUpdatedAt:
      typeof raw['lastUpdatedAt'] === 'string'
        ? raw['lastUpdatedAt']
        : new Date().toISOString(),
    data: sanitizedData,
  };
}

/**
 * Ensures parent-child references remain consistent across Goals -> Skills -> Topics -> Tasks
 * and cleans up orphaned deliverables/questions/schedules whose parents no longer exist.
 */
export function enforceReferentialIntegrity(data: SkillForgeData): SkillForgeData {
  const goalIds = new Set(data.learningGoals.map((g) => g.id));

  const skills = data.skills.filter((s) => goalIds.has(s.goalId));
  const skillIds = new Set(skills.map((s) => s.id));

  const topics = data.topics.filter((t) => goalIds.has(t.goalId) && skillIds.has(t.skillId));
  const topicIds = new Set(topics.map((t) => t.id));

  const learningTasks = data.learningTasks.filter(
    (task) =>
      goalIds.has(task.goalId) && skillIds.has(task.skillId) && topicIds.has(task.topicId)
  );

  const placementAssessments = data.placementAssessments.filter((a) => goalIds.has(a.goalId));
  const assessmentIds = new Set(placementAssessments.map((a) => a.id));
  const assessmentQuestions = data.assessmentQuestions.filter((q) =>
    assessmentIds.has(q.assessmentId)
  );
  const assessmentAttempts = data.assessmentAttempts.filter(
    (att) => goalIds.has(att.goalId) && assessmentIds.has(att.assessmentId)
  );

  const learningSessions = data.learningSessions.filter((s) => goalIds.has(s.goalId));
  const activeSession =
    data.activeSession && goalIds.has(data.activeSession.goalId) ? data.activeSession : null;

  const flashcards = data.flashcards.filter((f) => goalIds.has(f.goalId));
  const flashcardIds = new Set(flashcards.map((f) => f.id));

  const quizzes = data.quizzes.filter((q) => goalIds.has(q.goalId));

  const reviewSchedules = data.reviewSchedules.filter((r) => {
    if (!goalIds.has(r.goalId)) return false;
    if (r.itemType === 'Flashcard') return flashcardIds.has(r.itemId);
    if (r.itemType === 'Topic') return topicIds.has(r.itemId);
    return false;
  });
  const scheduleIds = new Set(reviewSchedules.map((r) => r.id));

  const reviewHistory = data.reviewHistory.filter((h) => goalIds.has(h.goalId));
  // Note: reviewHistory keeps historical audit entries even if a schedule was reset, as long as the goal exists.
  void scheduleIds;

  const practiceTasks = data.practiceTasks.filter((p) => goalIds.has(p.goalId));
  const feedbackEntries = data.feedbackEntries.filter((f) => goalIds.has(f.goalId));

  const practicalProjects = data.practicalProjects.filter((p) => goalIds.has(p.goalId));
  const projectIds = new Set(practicalProjects.map((p) => p.id));
  const projectDeliverables = data.projectDeliverables.filter((d) =>
    projectIds.has(d.projectId)
  );

  const learningResources = data.learningResources.map((r) => ({
    ...r,
    goalId: r.goalId && goalIds.has(r.goalId) ? r.goalId : undefined,
    skillId: r.skillId && skillIds.has(r.skillId) ? r.skillId : undefined,
    topicId: r.topicId && topicIds.has(r.topicId) ? r.topicId : undefined,
  }));

  return {
    ...data,
    skills,
    topics,
    learningTasks,
    placementAssessments,
    assessmentQuestions,
    assessmentAttempts,
    learningSessions,
    activeSession,
    flashcards,
    quizzes,
    reviewSchedules,
    reviewHistory,
    practiceTasks,
    feedbackEntries,
    practicalProjects,
    projectDeliverables,
    learningResources,
  };
}

export function validateBackupJson(jsonText: string): BackupValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!jsonText || !jsonText.trim()) {
    return { valid: false, errors: ['Backup file is empty.'], warnings };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      valid: false,
      errors: ['File does not contain valid JSON syntax.'],
      warnings,
    };
  }

  if (!isObject(parsed)) {
    return {
      valid: false,
      errors: ['Backup root must be a JSON object.'],
      warnings,
    };
  }

  if (parsed['appName'] && parsed['appName'] !== 'SkillForge') {
    errors.push(`Unrecognized appName "${String(parsed['appName'])}". Expected "SkillForge".`);
  }

  const schemaVersion = typeof parsed['schemaVersion'] === 'number' ? parsed['schemaVersion'] : 0;
  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    errors.push(
      `Backup schema version (${schemaVersion}) is newer than supported version (${CURRENT_SCHEMA_VERSION}).`
    );
  } else if (schemaVersion === 0) {
    warnings.push('Backup is missing schemaVersion; migration defaults will be applied.');
  }

  if (!isObject(parsed['data'])) {
    errors.push('Backup is missing required "data" payload object.');
  }

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  try {
    const migrated = migrateEnvelope(parsed);
    const d = migrated.data;
    return {
      valid: true,
      errors: [],
      warnings,
      schemaVersion: migrated.schemaVersion,
      lastUpdatedAt: migrated.lastUpdatedAt,
      summary: {
        goals: d.learningGoals.length,
        skills: d.skills.length,
        topics: d.topics.length,
        tasks: d.learningTasks.length,
        sessions: d.learningSessions.length,
        flashcards: d.flashcards.length,
        projects: d.practicalProjects.length,
        resources: d.learningResources.length,
      },
      parsedEnvelope: migrated,
    };
  } catch (err) {
    return {
      valid: false,
      errors: [err instanceof Error ? err.message : 'Failed to validate backup structure.'],
      warnings,
    };
  }
}
