import { computed, inject, Injectable } from '@angular/core';
import { KnowledgeLevel, LearningSession } from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { addDaysLocal, daysBetweenLocal, todayLocalDate } from '../utils/date.utils';

export interface ReportFilter {
  goalId?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface GoalDetailedReport {
  goalId: string;
  title: string;
  category: string;
  status: string;
  initialLevel: KnowledgeLevel;
  currentLevel: KnowledgeLevel;
  progressPercentage: number;
  totalHours: number;
  estimatedHours: number;
  completedSkills: number;
  totalSkills: number;
  completedTopics: number;
  totalTopics: number;
  completedTasks: number;
  remainingTasks: number;
  assessmentScores: { date: string; score: number }[];
  weakTopics: string[];
  practicalProjectsCompleted: number;
  practicalProjectsTotal: number;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly storage = inject(LocalStorageService);

  readonly dashboardMetrics = computed(() => {
    const data = this.storage.data();
    const today = todayLocalDate();
    const weekStart = addDaysLocal(today, -6);

    const goals = data.learningGoals.filter((g) => g.status !== 'Archived');
    const totalGoals = goals.length;
    const activeGoals = goals.filter(
      (g) => g.status === 'In Progress' || g.status === 'Planning'
    ).length;
    const completedGoals = goals.filter((g) => g.status === 'Completed').length;

    const totalMinutes = data.learningSessions.reduce((s, r) => s + r.durationMinutes, 0);
    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;

    const weekMinutes = data.learningSessions
      .filter((s) => s.sessionDate >= weekStart && s.sessionDate <= today)
      .reduce((s, r) => s + r.durationMinutes, 0);
    const hoursThisWeek = Math.round((weekMinutes / 60) * 10) / 10;

    const overallProgress =
      totalGoals > 0
        ? Math.round(goals.reduce((s, g) => s + g.progressPercentage, 0) / totalGoals)
        : 0;

    const streaks = this.computeStreaks(data.learningSessions);

    const dueTodayReviews = data.reviewSchedules.filter(
      (r) => r.nextReviewDate === today
    ).length;
    const overdueReviews = data.reviewSchedules.filter(
      (r) => r.nextReviewDate < today
    ).length;
    const upcomingReviews = data.reviewSchedules.filter(
      (r) => r.nextReviewDate > today
    ).length;

    const upcomingTasks = data.learningTasks
      .filter((t) => t.status !== 'Completed')
      .sort((a, b) => (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31'))
      .slice(0, 6);

    const recentSessions = [...data.learningSessions]
      .sort((a, b) => b.startTime.localeCompare(a.startTime))
      .slice(0, 6);

    return {
      totalGoals,
      activeGoals,
      completedGoals,
      goalCompletionRate: totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0,
      totalHours,
      hoursThisWeek,
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
      overallProgress,
      dueTodayReviews,
      overdueReviews,
      upcomingReviews,
      upcomingTasks,
      recentSessions,
    };
  });

  computeStreaks(sessions: LearningSession[]): { current: number; longest: number } {
    if (sessions.length === 0) return { current: 0, longest: 0 };
    const activeDates = Array.from(new Set(sessions.map((s) => s.sessionDate))).sort();
    if (activeDates.length === 0) return { current: 0, longest: 0 };

    let longest = 1;
    let run = 1;
    for (let i = 1; i < activeDates.length; i++) {
      const diff = daysBetweenLocal(activeDates[i - 1], activeDates[i]);
      if (diff === 1) {
        run += 1;
        if (run > longest) longest = run;
      } else if (diff > 1) {
        run = 1;
      }
    }

    const today = todayLocalDate();
    const yesterday = addDaysLocal(today, -1);
    const activeSet = new Set(activeDates);
    let current = 0;
    let cursor = activeSet.has(today) ? today : activeSet.has(yesterday) ? yesterday : '';
    while (cursor && activeSet.has(cursor)) {
      current += 1;
      cursor = addDaysLocal(cursor, -1);
    }

    return { current, longest };
  }

  getFilteredReportData(filter: ReportFilter) {
    const data = this.storage.data();
    const matchingGoalIds = new Set(
      data.learningGoals
        .filter((g) => {
          if (filter.goalId && g.id !== filter.goalId) return false;
          if (filter.category && g.category !== filter.category) return false;
          return true;
        })
        .map((g) => g.id)
    );

    const sessions = data.learningSessions.filter((s) => {
      if (!matchingGoalIds.has(s.goalId)) return false;
      if (filter.dateFrom && s.sessionDate < filter.dateFrom) return false;
      if (filter.dateTo && s.sessionDate > filter.dateTo) return false;
      return true;
    });

    const goals = data.learningGoals.filter((g) => matchingGoalIds.has(g.id));
    const topics = data.topics.filter((t) => matchingGoalIds.has(t.goalId));
    const flashcards = data.flashcards.filter((f) => matchingGoalIds.has(f.goalId));
    const attempts = data.assessmentAttempts.filter((a) => {
      if (!matchingGoalIds.has(a.goalId)) return false;
      if (filter.dateFrom && a.completedAt < filter.dateFrom) return false;
      if (filter.dateTo && a.completedAt > filter.dateTo) return false;
      return true;
    });
    const reviewSchedules = data.reviewSchedules.filter((r) =>
      matchingGoalIds.has(r.goalId)
    );
    const reviewHistory = data.reviewHistory.filter((h) => {
      if (!matchingGoalIds.has(h.goalId)) return false;
      if (filter.dateFrom && h.reviewDate < filter.dateFrom) return false;
      if (filter.dateTo && h.reviewDate > filter.dateTo) return false;
      return true;
    });
    const feedback = data.feedbackEntries.filter((f) => {
      if (!matchingGoalIds.has(f.goalId)) return false;
      if (filter.dateFrom && f.entryDate < filter.dateFrom) return false;
      if (filter.dateTo && f.entryDate > filter.dateTo) return false;
      return true;
    });

    const totalMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalHours = Math.round((totalMinutes / 60) * 100) / 100;
    const activeDayCount = new Set(sessions.map((s) => s.sessionDate)).size;
    const spanDays =
      filter.dateFrom && filter.dateTo
        ? Math.max(1, daysBetweenLocal(filter.dateFrom, filter.dateTo) + 1)
        : Math.max(7, activeDayCount || 7);

    const avgDailyHours = Math.round((totalHours / spanDays) * 100) / 100;
    const avgWeeklyHours = Math.round(avgDailyHours * 7 * 10) / 10;

    // Daily hours last 14 days
    const today = filter.dateTo || todayLocalDate();
    const dailySeries: { label: string; date: string; hours: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDaysLocal(today, -i);
      const mins = sessions
        .filter((s) => s.sessionDate === d)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      dailySeries.push({
        label: d.slice(5),
        date: d,
        hours: Math.round((mins / 60) * 100) / 100,
      });
    }

    // Weekly hours last 8 weeks
    const weeklySeries: { label: string; hours: number }[] = [];
    for (let w = 7; w >= 0; w--) {
      const end = addDaysLocal(today, -w * 7);
      const start = addDaysLocal(end, -6);
      const mins = sessions
        .filter((s) => s.sessionDate >= start && s.sessionDate <= end)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      weeklySeries.push({
        label: start.slice(5),
        hours: Math.round((mins / 60) * 100) / 100,
      });
    }

    // Monthly hours last 6 months
    const monthlyMap = new Map<string, number>();
    for (const s of sessions) {
      const ym = s.sessionDate.slice(0, 7);
      monthlyMap.set(ym, (monthlyMap.get(ym) ?? 0) + s.durationMinutes);
    }
    const monthlySeries = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, mins]) => ({ month, hours: Math.round((mins / 60) * 100) / 100 }));

    // Hours per goal
    const hoursByGoal = goals.map((g) => {
      const mins = sessions
        .filter((s) => s.goalId === g.id)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        goalId: g.id,
        title: g.title,
        hours: Math.round((mins / 60) * 100) / 100,
        progress: g.progressPercentage,
      };
    });

