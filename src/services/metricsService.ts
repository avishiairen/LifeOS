import { getDatabase } from '../db/database';
import { DailyMetric } from '../types';
import { generateId, getTodayDateString } from '../utils/uuid';

export class MetricsService {
  static async getMetricForDate(dateStr: string = getTodayDateString()): Promise<DailyMetric | null> {
    const db = await getDatabase();
    return await db.getFirst<DailyMetric>(
      'SELECT * FROM daily_metrics WHERE date = ?',
      [dateStr]
    );
  }

  static async saveMetric(data: {
    date?: string;
    mood?: number | null;
    energy?: number | null;
    notes?: string | null;
  }): Promise<DailyMetric> {
    const db = await getDatabase();
    const date = data.date || getTodayDateString();
    const now = new Date().toISOString();

    const existing = await this.getMetricForDate(date);
    if (existing) {
      const mood = data.mood !== undefined ? data.mood : existing.mood;
      const energy = data.energy !== undefined ? data.energy : existing.energy;
      const notes = data.notes !== undefined ? data.notes : existing.notes;

      await db.run(
        'UPDATE daily_metrics SET mood = ?, energy = ?, notes = ?, updated_at = ? WHERE date = ?',
        [mood, energy, notes, now, date]
      );
      return {
        id: existing.id,
        date,
        mood,
        energy,
        notes,
        created_at: existing.created_at,
        updated_at: now,
      };
    } else {
      const id = generateId();
      await db.run(
        'INSERT INTO daily_metrics (id, date, mood, energy, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, date, data.mood || null, data.energy || null, data.notes || null, now, now]
      );
      return {
        id,
        date,
        mood: data.mood || null,
        energy: data.energy || null,
        notes: data.notes || null,
        created_at: now,
        updated_at: now,
      };
    }
  }
}
