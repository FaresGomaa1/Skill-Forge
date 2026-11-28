import { computed, inject, Injectable } from '@angular/core';
import {
  AssessmentAttempt,
  AssessmentQuestion,
  KnowledgeLevel,
  PlacementAssessment,
  QuestionAnswerRecord,
} from '../models';
import { LocalStorageService } from '../storage/local-storage.service';
import { generateId, todayLocalDate } from '../utils/date.utils';

@Injectable({ providedIn: 'root' })
export class AssessmentService {
  private readonly storage = inject(LocalStorageService);

  readonly assessments = computed(() => this.storage.data().placementAssessments);
  readonly questions = computed(() => this.storage.data().assessmentQuestions);
  readonly attempts = computed(() =>
    [...this.storage.data().assessmentAttempts].sort((a, b) =>
      b.completedAt.localeCompare(a.completedAt)
    )
  );

  getQuestionsForAssessment(assessmentId: string): AssessmentQuestion[] {
    return this.questions().filter((q) => q.assessmentId === assessmentId);
  }

  getAttemptsForAssessment(assessmentId: string): AssessmentAttempt[] {
    return this.attempts().filter((a) => a.assessmentId === assessmentId);
  }

  createAssessment(input: {
    goalId: string;
    skillId?: string;
    title: string;
    description: string;
    assessmentKind: PlacementAssessment['assessmentKind'];
  }): PlacementAssessment | null {
    const now = new Date().toISOString();
    const assessment: PlacementAssessment = {
      id: generateId('assm'),
      goalId: input.goalId,
      skillId: input.skillId || undefined,
      title: input.title.trim(),
      description: input.description.trim(),
      assessmentKind: input.assessmentKind,
      createdAt: now,
      updatedAt: now,
    };
    const ok = this.storage.updateData((data) => ({
      ...data,
      placementAssessments: [assessment, ...data.placementAssessments],
    }));
    return ok ? assessment : null;
  }

  deleteAssessment(id: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      placementAssessments: data.placementAssessments.filter((a) => a.id !== id),
    }));
  }

  addQuestion(input: Omit<AssessmentQuestion, 'id'>): AssessmentQuestion | null {
    const question: AssessmentQuestion = {
      ...input,
      id: generateId('aq'),
      prompt: input.prompt.trim(),
      correctAnswer: input.correctAnswer.trim(),
      explanation: input.explanation.trim(),
    };
    const ok = this.storage.updateData((data) => ({
      ...data,
      assessmentQuestions: [...data.assessmentQuestions, question],
    }));
    return ok ? question : null;
  }

  deleteQuestion(questionId: string): boolean {
    return this.storage.updateData((data) => ({
      ...data,
      assessmentQuestions: data.assessmentQuestions.filter((q) => q.id !== questionId),
    }));
  }

  submitAttempt(input: {
    assessmentId: string;
    answers: QuestionAnswerRecord[];
    notes: string;
    applyTopicLevels: boolean;
  }): AssessmentAttempt | null {
    const assessment = this.assessments().find((a) => a.id === input.assessmentId);
    if (!assessment) return null;

    const questions = this.getQuestionsForAssessment(input.assessmentId);
    let totalPoints = 0;
    let earnedPoints = 0;
    const weakTopicSet = new Set<string>();

    const evaluatedAnswers: QuestionAnswerRecord[] = input.answers.map((ans) => {
      const q = questions.find((item) => item.id === ans.questionId);
      const points = q?.points ?? 10;
      totalPoints += points;

      let isCorrect = ans.isCorrect;
      if (q && (q.type === 'MultipleChoice' || q.type === 'TrueFalse')) {
        isCorrect =
          ans.userAnswer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
      } else if (q && q.type === 'SelfAssessment') {
        isCorrect = ans.selfRating >= 3;
      }

      if (isCorrect) {
        earnedPoints += points;
      } else if (ans.topicId || q?.topicId) {
        weakTopicSet.add((ans.topicId || q?.topicId)!);
      }
      if (ans.confidenceRating <= 2 && (ans.topicId || q?.topicId)) {
        weakTopicSet.add((ans.topicId || q?.topicId)!);
      }

      return {
        ...ans,
        topicId: ans.topicId ?? q?.topicId,
        isCorrect,
      };
    });

    const scorePercentage =
      totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const avgConf =
      evaluatedAnswers.length > 0
        ? Math.round(
            (evaluatedAnswers.reduce((s, a) => s + a.confidenceRating, 0) /
              evaluatedAnswers.length) *
              10
          ) / 10
        : 3;

    const recommendedLevel = this.classifyKnowledgeLevel(scorePercentage, avgConf);
    const attempt: AssessmentAttempt = {
      id: generateId('att'),
      assessmentId: input.assessmentId,
      goalId: assessment.goalId,
      scorePercentage,
      totalPoints,
      earnedPoints,
      averageConfidence: avgConf,
      recommendedLevel,
      weakTopicIds: Array.from(weakTopicSet),
      answers: evaluatedAnswers,
      notes: input.notes.trim(),
      completedAt: todayLocalDate(),
    };

    const ok = this.storage.updateData((data) => {
      let topics = data.topics;
      if (input.applyTopicLevels) {
        topics = topics.map((topic) => {
          const topicAnswers = evaluatedAnswers.filter((a) => a.topicId === topic.id);
          if (topicAnswers.length === 0) return topic;
          const tCorrect = topicAnswers.filter((a) => a.isCorrect).length;
          const tPct = (tCorrect / topicAnswers.length) * 100;
          const tConf =
            topicAnswers.reduce((s, a) => s + a.confidenceRating, 0) / topicAnswers.length;
          return {
            ...topic,
            knowledgeLevel: this.classifyKnowledgeLevel(tPct, tConf),
            confidenceRating: Math.round(tConf),
            updatedAt: new Date().toISOString(),
          };
        });
      }

      const learningGoals = data.learningGoals.map((g) =>
        g.id === assessment.goalId
          ? {
              ...g,
              currentKnowledgeLevel: recommendedLevel,
              updatedAt: new Date().toISOString(),
            }
          : g
      );

      return {
        ...data,
        topics,
        learningGoals,
        assessmentAttempts: [attempt, ...data.assessmentAttempts],
      };
    });

    return ok ? attempt : null;
  }

  classifyKnowledgeLevel(scorePercentage: number, avgConfidence: number): KnowledgeLevel {
    if (scorePercentage >= 90 && avgConfidence >= 4.2) return 'Mastered';
    if (scorePercentage >= 75 && avgConfidence >= 3.5) return 'Advanced';
    if (scorePercentage >= 50) return 'Intermediate';
    if (scorePercentage >= 20) return 'Beginner';
    return 'Unknown';
  }
}
