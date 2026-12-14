import { getDatabase } from '../db/database';
import { InternshipApplication, ApplicationStatus } from '../types';
import { generateId, getTodayDateString } from '../utils/uuid';

export class CareerService {
  static async getApplications(): Promise<InternshipApplication[]> {
    const db = await getDatabase();
    return await db.getAll<InternshipApplication>(
      'SELECT * FROM internship_applications ORDER BY applied_date DESC, created_at DESC'
    );
  }

  static async createApplication(data: {
    company: string;
    role: string;
    applied_date?: string;
    status?: ApplicationStatus;
    follow_up_date?: string | null;
    link?: string | null;
    notes?: string | null;
  }): Promise<InternshipApplication> {
    const db = await getDatabase();
    const id = generateId();
    const applied_date = data.applied_date || getTodayDateString();
    const status = data.status || 'applied';
    const now = new Date().toISOString();

    await db.run(
      `INSERT INTO internship_applications (id, company, role, applied_date, status, follow_up_date, link, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.company,
        data.role,
        applied_date,
        status,
        data.follow_up_date || null,
        data.link || null,
        data.notes || null,
        now,
      ]
    );

    return {
      id,
      company: data.company,
      role: data.role,
      applied_date,
      status,
      follow_up_date: data.follow_up_date || null,
      link: data.link || null,
      notes: data.notes || null,
      created_at: now,
    };
  }

  static async updateApplicationStatus(id: string, status: ApplicationStatus): Promise<void> {
    const db = await getDatabase();
    await db.run('UPDATE internship_applications SET status = ? WHERE id = ?', [status, id]);
  }

  static async deleteApplication(id: string): Promise<void> {
    const db = await getDatabase();
    await db.run('DELETE FROM internship_applications WHERE id = ?', [id]);
  }

  static async getPipelineCounts(): Promise<Record<ApplicationStatus, number>> {
    const all = await this.getApplications();
    const counts: Record<ApplicationStatus, number> = {
      applied: 0,
      screening: 0,
      technical: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    all.forEach((app) => {
      if (counts[app.status] !== undefined) {
        counts[app.status]++;
      }
    });
    return counts;
  }
}
