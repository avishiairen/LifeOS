import { getDatabase } from '../db/database';
import { StudySession, StudyType, LeetCodeDifficulty } from '../types';
import { generateId, getTodayDateString } from '../utils/uuid';

export class StudyService {
  static async logStudySession(data: {
    subcategory_id?: string | null;
    category_type: StudyType;
    date?: string;
    topic: string;
    duration_minutes: number;
    problems_solved?: number;
    difficulty?: LeetCodeDifficulty | null;
    link?: string | null;
    notes?: string | null;
  }): Promise<StudySession> {
    const db = await getDatabase();
    const id = generateId();
    const date = data.date || getTodayDateString();
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO study_sessions (id, subcategory_id, category_type, date, topic, duration_minutes, problems_solved, difficulty, link, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.subcategory_id || null,
        data.category_type,
        date,
        data.topic,
        data.duration_minutes || 0,
        data.problems_solved || 0,
        data.difficulty || null,
        data.link || null,
        data.notes || null,
        now,
      ]
    );

    return {
      id,
      subcategory_id: data.subcategory_id || null,
      category_type: data.category_type,
      date,
      topic: data.topic,
      duration_minutes: data.duration_minutes || 0,
      problems_solved: data.problems_solved || 0,
      difficulty: data.difficulty || null,
      link: data.link || null,
      notes: data.notes || null,
      created_at: now,
    };
  }

  static async getStudySessions(categoryType?: StudyType, limit: number = 30): Promise<StudySession[]> {
    const db = await getDatabase();
    let sql = 'SELECT * FROM study_sessions';
    const params: any[] = [];
    if (categoryType) {
      sql += ' WHERE category_type = ?';
      params.push(categoryType);
    }
    sql += ' ORDER BY date DESC, created_at DESC LIMIT ?';
    params.push(limit);

    return await db.getAll<StudySession>(sql, params);
  }

  static async getTodayStudyMetrics(dateStr: string = getTodayDateString()): Promise<{
    totalMinutes: number;
    leetcodeSolved: number;
    cpSolved: number;
    projectMinutes: number;
  }> {
    const db = await getDatabase();
    const rows = await db.getAll<StudySession>(
      'SELECT * FROM study_sessions WHERE date = ?',
      [dateStr]
    );

    let totalMinutes = 0;
    let leetcodeSolved = 0;
    let cpSolved = 0;
    let projectMinutes = 0;

    rows.forEach((s) => {
      totalMinutes += s.duration_minutes || 0;
      if (s.category_type === 'leetcode') {
        leetcodeSolved += s.problems_solved || 0;
      } else if (s.category_type === 'cp') {
        cpSolved += s.problems_solved || 0;
      } else if (s.category_type === 'project') {
        projectMinutes += s.duration_minutes || 0;
      }
    });

    return { totalMinutes, leetcodeSolved, cpSolved, projectMinutes };
  }
}
