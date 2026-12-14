export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subcategories (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  subcategory_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  target_type TEXT NOT NULL DEFAULT 'boolean',
  target_value REAL NOT NULL DEFAULT 1,
  target_unit TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  show_on_today INTEGER NOT NULL DEFAULT 1,
  reminder_time TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE,
  FOREIGN KEY (subcategory_id) REFERENCES subcategories (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS task_schedules (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  frequency_type TEXT NOT NULL DEFAULT 'daily',
  days_of_week TEXT NOT NULL, -- JSON array of integers, e.g. "[0,1,2,3,4,5,6]"
  time_of_day TEXT NOT NULL DEFAULT 'anytime',
  created_at TEXT NOT NULL,
  FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS task_completions (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  date TEXT NOT NULL, -- YYYY-MM-DD
  completed_at TEXT NOT NULL,
  value REAL NOT NULL DEFAULT 1,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  UNIQUE(task_id, date),
  FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS daily_metrics (
  id TEXT PRIMARY KEY,
  date TEXT UNIQUE NOT NULL, -- YYYY-MM-DD
  mood INTEGER, -- 1-5
  energy INTEGER, -- 1-5
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS body_weight_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL, -- YYYY-MM-DD
  weight REAL NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg',
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  target_muscle TEXT,
  default_rest_seconds INTEGER NOT NULL DEFAULT 90,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workout_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  day_of_week INTEGER NOT NULL DEFAULT 1, -- 0=Sun, 1=Mon, ..., 6=Sat
  description TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS template_exercises (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  planned_sets INTEGER NOT NULL DEFAULT 3,
  planned_reps INTEGER NOT NULL DEFAULT 10,
  planned_weight REAL NOT NULL DEFAULT 0,
  rest_seconds INTEGER NOT NULL DEFAULT 90,
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (template_id) REFERENCES workout_templates (id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS workout_logs (
  id TEXT PRIMARY KEY,
  template_id TEXT,
  template_name TEXT,
  date TEXT NOT NULL, -- YYYY-MM-DD
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS exercise_logs (
  id TEXT PRIMARY KEY,
  workout_log_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  exercise_name TEXT NOT NULL,
  sets_json TEXT NOT NULL, -- JSON array of SetPerformance
  notes TEXT,
  FOREIGN KEY (workout_log_id) REFERENCES workout_logs (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY,
  subcategory_id TEXT,
  category_type TEXT NOT NULL, -- 'leetcode', 'cp', 'project', 'general'
  date TEXT NOT NULL, -- YYYY-MM-DD
  topic TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 0,
  problems_solved INTEGER NOT NULL DEFAULT 0,
  difficulty TEXT,
  link TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  due_date TEXT NOT NULL, -- YYYY-MM-DD
  priority TEXT NOT NULL DEFAULT 'medium',
  is_completed INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS internship_applications (
  id TEXT PRIMARY KEY,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  applied_date TEXT NOT NULL, -- YYYY-MM-DD
  status TEXT NOT NULL DEFAULT 'applied',
  follow_up_date TEXT,
  link TEXT,
  notes TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_category ON tasks(category_id);
CREATE INDEX IF NOT EXISTS idx_completions_date ON task_completions(date);
CREATE INDEX IF NOT EXISTS idx_workout_logs_date ON workout_logs(date);
CREATE INDEX IF NOT EXISTS idx_body_weight_date ON body_weight_logs(date);
CREATE INDEX IF NOT EXISTS idx_study_sessions_date ON study_sessions(date);
CREATE INDEX IF NOT EXISTS idx_assignments_due ON assignments(due_date);
`;
