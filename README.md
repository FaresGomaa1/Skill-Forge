# SkillForge – Personal Learning Management System

SkillForge is a 100% frontend **Angular 22** personal learning management application built around evidence-based learning principles. It enables learners to plan goals, structure skill roadmaps, assess prior knowledge, track timed study sessions, practice active recall, schedule adaptive spaced repetition reviews, analyze weaknesses, apply knowledge in practical projects, and export progress reports—all stored locally in the browser with no backend required.

---

## Core Learning Principles

SkillForge implements functional workflows for seven foundational learning principles:

1. **Goal-Directed Learning** – Define learning goals with motivation, expected outcomes, timelines, priorities, difficulty levels, and measurable success criteria.
2. **Prior Knowledge** – Evaluate baseline mastery with placement and progress assessments (multiple-choice, true/false, open-ended, self-assessment) and track topic knowledge levels (`Unknown` → `Mastered`).
3. **Retrieval Practice** – Build flashcard decks and custom self-quizzes requiring recall attempts before revealing answers and explanations.
4. **Spaced Practice** – Schedule adaptive SM-2 spaced repetition reviews (`1, 3, 7, 14, 30` day defaults, configurable in Settings) with overdue queues, a 14-day review calendar, manual date overrides, and immutable review history.
5. **Deliberate Practice** – Surface weak areas using transparent, deterministic rules (low-accuracy flashcards, low-confidence topics, sub-70% assessments, overdue tasks, under-practiced topics) and turn them into rep-tracked practice drills.
6. **Feedback & Reflection** – Record structured post-session and post-assessment reflections with confidence ratings across dates.
7. **Transfer of Learning** – Apply theoretical knowledge to practical projects, challenges, case studies, and portfolio deliverables with evaluation criteria.

---

## Tech Stack

- **Framework**: Angular 22 (`@angular/core`, `@angular/router`, `@angular/forms`, `@angular/service-worker`) with Standalone Components & Signals
- **Language**: TypeScript (strict mode)
- **UI & Styling**: Bootstrap 5, modular CSS variable design system (`src/assets/styles/`), Light & Dark themes
- **Icons**: Font Awesome (`@fortawesome/angular-fontawesome`, `@fortawesome/free-solid-svg-icons`)
- **Charts**: Chart.js + `ng2-charts`
- **Dates & Dialogs**: `date-fns`, `sweetalert2`
- **Client-Side Exports**: `jspdf`, `jspdf-autotable` (PDF), `xlsx` (Excel), `file-saver` (CSV & JSON backups)
- **Testing**: Vitest (`vitest`)

---

## Project Structure

```text
src/
├── app/
│   ├── core/
│   │   ├── configuration/        # Font Awesome icon registry
│   │   ├── models/               # Strict TypeScript domain & storage interfaces
│   │   ├── services/             # Goal, Roadmap, Session, Flashcard, Review, Assessment,
│   │   │                         # Practice, Project, Resource, Analytics, Export, Backup,
│   │   │                         # Notification, Theme, SEO, and PWA services
│   │   ├── storage/              # LocalStorageService, schema migration, integrity checks,
│   │   │                         # default & opt-in sample workspace factories
│   │   ├── utils/                # Local-timezone date helpers, clock formatters, ID generator
│   │   └── __tests__/            # Vitest unit tests
│   ├── features/                 # Lazy-loaded feature modules (Dashboard, Goals, Roadmap,
│   │                             # Assessments, Sessions, Active Recall, Review Center,
│   │                             # Practice, Projects, Resources, Reports, Settings, Landing, 404)
│   ├── layouts/main-layout/      # Collapsible sidebar, topbar, active timer link, toast container
│   ├── shared/components/        # PageHeader, EmptyState, StatusLabel, ToastContainer, PwaInstallButton
│   ├── app.component.ts
│   ├── app.config.ts
│   └── app.routes.ts
├── assets/styles/                # _variables.css, _themes.css, _typography.css, _layout.css, _components.css, _utilities.css
├── index.html
├── main.ts
└── styles.css
public/
├── icon.svg
├── manifest.webmanifest
├── pwa-192x192.png
├── pwa-512x512.png
├── pwa-maskable-512x512.png
├── apple-touch-icon.png
├── robots.txt
└── sitemap.xml
```

---

## Getting Started

### Prerequisites

- **Node.js** v20+ (tested on Node v22)
- **npm** v10+

### Installation

```bash
npm install
```

### Development Server

Starts the Angular dev server on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

Compiles the production bundle with Angular Service Worker caching (`ngsw-config.json`) into `dist/`:

```bash
npm run build
```

### Type Checking & Unit Tests

```bash
# Strict TypeScript check
npm run lint

# Run Vitest unit tests
npm test
```

---

## Local Storage & Backup Architecture

All workspace data is persisted in `window.localStorage` under the `skillforge_workspace_v1` key via `LocalStorageService`:

- **Schema Versioning & Migrations**: Every persisted envelope includes `schemaVersion` and `lastUpdatedAt`. Legacy or older payloads are migrated automatically on load via `migrateEnvelope()`.
- **Referential Integrity**: `enforceReferentialIntegrity()` ensures orphaned skills, topics, tasks, sessions, flashcards, and deliverables are cleaned up when parent records are deleted.
- **Corrupt Data Protection**: If `localStorage` contains unparseable JSON, the raw payload is preserved under `skillforge_corrupt_backup` and a recovery notice is shown rather than silently discarding data.
- **JSON Backup & Restore**: Users can export full workspace backups and validate/preview imported JSON files in **Settings** before confirming a restore.

---

## Frontend-Only Limitations

- **No Cloud Sync**: Data resides solely in your browser's `localStorage` for the current origin and does not sync across devices or browsers. Clearing browser site data deletes stored records—export regular JSON backups from **Settings**.
- **Storage Quota**: Browser `localStorage` typically allows ~5 MB per origin. Avoid storing large payloads; local PDF previews selected in the Resources Library use temporary session URLs (`URL.createObjectURL`) and do not persist across browser restarts.
- **Offline Support**: When built for production (`npm run build`), the Angular Service Worker caches static app shell assets for offline loading, separate from `localStorage` data persistence.
- **SEO Scope**: Public overview content (`/welcome`) is indexable (`index, follow`) with Open Graph tags, `robots.txt`, `sitemap.xml`, and `WebApplication` JSON-LD, while private user-data routes are marked `noindex, nofollow`.
