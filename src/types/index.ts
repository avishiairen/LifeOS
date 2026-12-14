export type FrequencyType = 'daily' | 'weekdays' | 'specific_days' | 'custom';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'anytime';
export type TargetType = 'boolean' | 'count' | 'duration';
export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';
export type ApplicationStatus = 'applied' | 'screening' | 'technical' | 'interview' | 'offer' | 'rejected';
export type StudyType = 'leetcode' | 'cp' | 'project' | 'general';
export type LeetCodeDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface TaskSchedule {
  id: string;
  task_id: string;
  frequency_type: FrequencyType;
  days_of_week: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  time_of_day: TimeOfDay;
  created_at: string;
}

export interface Task {
  id: string;
  category_id: string;
  subcategory_id: string | null;
  title: string;
  description: string | null;
  target_type: TargetType;
  target_value: number;
  target_unit: string | null;
  sort_order: number;
  show_on_today: boolean;
  reminder_time: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  schedule?: TaskSchedule;
}

export interface TaskCompletion {
  id: string;
  task_id: string;
  date: string; // YYYY-MM-DD
  completed_at: string;
  value: number;
  notes: string | null;
  status: 'completed' | 'skipped' | 'pending';
}

export interface DailyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  mood: number | null; // 1-5
  energy: number | null; // 1-5
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BodyWeightLog {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number;
  unit: 'kg' | 'lbs';
  notes: string | null;
  created_at: string;
}

export interface Exercise {
  id: string;
  name: string;
  category: string; // Chest, Back, Legs, etc.
  target_muscle: string | null;
  default_rest_seconds: number;
  created_at: string;
}

export interface TemplateExercise {
  id: string;
  template_id: string;
  exercise_id: string;
  exercise?: Exercise;
  planned_sets: number;
  planned_reps: number;
  planned_weight: number;
  rest_seconds: number;
  sort_order: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  day_of_week: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat (-1 for unscheduled/anytime)
  description: string | null;
  exercises?: TemplateExercise[];
  created_at: string;
}

export interface SetPerformance {
  set_number: number;
  reps: number;
  weight: number;
  is_pr?: boolean;
  completed: boolean;
  notes?: string;
}

export interface ExerciseLog {
  id: string;
  workout_log_id: string;
  exercise_id: string;
  exercise_name?: string;
  sets: SetPerformance[];
  notes: string | null;
}

export interface WorkoutLog {
  id: string;
  template_id: string | null;
  template_name?: string;
  date: string; // YYYY-MM-DD
  duration_minutes: number;
  completed: boolean;
  notes: string | null;
  exercise_logs: ExerciseLog[];
  created_at: string;
}

export interface StudySession {
  id: string;
  subcategory_id: string | null;
  category_type: StudyType;
  date: string; // YYYY-MM-DD
  topic: string;
  duration_minutes: number;
  problems_solved: number;
  difficulty: LeetCodeDifficulty | null;
  link: string | null;
  notes: string | null;
  created_at: string;
}

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  due_date: string; // YYYY-MM-DD
  priority: PriorityLevel;
  is_completed: boolean;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface InternshipApplication {
  id: string;
  company: string;
  role: string;
  applied_date: string; // YYYY-MM-DD
  status: ApplicationStatus;
  follow_up_date: string | null; // YYYY-MM-DD
  link: string | null;
  notes: string | null;
  created_at: string;
}

export interface OverallConsistency {
  daily_rate: number; // 0 - 100
  weekly_rate: number; // 0 - 100
  monthly_rate: number; // 0 - 100
  current_streak: number;
  longest_streak: number;
}

export interface CategoryConsistency {
  category_id: string;
  category_name: string;
  color: string;
  icon: string;
  scheduled_count: number;
  completed_count: number;
  rate: number; // 0 - 100
}

export interface DayHeatmapData {
  date: string;
  scheduled_count: number;
  completed_count: number;
  rate: number;
  level: 0 | 1 | 2 | 3 | 4; // for visual heatmap intensity
}

export interface WeeklyReviewStats {
  week_start: string;
  week_end: string;
  overall_rate: number;
  prev_week_rate: number;
  rate_delta: number; // +8.0 percentage points
  workout_count: number;
  prev_workout_count: number;
  study_hours: number;
  prev_study_hours: number;
  leetcode_problems: number;
  cp_problems: number;
  project_hours: number;
  internship_applications: number;
  assignments_completed: number;
  weight_trend: {
    start_weight: number | null;
    end_weight: number | null;
    delta: number | null;
  };
  category_breakdown: CategoryConsistency[];
}
