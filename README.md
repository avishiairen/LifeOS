# Life OS

An offline-first, customizable personal lifestyle and productivity operating system for Android, built with **Expo (React Native)**, **TypeScript**, and **SQLite**, with an optional **FastAPI** sync & insights backend.

---

## Key Features

- **Data-Driven Architecture:** Categories, subcategories, tasks, and recurring schedules are stored in SQLite (`expo-sqlite`) rather than hardcoded in the UI.
- **Today Screen (`TodayScreen`):**
  - Daily completion percentage ring and date overview.
  - Scheduled tasks grouped by category with one-tap complete and undo (completed items remain visible and dimmed rather than deleted).
  - Quick logging for daily body weight, mood (1–5), energy (1–5), and daily notes.
- **Custom Categories & Subcategories (`CategoryManagerScreen`):**
  - Pre-seeded with **Self Care / Appearance**, **Workout**, **Studies**, **Assignments**, and **Internship / Career**.
  - Create, edit, reorder, and organize custom categories, icons, colors, subcategories, tasks, and day-of-week schedules.
- **Workout System (`WorkoutScreen`):**
  - Day-of-week workout templates paired with an exercise library.
  - Planned vs. actual set, rep, and weight logging stored historically without overwriting past records.
  - Daily body-weight log history with optional notes.
- **Studies Tracker (`StudiesScreen`):**
  - Track sessions across **Project**, **LeetCode**, **Competitive Programming**, and general study topics.
  - Log duration, problems solved, difficulty, links, and notes.
- **Assignments & Career (`AssignmentsScreen`, `CareerScreen`):**
  - Manage assignments by subject, due date, priority, and completion status.
  - Track internship/job applications with company, role, status, application date, follow-up date, and notes.
- **Analytics & Weekly Review (`ProgressScreen`, `WeeklyReviewScreen`):**
  - Deterministic progress calculations backed directly by SQLite records: daily/weekly/monthly consistency, streaks, category breakdowns, calendar heatmap (`HeatmapGrid`), workout trends, and week-over-week comparisons.
- **Adaptive Theme (`ThemeContext`):** Supports both Dark Mode and Light Mode.

---

## Tech Stack

### Mobile App
- **Framework:** Expo (`~57.0.24`), React Native (`0.86.3`), React (`19.2.3`)
- **Language:** TypeScript (`~6.0.3`)
- **Navigation:** `@react-navigation/native`, `@react-navigation/bottom-tabs`
- **Local Persistence:** `expo-sqlite` (`~57.0.3`), `@react-native-async-storage/async-storage`
- **UI & Charts:** `@expo/vector-icons`, `react-native-svg`, `react-native-safe-area-context`
- **Build & Distribution:** EAS Build (`eas.json` configured for installable Android `.apk` builds)

### Optional Backend (`backend/`)
- **API Framework:** FastAPI (`>=0.115.0`), Uvicorn (`>=0.30.0`)
- **ORM / Database:** SQLAlchemy 2.0 (`async`), `aiosqlite` by default (supports PostgreSQL via `DATABASE_URL`)
- **Validation & Testing:** Pydantic (`>=2.8.0`), `pytest`, `httpx`

---

## Project Structure

```text
life-os/
├── App.tsx                       # App entry point, DB init, and theme wrapper
├── app.json                      # Expo configuration (Android package: com.lifeos.app)
├── eas.json                      # EAS build configuration (APK production profile)
├── package.json                  # Frontend dependencies and scripts
├── src/
│   ├── components/               # Reusable UI components (TaskItem, CompletionRing, HeatmapGrid, modals)
│   ├── db/                       # SQLite schema, database wrapper, and initial seed data
│   ├── navigation/               # Bottom tab navigator (Today, Progress, Workout, Studies, More)
│   ├── screens/                  # App screens (Today, Progress, Workout, Studies, More, WeeklyReview, etc.)
│   ├── services/                 # Domain services (analytics, tasks, workouts, studies, assignments, career, metrics)
│   ├── theme/                    # ThemeContext and light/dark color palettes
│   ├── types/                    # TypeScript interfaces and domain models
│   └── utils/                    # ID and date helpers
├── tests/
│   └── analytics.test.ts         # Analytics unit tests
└── backend/
    ├── main.py                   # FastAPI endpoints (/health, /api/v1/sync/push, /api/v1/sync/pull, /api/v1/ai/insights)
    ├── database.py               # Async SQLAlchemy engine setup (SQLite / PostgreSQL via DATABASE_URL)
    ├── models.py                 # SQLAlchemy ORM models
    ├── requirements.txt          # Python dependencies
    ├── test_backend.py           # Backend unit tests
    └── test_server.py            # API integration tests
```

---

## Getting Started

### Prerequisites
- **Node.js** (LTS) and **npm**
- **Android Studio / Emulator** or **Expo Go** on an Android device (or EAS CLI for cloud APK builds)
- **Python 3.11+** *(only required if running the optional FastAPI backend)*

### 1. Run the Mobile App

```bash
# Install dependencies
npm install

# Start the Expo development server
npm start

# Launch directly on Android
npm run android
```

Run analytics tests:
```bash
npm test
```

### 2. Build an Installable Android APK (EAS)

`eas.json` is configured with `buildType: "apk"` under the `production` profile:

```bash
npx eas-cli build -p android --profile production
```

### 3. Run the Optional Sync Backend

```bash
cd backend
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

By default, the backend uses a local SQLite database (`sqlite+aiosqlite:///./life_os_server.db`). To use PostgreSQL, set the `DATABASE_URL` environment variable before starting `uvicorn`.

Available endpoints:
- `GET /health` — Service health check
- `POST /api/v1/sync/push` — Upsert local offline records to the backend
- `GET /api/v1/sync/pull` — Pull stored records for backup/restore
- `POST /api/v1/ai/insights` — Query grounded summaries from stored telemetry

Run backend tests:
```bash
cd backend
pytest
```

---

## License

Licensed under the [MIT License](LICENSE).
