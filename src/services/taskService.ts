import { getDatabase } from '../db/database';
import { Category, Subcategory, Task, TaskCompletion, TaskSchedule, FrequencyType, TimeOfDay, TargetType } from '../types';
import { generateId, getTodayDateString, getDayOfWeek } from '../utils/uuid';

export class TaskService {
  // --- CATEGORIES ---
  static async getCategories(): Promise<Category[]> {
    const db = await getDatabase();
    const rows = await db.getAll<Category>('SELECT * FROM categories ORDER BY sort_order ASC');
    return rows.map(r => ({
      ...r,
      is_system: Boolean(r.is_system),
    }));
  }

  static async createCategory(data: { name: string; icon: string; color: string }): Promise<Category> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    const categories = await this.getCategories();
    const sort_order = categories.length;

    await db.run(
      `INSERT INTO categories (id, name, icon, color, sort_order, is_system, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, data.name, data.icon, data.color, sort_order, now, now]
    );

    return {
      id,
      name: data.name,
      icon: data.icon,
      color: data.color,
      sort_order,
      is_system: false,
      created_at: now,
      updated_at: now,
    };
  }

  static async updateCategory(id: string, data: Partial<{ name: string; icon: string; color: string; sort_order: number }>): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const sets: string[] = ['updated_at = ?'];
    const params: any[] = [now];

    if (data.name !== undefined) {
      sets.push('name = ?');
      params.push(data.name);
    }
    if (data.icon !== undefined) {
      sets.push('icon = ?');
      params.push(data.icon);
    }
    if (data.color !== undefined) {
      sets.push('color = ?');
      params.push(data.color);
    }
    if (data.sort_order !== undefined) {
      sets.push('sort_order = ?');
      params.push(data.sort_order);
    }

    params.push(id);
    await db.run(`UPDATE categories SET ${sets.join(', ')} WHERE id = ?`, params);
  }

  static async deleteCategory(id: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM categories WHERE id = ?', [id]);
  }

  static async reorderCategories(categoryIds: string[]): Promise<void> {
    const db = await getDatabase();
    for (let i = 0; i < categoryIds.length; i++) {
      await db.run('UPDATE categories SET sort_order = ? WHERE id = ?', [i, categoryIds[i]]);
    }
  }

  // --- SUBCATEGORIES ---
  static async getSubcategories(categoryId: string): Promise<Subcategory[]> {
    const db = await getDatabase();
    return await db.getAll<Subcategory>(
      'SELECT * FROM subcategories WHERE category_id = ? ORDER BY sort_order ASC',
      [categoryId]
    );
  }

  static async createSubcategory(categoryId: string, name: string): Promise<Subcategory> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    const existing = await this.getSubcategories(categoryId);

    await db.run(
      'INSERT INTO subcategories (id, category_id, name, sort_order, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, categoryId, name, existing.length, now]
    );

    return { id, category_id: categoryId, name, sort_order: existing.length, created_at: now };
  }

  static async updateSubcategory(id: string, name: string): Promise<void> {
    const db = await getDatabase();
    await db.run('UPDATE subcategories SET name = ? WHERE id = ?', [name, id]);
  }

  static async deleteSubcategory(id: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM subcategories WHERE id = ?', [id]);
  }

  // --- TASKS ---
  static async getTasks(categoryId?: string): Promise<Task[]> {
    const db = await getDatabase();
    let sql = 'SELECT * FROM tasks WHERE is_archived = 0';
    const params: any[] = [];
    if (categoryId) {
      sql += ' AND category_id = ?';
      params.push(categoryId);
    }
    sql += ' ORDER BY sort_order ASC';

    const tasks = await db.getAll<any>(sql, params);
    const schedules = await db.getAll<any>('SELECT * FROM task_schedules');

    return tasks.map((t) => {
      const sched = schedules.find((s) => s.task_id === t.id);
      let parsedDays: number[] = [0, 1, 2, 3, 4, 5, 6];
      if (sched?.days_of_week) {
        try {
          parsedDays = JSON.parse(sched.days_of_week);
        } catch {
          parsedDays = [0, 1, 2, 3, 4, 5, 6];
        }
      }
      return {
        ...t,
        show_on_today: Boolean(t.show_on_today),
        is_archived: Boolean(t.is_archived),
        schedule: sched
          ? {
              id: sched.id,
              task_id: sched.task_id,
              frequency_type: sched.frequency_type as FrequencyType,
              days_of_week: parsedDays,
              time_of_day: sched.time_of_day as TimeOfDay,
              created_at: sched.created_at,
            }
          : undefined,
      };
    });
  }

  static async getTodayTasks(dateStr: string = getTodayDateString()): Promise<{ task: Task; completion: TaskCompletion | null }[]> {
    const tasks = await this.getTasks();
    const db = await getDatabase();
    const dayOfWeek = getDayOfWeek(dateStr);

    const completions = await db.getAll<TaskCompletion>(
      'SELECT * FROM task_completions WHERE date = ?',
      [dateStr]
    );

    const completionMap = new Map<string, TaskCompletion>();
    completions.forEach((c) => completionMap.set(c.task_id, c));

    // Filter tasks scheduled for this day & show_on_today
    const eligibleTasks = tasks.filter((t) => {
      if (!t.show_on_today) return false;
      if (!t.schedule) return true;

      const { frequency_type, days_of_week } = t.schedule;
      if (frequency_type === 'daily') return true;
      if (frequency_type === 'weekdays') return dayOfWeek >= 1 && dayOfWeek <= 5;
      if (frequency_type === 'specific_days' || frequency_type === 'custom') {
        return days_of_week.includes(dayOfWeek);
      }
      return true;
    });

    return eligibleTasks.map((t) => ({
      task: t,
      completion: completionMap.get(t.id) || null,
    }));
  }

  static async createTask(data: {
    category_id: string;
    subcategory_id?: string | null;
    title: string;
    description?: string;
    target_type?: TargetType;
    target_value?: number;
    target_unit?: string | null;
    show_on_today?: boolean;
    reminder_time?: string | null;
    frequency_type?: FrequencyType;
    days_of_week?: number[];
    time_of_day?: TimeOfDay;
  }): Promise<Task> {
    const db = await getDatabase();
    const taskId = generateId();
    const scheduleId = generateId();
    const now = new Date().toISOString();
    const existing = await this.getTasks(data.category_id);

    const targetType = data.target_type || 'boolean';
    const targetValue = data.target_value ?? 1;
    const targetUnit = data.target_unit ?? null;
    const showOnToday = data.show_on_today !== false ? 1 : 0;
    const freqType = data.frequency_type || 'daily';
    const days = JSON.stringify(data.days_of_week || [0, 1, 2, 3, 4, 5, 6]);
    const timeOfDay = data.time_of_day || 'anytime';

    await db.run(
      `INSERT INTO tasks (id, category_id, subcategory_id, title, description, target_type, target_value, target_unit, sort_order, show_on_today, reminder_time, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        taskId,
        data.category_id,
        data.subcategory_id || null,
        data.title,
        data.description || null,
        targetType,
        targetValue,
        targetUnit,
        existing.length,
        showOnToday,
        data.reminder_time || null,
        now,
        now,
      ]
    );