    // Hours per category
    const categoryMinutes = new Map<string, number>();
    for (const s of sessions) {
      const goal = goals.find((g) => g.id === s.goalId);
      const cat = goal?.category ?? 'Uncategorized';
      categoryMinutes.set(cat, (categoryMinutes.get(cat) ?? 0) + s.durationMinutes);
    }
    const hoursByCategory = Array.from(categoryMinutes.entries()).map(([category, mins]) => ({
      category,
      hours: Math.round((mins / 60) * 100) / 100,
    }));

    // Flashcard accuracy
    const fcCorrect = flashcards.reduce((s, f) => s + f.correctCount, 0);
    const fcIncorrect = flashcards.reduce((s, f) => s + f.incorrectCount, 0);
    const flashcardAccuracy =
      fcCorrect + fcIncorrect > 0
        ? Math.round((fcCorrect / (fcCorrect + fcIncorrect)) * 100)
        : 0;

    // Topic mastery distribution
    const levels: KnowledgeLevel[] = [
      'Unknown',
      'Beginner',
      'Intermediate',
      'Advanced',
      'Mastered',
    ];
    const masteryDistribution = levels.map((lvl) => ({
      level: lvl,
      count: topics.filter((t) => t.knowledgeLevel === lvl).length,
    }));

    // Strongest & weakest topics
    const levelScore: Record<KnowledgeLevel, number> = {
      Unknown: 0,
      Beginner: 1,
      Intermediate: 2,
      Advanced: 3,
      Mastered: 4,
    };
    const sortedTopics = [...topics].sort(
      (a, b) =>
        levelScore[b.knowledgeLevel] * 10 +
        b.confidenceRating -
        (levelScore[a.knowledgeLevel] * 10 + a.confidenceRating)
    );
    const strongestTopics = sortedTopics.slice(0, 5);
    const weakestTopics = [...sortedTopics].reverse().slice(0, 5);

