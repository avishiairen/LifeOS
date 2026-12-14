import { generateId, getTodayDateString } from '../utils/uuid';
import { DatabaseService } from './database';

export async function seedInitialData(db: DatabaseService): Promise<void> {
  const existingCategories = await db.getAll('SELECT id FROM categories LIMIT 1');
  if (existingCategories && existingCategories.length > 0) {
    return; // Already seeded
  }

  const now = new Date().toISOString();
  const today = getTodayDateString();

  // 1. Categories
  const catSelfCareId = generateId();
  const catWorkoutId = generateId();
  const catStudiesId = generateId();
  const catAssignmentsId = generateId();
  const catCareerId = generateId();

  await db.run(
    `INSERT INTO categories (id, name, icon, color, sort_order, is_system, created_at, updated_at) VALUES
    (?, 'Self Care / Appearance', 'sparkles', '#8B5CF6', 0, 1, ?, ?),
    (?, 'Workout', 'barbell', '#10B981', 1, 1, ?, ?),
    (?, 'Studies', 'book', '#3B82F6', 2, 1, ?, ?),
    (?, 'Assignments', 'clipboard', '#F59E0B', 3, 1, ?, ?),
    (?, 'Internship / Career', 'briefcase', '#EC4899', 4, 1, ?, ?)`,
    [
      catSelfCareId, now, now,
      catWorkoutId, now, now,
      catStudiesId, now, now,
      catAssignmentsId, now, now,
      catCareerId, now, now,
    ]
  );

  // 2. Subcategories
  const subSkincareId = generateId();
  const subHaircareId = generateId();
  const subBodycareId = generateId();

  const subProjectId = generateId();
  const subLeetCodeId = generateId();
  const subCpId = generateId();

  await db.run(
    `INSERT INTO subcategories (id, category_id, name, sort_order, created_at) VALUES
    (?, ?, 'Skincare Routine', 0, ?),
    (?, ?, 'Hair Care', 1, ?),
    (?, ?, 'Body & Fragrance', 2, ?),
    (?, ?, 'Project', 0, ?),
    (?, ?, 'LeetCode', 1, ?),
    (?, ?, 'Competitive Programming', 2, ?)`,
    [
      subSkincareId, catSelfCareId, now,
      subHaircareId, catSelfCareId, now,
      subBodycareId, catSelfCareId, now,
      subProjectId, catStudiesId, now,
      subLeetCodeId, catStudiesId, now,
      subCpId, catStudiesId, now,
    ]
  );

  // 3. Self Care Tasks
  const selfCareTasks = [
    { title: 'AM Skincare Routine', sub: subSkincareId, targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'morning' },
    { title: 'Bath & Refresh', sub: subBodycareId, targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'morning' },
    { title: 'Hair Care & Styling', sub: subHaircareId, targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'morning' },
    { title: 'Signature Fragrance', sub: subBodycareId, targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'morning' },
    { title: 'PM Skincare Routine', sub: subSkincareId, targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'evening' },
    { title: 'Hair Wash (2x / week)', sub: subHaircareId, targetType: 'boolean', unit: null, val: 1, freq: 'specific_days', days: '[2,6]', time: 'evening' },
  ];

  for (let i = 0; i < selfCareTasks.length; i++) {
    const t = selfCareTasks[i];
    const taskId = generateId();
    await db.run(
      `INSERT INTO tasks (id, category_id, subcategory_id, title, target_type, target_value, target_unit, sort_order, show_on_today, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [taskId, catSelfCareId, t.sub, t.title, t.targetType, t.val, t.unit, i, now, now]
    );
    await db.run(
      `INSERT INTO task_schedules (id, task_id, frequency_type, days_of_week, time_of_day, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateId(), taskId, t.freq, t.days, t.time, now]
    );
  }

  // 4. Workout Tasks on Today
  const workoutTasks = [
    { title: "Today's Workout Session", targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[1,2,3,4,5,6]', time: 'anytime' },
    { title: 'Log Daily Body Weight', targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'morning' },
  ];

  for (let i = 0; i < workoutTasks.length; i++) {
    const t = workoutTasks[i];
    const taskId = generateId();
    await db.run(
      `INSERT INTO tasks (id, category_id, subcategory_id, title, target_type, target_value, target_unit, sort_order, show_on_today, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [taskId, catWorkoutId, t.title, t.targetType, t.val, t.unit, i, now, now]
    );
    await db.run(
      `INSERT INTO task_schedules (id, task_id, frequency_type, days_of_week, time_of_day, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateId(), taskId, t.freq, t.days, t.time, now]
    );
  }

  // 5. Studies Tasks
  const studyTasks = [
    { title: 'LeetCode Daily Target', sub: subLeetCodeId, targetType: 'count', unit: 'problems', val: 2, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'anytime' },
    { title: 'Competitive Programming Practice', sub: subCpId, targetType: 'duration', unit: 'mins', val: 45, freq: 'daily', days: '[1,2,3,4,5,6]', time: 'anytime' },
    { title: 'Work on Life OS Project & Commit Code', sub: subProjectId, targetType: 'duration', unit: 'mins', val: 60, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'anytime' },
  ];

  for (let i = 0; i < studyTasks.length; i++) {
    const t = studyTasks[i];
    const taskId = generateId();
    await db.run(
      `INSERT INTO tasks (id, category_id, subcategory_id, title, target_type, target_value, target_unit, sort_order, show_on_today, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [taskId, catStudiesId, t.sub, t.title, t.targetType, t.val, t.unit, i, now, now]
    );
    await db.run(
      `INSERT INTO task_schedules (id, task_id, frequency_type, days_of_week, time_of_day, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateId(), taskId, t.freq, t.days, t.time, now]
    );
  }

  // 6. Career Tasks
  const careerTasks = [
    { title: 'Search & Review Internship Listings', targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[1,2,3,4,5]', time: 'anytime' },
    { title: 'Send 3 High-Quality Applications', targetType: 'count', unit: 'applications', val: 3, freq: 'daily', days: '[1,2,3,4,5]', time: 'anytime' },
    { title: 'Resume & Portfolio Improvement', targetType: 'boolean', unit: null, val: 1, freq: 'specific_days', days: '[6]', time: 'anytime' },
  ];

  for (let i = 0; i < careerTasks.length; i++) {
    const t = careerTasks[i];
    const taskId = generateId();
    await db.run(
      `INSERT INTO tasks (id, category_id, subcategory_id, title, target_type, target_value, target_unit, sort_order, show_on_today, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [taskId, catCareerId, t.title, t.targetType, t.val, t.unit, i, now, now]
    );
    await db.run(
      `INSERT INTO task_schedules (id, task_id, frequency_type, days_of_week, time_of_day, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateId(), taskId, t.freq, t.days, t.time, now]
    );
  }

  // 7. Assignments Tasks
  const assignmentTasks = [
    { title: "Review & Complete Today's Assignments", targetType: 'boolean', unit: null, val: 1, freq: 'daily', days: '[0,1,2,3,4,5,6]', time: 'evening' }
  ];

  for (let i = 0; i < assignmentTasks.length; i++) {
    const t = assignmentTasks[i];
    const taskId = generateId();
    await db.run(
      `INSERT INTO tasks (id, category_id, subcategory_id, title, target_type, target_value, target_unit, sort_order, show_on_today, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [taskId, catAssignmentsId, t.title, t.targetType, t.val, t.unit, i, now, now]
    );
    await db.run(
      `INSERT INTO task_schedules (id, task_id, frequency_type, days_of_week, time_of_day, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [generateId(), taskId, t.freq, t.days, t.time, now]
    );
  }

  // 8. Seed Default Exercises
  const exercises = [
    { name: 'Barbell Bench Press', cat: 'Chest', muscle: 'Pectoralis Major', rest: 90 },
    { name: 'Incline Dumbbell Press', cat: 'Chest', muscle: 'Clavicular Head', rest: 90 },
    { name: 'Overhead Shoulder Press', cat: 'Shoulders', muscle: 'Anterior Deltoid', rest: 90 },
    { name: 'Triceps Rope Pushdown', cat: 'Arms', muscle: 'Triceps', rest: 60 },
    { name: 'Barbell Deadlift', cat: 'Back', muscle: 'Erector Spinae & Hamstrings', rest: 120 },
    { name: 'Pull Ups / Lat Pulldown', cat: 'Back', muscle: 'Latissimus Dorsi', rest: 90 },
    { name: 'Barbell Bent Over Row', cat: 'Back', muscle: 'Upper & Mid Back', rest: 90 },
    { name: 'Incline Dumbbell Curl', cat: 'Arms', muscle: 'Biceps Brachii', rest: 60 },
    { name: 'Barbell Back Squat', cat: 'Legs', muscle: 'Quadriceps & Glutes', rest: 120 },
    { name: 'Romanian Deadlift', cat: 'Legs', muscle: 'Hamstrings', rest: 90 },
    { name: 'Standing Calf Raise', cat: 'Legs', muscle: 'Gastrocnemius', rest: 60 },
    { name: 'Hanging Leg Raise', cat: 'Core', muscle: 'Abdominals', rest: 60 },
  ];

  const exMap: Record<string, string> = {};
  for (const ex of exercises) {
    const id = generateId();
    exMap[ex.name] = id;
    await db.run(
      `INSERT INTO exercises (id, name, category, target_muscle, default_rest_seconds, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, ex.name, ex.cat, ex.muscle, ex.rest, now]
    );
  }

  // 9. Seed Schedule-Aware Workout Templates
  // Monday = 1 (Push A), Tuesday = 2 (Pull B), Wednesday = 3 (Rest), Thursday = 4 (Legs & Core), Friday = 5 (Upper), Saturday = 6 (Active Recovery), Sunday = 0 (Rest)
  const tmplPushId = generateId();
  const tmplPullId = generateId();
  const tmplLegsId = generateId();
  const tmplRestId = generateId();

  await db.run(
    `INSERT INTO workout_templates (id, name, day_of_week, description, created_at) VALUES
    (?, 'Workout A (Push & Delts)', 1, 'Chest, Shoulders & Triceps focus', ?),
    (?, 'Workout B (Pull & Back)', 2, 'Back, Rear Delts & Biceps focus', ?),
    (?, 'Active Rest & Mobility', 3, 'Light stretching, walking, foam rolling', ?),
    (?, 'Workout C (Legs & Core)', 4, 'Squats, Hamstrings & Abdominals', ?)`,
    [
      tmplPushId, now,
      tmplPullId, now,
      tmplRestId, now,
      tmplLegsId, now,
    ]
  );

  // Template exercises for Push
  await db.run(
    `INSERT INTO template_exercises (id, template_id, exercise_id, planned_sets, planned_reps, planned_weight, rest_seconds, sort_order) VALUES
    (?, ?, ?, 3, 10, 40, 90, 0),
    (?, ?, ?, 3, 12, 18, 90, 1),
    (?, ?, ?, 3, 10, 30, 90, 2),
    (?, ?, ?, 3, 15, 20, 60, 3)`,
    [
      generateId(), tmplPushId, exMap['Barbell Bench Press'],
      generateId(), tmplPushId, exMap['Incline Dumbbell Press'],
      generateId(), tmplPushId, exMap['Overhead Shoulder Press'],
      generateId(), tmplPushId, exMap['Triceps Rope Pushdown'],
    ]
  );

  // Template exercises for Pull
  await db.run(
    `INSERT INTO template_exercises (id, template_id, exercise_id, planned_sets, planned_reps, planned_weight, rest_seconds, sort_order) VALUES
    (?, ?, ?, 3, 5, 80, 120, 0),
    (?, ?, ?, 3, 8, 0, 90, 1),
    (?, ?, ?, 3, 10, 50, 90, 2),
    (?, ?, ?, 3, 12, 12, 60, 3)`,
    [
      generateId(), tmplPullId, exMap['Barbell Deadlift'],
      generateId(), tmplPullId, exMap['Pull Ups / Lat Pulldown'],
      generateId(), tmplPullId, exMap['Barbell Bent Over Row'],
      generateId(), tmplPullId, exMap['Incline Dumbbell Curl'],
    ]
  );

  // Template exercises for Legs
  await db.run(
    `INSERT INTO template_exercises (id, template_id, exercise_id, planned_sets, planned_reps, planned_weight, rest_seconds, sort_order) VALUES
    (?, ?, ?, 4, 8, 70, 120, 0),
    (?, ?, ?, 3, 10, 60, 90, 1),
    (?, ?, ?, 4, 15, 45, 60, 2),
    (?, ?, ?, 3, 15, 0, 60, 3)`,
    [
      generateId(), tmplLegsId, exMap['Barbell Back Squat'],
      generateId(), tmplLegsId, exMap['Romanian Deadlift'],
      generateId(), tmplLegsId, exMap['Standing Calf Raise'],
      generateId(), tmplLegsId, exMap['Hanging Leg Raise'],
    ]
  );

  // 10. Sample starter Body Weight entry (so user has a baseline)
  await db.run(
    `INSERT INTO body_weight_logs (id, date, weight, unit, notes, created_at) VALUES
    (?, ?, 72.5, 'kg', 'Baseline body weight log', ?)`,
    [generateId(), today, now]
  );

  // 11. Sample starter Assignments (to test Due Today vs Upcoming)
  await db.run(
    `INSERT INTO assignments (id, title, subject, due_date, priority, is_completed, notes, created_at) VALUES
    (?, 'Distributed Systems Lab 2', 'Computer Science', ?, 'high', 0, 'Implement Raft consensus algorithm', ?),
    (?, 'Algorithms Problem Set 4', 'Mathematics', ?, 'medium', 0, 'Dynamic programming problems 1-5', ?)`,
    [
      generateId(), today, now,
      generateId(), new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0], now
    ]
  );

  // 12. Sample starter Career Applications
  await db.run(
    `INSERT INTO internship_applications (id, company, role, applied_date, status, follow_up_date, notes, created_at) VALUES
    (?, 'Google', 'Software Engineering Intern', ?, 'applied', ?, 'Applied via referral for Summer', ?),
    (?, 'Stripe', 'Backend Engineering Intern', ?, 'screening', ?, 'Completed initial recruiter screen', ?)`,
    [
      generateId(), today, new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0], now,
      generateId(), new Date(Date.now() - 86400000 * 4).toISOString().split('T')[0], new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0], now
    ]
  );
}