    await db.run(
      `INSERT INTO task_schedules (id, task_id, frequency_type, days_of_week, time_of_day, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [scheduleId, taskId, freqType, days, timeOfDay, now]
    );

    return {
      id: taskId,
      category_id: data.category_id,
      subcategory_id: data.subcategory_id || null,
      title: data.title,
      description: data.description || null,
      target_type: targetType,
      target_value: targetValue,
      target_unit: targetUnit,
      sort_order: existing.length,
      show_on_today: Boolean(showOnToday),
      reminder_time: data.reminder_time || null,
      is_archived: false,
      created_at: now,
      updated_at: now,
      schedule: {
        id: scheduleId,
        task_id: taskId,
        frequency_type: freqType,
        days_of_week: data.days_of_week || [0, 1, 2, 3, 4, 5, 6],
        time_of_day: timeOfDay,
        created_at: now,
      },
    };
  }

  static async updateTask(id: string, data: Partial<{
    title: string;
    description: string | null;
    target_type: TargetType;
    target_value: number;
    target_unit: string | null;
    show_on_today: boolean;
    reminder_time: string | null;
    subcategory_id: string | null;
    frequency_type: FrequencyType;
    days_of_week: number[];
    time_of_day: TimeOfDay;
  }>): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    const taskFields: string[] = ['updated_at = ?'];
    const taskParams: any[] = [now];

    if (data.title !== undefined) {
      taskFields.push('title = ?');
      taskParams.push(data.title);
    }
    if (data.description !== undefined) {
      taskFields.push('description = ?');
      taskParams.push(data.description);
    }
    if (data.target_type !== undefined) {
      taskFields.push('target_type = ?');
      taskParams.push(data.target_type);
    }
    if (data.target_value !== undefined) {
      taskFields.push('target_value = ?');
      taskParams.push(data.target_value);
    }
    if (data.target_unit !== undefined) {
      taskFields.push('target_unit = ?');
      taskParams.push(data.target_unit);
    }
    if (data.show_on_today !== undefined) {
      taskFields.push('show_on_today = ?');
      taskParams.push(data.show_on_today ? 1 : 0);
    }
    if (data.reminder_time !== undefined) {
      taskFields.push('reminder_time = ?');
      taskParams.push(data.reminder_time);
    }
    if (data.subcategory_id !== undefined) {
      taskFields.push('subcategory_id = ?');
      taskParams.push(data.subcategory_id);
    }

    taskParams.push(id);
    await db.run(`UPDATE tasks SET ${taskFields.join(', ')} WHERE id = ?`, taskParams);

    if (data.frequency_type || data.days_of_week || data.time_of_day) {
      const schedFields: string[] = [];
      const schedParams: any[] = [];
      if (data.frequency_type) {
        schedFields.push('frequency_type = ?');
        schedParams.push(data.frequency_type);
      }
      if (data.days_of_week) {
        schedFields.push('days_of_week = ?');
        schedParams.push(JSON.stringify(data.days_of_week));
      }
      if (data.time_of_day) {
        schedFields.push('time_of_day = ?');
        schedParams.push(data.time_of_day);
      }
      schedParams.push(id);
      await db.run(`UPDATE task_schedules SET ${schedFields.join(', ')} WHERE task_id = ?`, schedParams);
    }
  }

  static async deleteTask(id: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM tasks WHERE id = ?', [id]);
    await db.run('DELETE FROM task_schedules WHERE task_id = ?', [id]);
  }

  static async reorderTasks(taskIds: string[]): Promise<void> {
    const db = await getDatabase();
    for (let i = 0; i < taskIds.length; i++) {
      await db.run('UPDATE tasks SET sort_order = ? WHERE id = ?', [i, taskIds[i]]);
    }
  }

  // --- COMPLETIONS (1-Tap Toggle with Undo) ---
  static async toggleTaskCompletion(taskId: string, dateStr: string = getTodayDateString(), targetVal: number = 1): Promise<TaskCompletion | null> {
    const db = await getDatabase();
    const existing = await db.getFirst<TaskCompletion>(
      'SELECT * FROM task_completions WHERE task_id = ? AND date = ?',
      [taskId, dateStr]
    );

    if (existing) {
      // Undo completion
      await db.run('DELETE FROM task_completions WHERE task_id = ? AND date = ?', [taskId, dateStr]);
      return null;
    } else {
      // Mark completed
      const id = generateId();
      const now = new Date().toISOString();
      await db.run(
        `INSERT INTO task_completions (id, task_id, date, completed_at, value, status)
         VALUES (?, ?, ?, ?, ?, 'completed')`,
        [id, taskId, dateStr, now, targetVal]
      );
      return {
        id,
        task_id: taskId,
        date: dateStr,
        completed_at: now,
        value: targetVal,
        notes: null,
        status: 'completed',
      };
    }
  }
}
