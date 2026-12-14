import { getDatabase } from '../db/database';
import {
  WorkoutTemplate,
  Exercise,
  TemplateExercise,
  WorkoutLog,
  ExerciseLog,
  SetPerformance,
  BodyWeightLog,
} from '../types';
import { generateId, getTodayDateString, getDayOfWeek } from '../utils/uuid';

export class WorkoutService {
  // --- TEMPLATES (Schedule Aware) ---
  static async getTemplates(): Promise<WorkoutTemplate[]> {
    const db = await getDatabase();
    const templates = await db.getAll<WorkoutTemplate>('SELECT * FROM workout_templates ORDER BY day_of_week ASC');
    const templateExercises = await db.getAll<any>('SELECT * FROM template_exercises ORDER BY sort_order ASC');
    const exercises = await db.getAll<Exercise>('SELECT * FROM exercises');

    const exMap = new Map<string, Exercise>();
    exercises.forEach((e) => exMap.set(e.id, e));

    return templates.map((tmpl) => {
      const tmplExs = templateExercises
        .filter((te) => te.template_id === tmpl.id)
        .map((te) => ({
          ...te,
          exercise: exMap.get(te.exercise_id),
        }));
      return {
        ...tmpl,
        exercises: tmplExs,
      };
    });
  }

  static async getTodayTemplate(dateStr: string = getTodayDateString()): Promise<WorkoutTemplate | null> {
    const day = getDayOfWeek(dateStr);
    const templates = await this.getTemplates();
    return templates.find((t) => t.day_of_week === day) || null;
  }