    // Consistency 84-day heatmap
    const heatmap: { date: string; minutes: number; intensity: 0 | 1 | 2 | 3 | 4 }[] = [];
    const currentToday = todayLocalDate();
    for (let i = 83; i >= 0; i--) {
      const date = addDaysLocal(currentToday, -i);
      const minutes = sessions
        .filter((s) => s.sessionDate === date)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const intensity: 0 | 1 | 2 | 3 | 4 =
        minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 60 ? 2 : minutes < 120 ? 3 : 4;
      heatmap.push({ date, minutes, intensity });
    }

    const overdueReviews = reviewSchedules.filter(
      (r) => r.nextReviewDate < currentToday
    ).length;
    const reviewCompletionRate =
      reviewHistory.length + overdueReviews > 0
        ? Math.round((reviewHistory.length / (reviewHistory.length + overdueReviews)) * 100)
        : 100;

    const streaks = this.computeStreaks(sessions);
    const completedTopicsCount = topics.filter((t) => t.status === 'Completed').length;
    const completedGoalsCount = goals.filter((g) => g.status === 'Completed').length;

    return {
      overview: {
        totalHours,
        totalSessions: sessions.length,
        totalGoals: goals.length,
        completedGoalsCount,
        goalCompletionRate:
          goals.length > 0 ? Math.round((completedGoalsCount / goals.length) * 100) : 0,
        avgDailyHours,
        avgWeeklyHours,
        completedTopicsCount,
        currentStreak: streaks.current,
        longestStreak: streaks.longest,
        flashcardAccuracy,
        activeDayCount,
        missedDaysLast30:
          30 -
          heatmap
            .slice(-30)
            .filter((d) => d.minutes > 0).length,
        reviewCompletionRate,
        overdueReviews,
      },
      dailySeries,
      weeklySeries,
      monthlySeries,
      hoursByGoal,
      hoursByCategory,
      assessmentTrend: [...attempts]
        .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
        .map((a) => ({ date: a.completedAt, score: a.scorePercentage })),
      confidenceTrend: [...feedback]
        .sort((a, b) => a.entryDate.localeCompare(b.entryDate))
        .map((f) => ({ date: f.entryDate, confidence: f.confidenceRating })),
      masteryDistribution,
      strongestTopics,
      weakestTopics,
      heatmap,
    };
  }

  getGoalDetailedReport(goalId: string): GoalDetailedReport | null {
    const data = this.storage.data();
    const goal = data.learningGoals.find((g) => g.id === goalId);
    if (!goal) return null;

    const skills = data.skills.filter((s) => s.goalId === goalId);
    const topics = data.topics.filter((t) => t.goalId === goalId);
    const tasks = data.learningTasks.filter((t) => t.goalId === goalId);
    const attempts = data.assessmentAttempts
      .filter((a) => a.goalId === goalId)
      .sort((a, b) => a.completedAt.localeCompare(b.completedAt));
    const projects = data.practicalProjects.filter((p) => p.goalId === goalId);

    const weakTopicTitles = topics
      .filter((t) => t.confidenceRating <= 2 || t.knowledgeLevel === 'Unknown')
      .map((t) => t.title);

    return {
      goalId: goal.id,
      title: goal.title,
      category: goal.category,
      status: goal.status,
      initialLevel: goal.initialKnowledgeLevel,
      currentLevel: goal.currentKnowledgeLevel,
      progressPercentage: goal.progressPercentage,
      totalHours: goal.actualHours,
      estimatedHours: goal.estimatedHours,
      completedSkills: skills.filter((s) => s.status === 'Completed').length,
      totalSkills: skills.length,
      completedTopics: topics.filter((t) => t.status === 'Completed').length,
      totalTopics: topics.length,
      completedTasks: tasks.filter((t) => t.status === 'Completed').length,
      remainingTasks: tasks.filter((t) => t.status !== 'Completed').length,
      assessmentScores: attempts.map((a) => ({
        date: a.completedAt,
        score: a.scorePercentage,
      })),
      weakTopics: weakTopicTitles,
      practicalProjectsCompleted: projects.filter(
        (p) => p.status === 'Completed' || p.status === 'Evaluated'
      ).length,
      practicalProjectsTotal: projects.length,
    };
  }
}
