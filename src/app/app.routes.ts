import { Routes } from '@angular/router';
import { RouteSeoMetadata } from './core/services/seo.service';
import { MainLayoutComponent } from './layouts/main-layout/main-layout.component';

const seo = (title: string, description: string, indexable = false): RouteSeoMetadata => ({
  title: `${title} | SkillForge`,
  description,
  indexable,
});

export const APP_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: 'welcome',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
    data: {
      seo: seo(
        'SkillForge – Personal Learning Management System',
        'Master any subject using goal-directed roadmaps, active recall, spaced repetition, deliberate practice, and local analytics.',
        true
      ),
    },
  },
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          ),
        data: {
          seo: seo('Dashboard', 'Overview of active learning goals, study hours, streaks, and upcoming reviews.'),
        },
      },
      {
        path: 'goals',
        loadComponent: () =>
          import('./features/learning-goals/goals-list.component').then(
            (m) => m.GoalsListComponent
          ),
        data: {
          seo: seo('My Goals', 'Manage your learning goals, criteria, timelines, and progress.'),
        },
      },
      {
        path: 'goals/new',
        loadComponent: () =>
          import('./features/learning-goals/goal-form.component').then(
            (m) => m.GoalFormComponent
          ),
        data: {
          seo: seo('Create Learning Goal', 'Create a structured learning goal with measurable criteria.'),
        },
      },
      {
        path: 'goals/:id/edit',
        loadComponent: () =>
          import('./features/learning-goals/goal-form.component').then(
            (m) => m.GoalFormComponent
          ),
        data: {
          seo: seo('Edit Learning Goal', 'Update goal motivation, timeline, and success criteria.'),
        },
      },
      {
        path: 'goals/:id',
        loadComponent: () =>
          import('./features/learning-goals/goal-detail.component').then(
            (m) => m.GoalDetailComponent
          ),
        data: {
          seo: seo('Goal Details', 'Inspect curriculum progress, criteria, and sessions for this goal.'),
        },
      },
      {
        path: 'roadmap',
        loadComponent: () =>
          import('./features/roadmap/roadmap.component').then((m) => m.RoadmapComponent),
        data: {
          seo: seo('Learning Roadmap', 'Organize goals into skills, topics, and learning tasks.'),
        },
      },
      {
        path: 'assessments',
        loadComponent: () =>
          import('./features/assessments/assessments.component').then(
            (m) => m.AssessmentsComponent
          ),
        data: {
          seo: seo('Prior Knowledge & Assessments', 'Evaluate prior knowledge and detect topic gaps.'),
        },
      },
      {
        path: 'sessions',
        loadComponent: () =>
          import('./features/learning-sessions/sessions.component').then(
            (m) => m.SessionsComponent
          ),
        data: {
          seo: seo('Learning Sessions', 'Track focused study sessions with live timers and Pomodoro intervals.'),
        },
      },
      {
        path: 'active-recall',
        loadComponent: () =>
          import('./features/active-recall/active-recall.component').then(
            (m) => m.ActiveRecallComponent
          ),
        data: {
          seo: seo('Active Recall', 'Practice retrieval with flashcards and custom self-quizzes.'),
        },
      },
      {
        path: 'review-center',
        loadComponent: () =>
          import('./features/review-center/review-center.component').then(
            (m) => m.ReviewCenterComponent
          ),
        data: {
          seo: seo('Review Center', 'Adaptive SM-2 spaced repetition review queue and calendar.'),
        },
      },
      {
        path: 'practice',
        loadComponent: () =>
          import('./features/practice/practice.component').then(
            (m) => m.PracticeComponent
          ),
        data: {
          seo: seo('Practice & Weaknesses', 'Analyze learning weaknesses and log structured feedback.'),
        },
      },
      {
        path: 'projects',
        loadComponent: () =>
          import('./features/projects/projects.component').then(
            (m) => m.ProjectsComponent
          ),
        data: {
          seo: seo('Practical Projects', 'Apply skills in real-world projects and deliverables.'),
        },
      },
      {
        path: 'resources',
        loadComponent: () =>
          import('./features/resources/resources.component').then(
            (m) => m.ResourcesComponent
          ),
        data: {
          seo: seo('Resources Library', 'Organize books, courses, websites, and study references.'),
        },
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/reports/reports.component').then((m) => m.ReportsComponent),
        data: {
          seo: seo('Reports & Analytics', 'Time analysis, performance trends, consistency heatmaps, and exports.'),
        },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings.component').then(
            (m) => m.SettingsComponent
          ),
        data: {
          seo: seo('Settings & Backups', 'Theme settings, spaced repetition defaults, and JSON backups.'),
        },
      },
      {
        path: '**',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then(
            (m) => m.NotFoundComponent
          ),
        data: {
          seo: seo('Page Not Found', 'The requested page could not be found.'),
        },
      },
    ],
  },
];
