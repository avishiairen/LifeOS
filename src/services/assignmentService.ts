import { getDatabase } from '../db/database';
import { Assignment, PriorityLevel } from '../types';
import { generateId, getTodayDateString } from '../utils/uuid';

export class AssignmentService {
  static async getAssignments(): Promise<Assignment[]> {
    const db = await getDatabase();
    const rows = await db.getAll<Assignment>('SELECT * FROM assignments ORDER BY due_date ASC');
    return rows.map((r) => ({
      ...r,
      is_completed: Boolean(r.is_completed),
    }));
  }

  static async getGroupedAssignments(todayStr: string = getTodayDateString()): Promise<{
    overdue: Assignment[];
    dueToday: Assignment[];
    upcoming: Assignment[];
    completed: Assignment[];
  }> {
    const all = await this.getAssignments();
    const overdue: Assignment[] = [];
    const dueToday: Assignment[] = [];
    const upcoming: Assignment[] = [];
    const completed: Assignment[] = [];

    all.forEach((a) => {
      if (a.is_completed) {
        completed.push(a);
      } else if (a.due_date < todayStr) {
        overdue.push(a);
      } else if (a.due_date === todayStr) {
        dueToday.push(a);
      } else {
        upcoming.push(a);
      }
    });

    return { overdue, dueToday, upcoming, completed };
  }

  static async createAssignment(data: {
    title: string;
    subject: string;
    due_date: string;
    priority?: PriorityLevel;
    notes?: string;
  }): Promise<Assignment> {
    const db = await getDatabase();
    const id = generateId();
    const now = new Date().toISOString();
    const priority = data.priority || 'medium';

    await db.run(
      `INSERT INTO assignments (id, title, subject, due_date, priority, is_completed, notes, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [id, data.title, data.subject, data.due_date, priority, data.notes || null, now]
    );

    return {
      id,
      title: data.title,
      subject: data.subject,
      due_date: data.due_date,
      priority,
      is_completed: false,
      completed_at: null,
      notes: data.notes || null,
      created_at: now,
    };
  }

  static async toggleAssignmentCompletion(id: string): Promise<boolean> {
    const db = await getDatabase();
    const existing = await db.getFirst<Assignment>('SELECT * FROM assignments WHERE id = ?', [id]);
    if (!existing) return false;

    const newCompleted = !existing.is_completed;
    const completedAt = newCompleted ? new Date().toISOString() : null;

    await db.run(
      'UPDATE assignments SET is_completed = ?, completed_at = ? WHERE id = ?',
      [newCompleted ? 1 : 0, completedAt, id]
    );

    return newCompleted;
  }

  static async deleteAssignment(id: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM assignments WHERE id = ?', [id]);
  }
}