  static async createTemplate(data: {
    name: string;
    day_of_week: number;
    description?: string;
  }): Promise<WorkoutTemplate> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    await db.run(
      'INSERT INTO workout_templates (id, name, day_of_week, description, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, data.name, data.day_of_week, data.description || null, now]
    );
    return { id, name: data.name, day_of_week: data.day_of_week, description: data.description || null, created_at: now, exercises: [] };
  }

  static async updateTemplate(id: string, data: Partial<{ name: string; day_of_week: number; description: string | null }>): Promise<void> {
    const db = await getDatabase();
    const fields: string[] = [];
    const params: any[] = [];
    if (data.name !== undefined) {
      fields.push('name = ?');
      params.push(data.name);
    }
    if (data.day_of_week !== undefined) {
      fields.push('day_of_week = ?');
      params.push(data.day_of_week);
    }
    if (data.description !== undefined) {
      fields.push('description = ?');
      params.push(data.description);
    }
    params.push(id);
    await db.run(`UPDATE workout_templates SET ${fields.join(', ')} WHERE id = ?`, params);
  }

  static async deleteTemplate(id: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM workout_templates WHERE id = ?', [id]);
    await db.run('DELETE FROM template_exercises WHERE template_id = ?', [id]);
  }

  // --- EXERCISES ---
  static async getExercises(): Promise<Exercise[]> {
    const db = await getDatabase();
    return await db.getAll<Exercise>('SELECT * FROM exercises ORDER BY name ASC');
  }

  static async createExercise(data: {
    name: string;
    category: string;
    target_muscle?: string;
    default_rest_seconds?: number;
  }): Promise<Exercise> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    await db.run(
      'INSERT INTO exercises (id, name, category, target_muscle, default_rest_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, data.name, data.category, data.target_muscle || null, data.default_rest_seconds || 90, now]
    );
    return {
      id,
      name: data.name,
      category: data.category,
      target_muscle: data.target_muscle || null,
      default_rest_seconds: data.default_rest_seconds || 90,
      created_at: now,
    };
  }

  static async addExerciseToTemplate(data: {
    template_id: string;
    exercise_id: string;
    planned_sets: number;
    planned_reps: number;
    planned_weight: number;
    rest_seconds: number;
  }): Promise<void> {
    const db = await getDatabase();
    const id = generateId();
    const existing = await db.getAll<TemplateExercise>(
      'SELECT id FROM template_exercises WHERE template_id = ?',
      [data.template_id]
    );
    await db.run(
      `INSERT INTO template_exercises (id, template_id, exercise_id, planned_sets, planned_reps, planned_weight, rest_seconds, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.template_id,
        data.exercise_id,
        data.planned_sets,
        data.planned_reps,
        data.planned_weight,
        data.rest_seconds,
        existing.length,
      ]
    );
  }

  static async removeExerciseFromTemplate(templateExerciseId: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM template_exercises WHERE id = ?', [templateExerciseId]);
  }

  // --- WORKOUT LOGS (Planned vs Actual Performance) ---
  static async logWorkoutSession(data: {
    template_id?: string | null;
    template_name?: string;
    date?: string;
    duration_minutes: number;
    notes?: string;
    exercises: {
      exercise_id: string;
      exercise_name: string;
      sets: SetPerformance[];
      notes?: string;
    }[];
  }): Promise<WorkoutLog> {
    const db = await getDatabase();
    const workoutLogId = generateId();
    const date = data.date || getTodayDateString();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO workout_logs (id, template_id, template_name, date, duration_minutes, completed, notes, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        workoutLogId,
        data.template_id || null,
        data.template_name || 'Custom Workout',
        date,
        data.duration_minutes,
        data.notes || null,
        now,
      ]
    );

    const savedExerciseLogs: ExerciseLog[] = [];

    for (const ex of data.exercises) {
      const exLogId = generateId();

      // Check PR: calculate if any set exceeds previous max weight for this exercise
      const prevLogs = await db.getAll<any>(
        'SELECT sets_json FROM exercise_logs WHERE exercise_id = ?',
        [ex.exercise_id]
      );
      let prevMax = 0;
      for (const pl of prevLogs) {
        try {
          const sets: SetPerformance[] = JSON.parse(pl.sets_json);
          sets.forEach((s) => {
            if (s.reps > 0 && s.weight > prevMax) prevMax = s.weight;
          });
        } catch {}
      }

      const setsWithPR = ex.sets.map((s) => ({
        ...s,
        is_pr: s.weight > prevMax && s.reps > 0,
      }));

      await db.run(
        `INSERT INTO exercise_logs (id, workout_log_id, exercise_id, exercise_name, sets_json, notes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [exLogId, workoutLogId, ex.exercise_id, ex.exercise_name, JSON.stringify(setsWithPR), ex.notes || null]
      );

      savedExerciseLogs.push({
        id: exLogId,
        workout_log_id: workoutLogId,
        exercise_id: ex.exercise_id,
        exercise_name: ex.exercise_name,
        sets: setsWithPR,
        notes: ex.notes || null,
      });
    }

    return {
      id: workoutLogId,
      template_id: data.template_id || null,
      template_name: data.template_name || 'Custom Workout',
      date,
      duration_minutes: data.duration_minutes,
      completed: true,
      notes: data.notes || null,
      exercise_logs: savedExerciseLogs,
      created_at: now,
    };
  }

  static async getWorkoutHistory(limit: number = 20): Promise<WorkoutLog[]> {
    const db = await getDatabase();
    const logs = await db.getAll<any>(
      `SELECT * FROM workout_logs ORDER BY date DESC, created_at DESC LIMIT ?`,
      [limit]
    );

    const result: WorkoutLog[] = [];
    for (const log of logs) {
      const exLogs = await db.getAll<any>(
        'SELECT * FROM exercise_logs WHERE workout_log_id = ?',
        [log.id]
      );
      const parsedExLogs: ExerciseLog[] = exLogs.map((el) => ({
        id: el.id,
        workout_log_id: el.workout_log_id,
        exercise_id: el.exercise_id,
        exercise_name: el.exercise_name,
        sets: JSON.parse(el.sets_json || '[]'),
        notes: el.notes,
      }));

      result.push({
        ...log,
        completed: Boolean(log.completed),
        exercise_logs: parsedExLogs,
      });
    }

    return result;
  }

  static async getExerciseHistory(exerciseId: string): Promise<{ date: string; maxWeight: number; totalVolume: number; sets: SetPerformance[] }[]> {
    const db = await getDatabase();
    const rows = await db.getAll<any>(
      `SELECT wl.date, el.sets_json
       FROM exercise_logs el
       JOIN workout_logs wl ON el.workout_log_id = wl.id
       WHERE el.exercise_id = ?
       ORDER BY wl.date ASC`,
      [exerciseId]
    );

    return rows.map((r) => {
      const sets: SetPerformance[] = JSON.parse(r.sets_json || '[]');
      let maxWeight = 0;
      let totalVolume = 0;
      sets.forEach((s) => {
        if (s.weight > maxWeight) maxWeight = s.weight;
        totalVolume += (s.reps || 0) * (s.weight || 0);
      });
      return { date: r.date, maxWeight, totalVolume, sets };
    });
  }

  static async getPersonalRecords(): Promise<{ exerciseName: string; maxWeight: number; date: string }[]> {
    const db = await getDatabase();
    const exLogs = await db.getAll<any>(
      `SELECT el.exercise_name, el.sets_json, wl.date
       FROM exercise_logs el
       JOIN workout_logs wl ON el.workout_log_id = wl.id
       ORDER BY wl.date ASC`
    );

    const prMap = new Map<string, { maxWeight: number; date: string }>();

    for (const row of exLogs) {
      try {
        const sets: SetPerformance[] = JSON.parse(row.sets_json || '[]');
        for (const s of sets) {
          if (s.reps > 0 && s.weight > 0) {
            const current = prMap.get(row.exercise_name);
            if (!current || s.weight > current.maxWeight) {
              prMap.set(row.exercise_name, { maxWeight: s.weight, date: row.date });
            }
          }
        }
      } catch {}
    }

    return Array.from(prMap.entries()).map(([exerciseName, data]) => ({
      exerciseName,
      maxWeight: data.maxWeight,
      date: data.date,
    }));
  }

  // --- BODY WEIGHT LOG (Never overwrites historical measurements) ---
  static async logBodyWeight(weight: number, unit: 'kg' | 'lbs' = 'kg', notes?: string, dateStr: string = getTodayDateString()): Promise<BodyWeightLog> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    await db.run(
      'INSERT INTO body_weight_logs (id, date, weight, unit, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, dateStr, weight, unit, notes || null, now]
    );
    return { id, date: dateStr, weight, unit, notes: notes || null, created_at: now };
  }

  static async getWeightLogs(limit: number = 30): Promise<BodyWeightLog[]> {
    const db = await getDatabase();
    return await db.getAll<BodyWeightLog>(
      'SELECT * FROM body_weight_logs ORDER BY date DESC, created_at DESC LIMIT ?',
      [limit]
    );
  }

  static async getLatestWeight(): Promise<BodyWeightLog | null> {
    const db = await getDatabase();
    return await db.getFirst<BodyWeightLog>(
      'SELECT * FROM body_weight_logs ORDER BY date DESC, created_at DESC LIMIT 1'
    );
  }
}
