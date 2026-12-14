import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CREATE_TABLES_SQL } from './schema';
import { seedInitialData } from './seed';

export interface DatabaseService {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: any[]): Promise<any>;
  getAll<T = any>(sql: string, params?: any[]): Promise<T[]>;
  getFirst<T = any>(sql: string, params?: any[]): Promise<T | null>;
}

// In-memory / AsyncStorage fallback store for Web / testing environments
class WebStorageDatabase implements DatabaseService {
  private tables: Record<string, any[]> = {};
  private initialized = false;

  async init() {
    if (this.initialized) return;
    try {
      const stored = await AsyncStorage.getItem('@life_os_web_db');
      if (stored) {
        this.tables = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Could not load web db from AsyncStorage:', e);
    }
    this.initialized = true;
  }

  private async persist() {
    try {
      await AsyncStorage.setItem('@life_os_web_db', JSON.stringify(this.tables));
    } catch (e) {
      console.warn('Could not persist web db:', e);
    }
  }

  async exec(sql: string): Promise<void> {
    await this.init();
    // For CREATE TABLE statements, ensure table exists in this.tables
    const tableMatches = sql.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-zA-Z0-9_]+)/gi);
    for (const match of tableMatches) {
      const tableName = match[1];
      if (!this.tables[tableName]) {
        this.tables[tableName] = [];
      }
    }
    await this.persist();
  }

  async run(sql: string, params: any[] = []): Promise<any> {
    await this.init();
    const cleanSql = sql.trim();

    // Handle INSERT INTO
    const insertMatch = cleanSql.match(/^INSERT (?:OR REPLACE )?INTO\s+([a-zA-Z0-9_]+)\s*\(([^)]+)\)\s*VALUES/i);
    if (insertMatch) {
      const tableName = insertMatch[1];
      const cols = insertMatch[2].split(',').map((c) => c.trim());
      if (!this.tables[tableName]) this.tables[tableName] = [];

      // May have multiple value tuples, e.g. VALUES (?, ?), (?, ?)
      const valuesPart = cleanSql.substring(cleanSql.toUpperCase().indexOf('VALUES') + 6).trim();
      const tuples = valuesPart.split(/\),\s*\(/).map((t) => t.replace(/^\(/, '').replace(/\)$/, ''));

      let paramIdx = 0;
      for (const tuple of tuples) {
        const row: Record<string, any> = {};
        for (const col of cols) {
          row[col] = params[paramIdx++];
        }

        // Check if row with same ID exists
        if (row.id) {
          const existingIdx = this.tables[tableName].findIndex((r) => r.id === row.id);
          if (existingIdx >= 0) {
            this.tables[tableName][existingIdx] = { ...this.tables[tableName][existingIdx], ...row };
          } else {
            this.tables[tableName].push(row);
          }
        } else if (tableName === 'task_completions') {
          // unique(task_id, date)
          const existingIdx = this.tables[tableName].findIndex((r) => r.task_id === row.task_id && r.date === row.date);
          if (existingIdx >= 0) {
            this.tables[tableName][existingIdx] = { ...this.tables[tableName][existingIdx], ...row };
          } else {
            this.tables[tableName].push(row);
          }
        } else {
          this.tables[tableName].push(row);
        }
      }
      await this.persist();
      return { changes: tuples.length };
    }

    // Handle UPDATE
    const updateMatch = cleanSql.match(/^UPDATE\s+([a-zA-Z0-9_]+)\s+SET\s+(.+?)(?:\s+WHERE\s+(.+))?$/i);
    if (updateMatch) {
      const tableName = updateMatch[1];
      const setClause = updateMatch[2];
      const whereClause = updateMatch[3];
      const table = this.tables[tableName] || [];

      // Parse SET fields
      const setFields = setClause.split(',').map((s) => s.trim().split('=')[0].trim());
      const numSet = setFields.length;
      const setValues = params.slice(0, numSet);
      const whereValues = params.slice(numSet);

      let changes = 0;
      for (let i = 0; i < table.length; i++) {
        let matches = true;
        if (whereClause) {
          if (whereClause.includes('id = ?')) {
            matches = table[i].id === whereValues[0];
          } else if (whereClause.includes('task_id = ? AND date = ?')) {
            matches = table[i].task_id === whereValues[0] && table[i].date === whereValues[1];
          }
        }
        if (matches) {
          setFields.forEach((f, idx) => {
            table[i][f] = setValues[idx];
          });
          changes++;
        }
      }
      await this.persist();
      return { changes };
    }

    // Handle DELETE
    const deleteMatch = cleanSql.match(/^DELETE FROM\s+([a-zA-Z0-9_]+)(?:\s+WHERE\s+(.+))?$/i);
    if (deleteMatch) {
      const tableName = deleteMatch[1];
      const whereClause = deleteMatch[2];
      if (!this.tables[tableName]) return { changes: 0 };

      if (!whereClause) {
        const count = this.tables[tableName].length;
        this.tables[tableName] = [];
        await this.persist();
        return { changes: count };
      }

      const initialLen = this.tables[tableName].length;
      if (whereClause.includes('id = ?')) {
        const idVal = params[0];
        this.tables[tableName] = this.tables[tableName].filter((r) => r.id !== idVal);
      } else if (whereClause.includes('task_id = ? AND date = ?')) {
        this.tables[tableName] = this.tables[tableName].filter(
          (r) => !(r.task_id === params[0] && r.date === params[1])
        );
      } else if (whereClause.includes('category_id = ?')) {
        this.tables[tableName] = this.tables[tableName].filter((r) => r.category_id !== params[0]);
      } else if (whereClause.includes('template_id = ?')) {
        this.tables[tableName] = this.tables[tableName].filter((r) => r.template_id !== params[0]);
      }
      const changes = initialLen - this.tables[tableName].length;
      await this.persist();
      return { changes };
    }

    return { changes: 0 };
  }

  async getAll<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    await this.init();
    const cleanSql = sql.trim();

    // Query categories
    if (cleanSql.includes('FROM categories')) {
      let rows = [...(this.tables.categories || [])];
      rows.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      return rows as T[];
    }

    // Query subcategories
    if (cleanSql.includes('FROM subcategories')) {
      let rows = [...(this.tables.subcategories || [])];
      if (params.length > 0) {
        rows = rows.filter((r) => r.category_id === params[0]);
      }
      rows.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      return rows as T[];
    }

    // Query tasks with joins or schedules
    if (cleanSql.includes('FROM tasks')) {
      let rows = [...(this.tables.tasks || [])];
      const schedules = this.tables.task_schedules || [];

      if (cleanSql.includes('WHERE t.is_archived = 0') || cleanSql.includes('is_archived = 0')) {
        rows = rows.filter((r) => !r.is_archived);
      }

      if (cleanSql.includes('category_id = ?')) {
        rows = rows.filter((r) => r.category_id === params[0]);
      }

      // Join schedules
      rows = rows.map((task) => {
        const sched = schedules.find((s) => s.task_id === task.id);
        return {
          ...task,
          schedule_id: sched?.id,
          frequency_type: sched?.frequency_type || 'daily',
          days_of_week: sched?.days_of_week || '[0,1,2,3,4,5,6]',
          time_of_day: sched?.time_of_day || 'anytime',
        };
      });

      rows.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      return rows as T[];
    }

    // Query task_completions
    if (cleanSql.includes('FROM task_completions')) {
      let rows = [...(this.tables.task_completions || [])];
      if (cleanSql.includes('date = ?')) {
        rows = rows.filter((r) => r.date === params[0]);
      } else if (cleanSql.includes('date >= ? AND date <= ?')) {
        rows = rows.filter((r) => r.date >= params[0] && r.date <= params[1]);
      }
      return rows as T[];
    }

    // Query daily_metrics
    if (cleanSql.includes('FROM daily_metrics')) {
      let rows = [...(this.tables.daily_metrics || [])];
      if (cleanSql.includes('date = ?')) {
        rows = rows.filter((r) => r.date === params[0]);
      }
      return rows as T[];
    }

    // Query body_weight_logs
    if (cleanSql.includes('FROM body_weight_logs')) {
      let rows = [...(this.tables.body_weight_logs || [])];
      rows.sort((a, b) => b.date.localeCompare(a.date));
      return rows as T[];
    }

    // Query exercises
    if (cleanSql.includes('FROM exercises')) {
      let rows = [...(this.tables.exercises || [])];
      rows.sort((a, b) => a.name.localeCompare(b.name));
      return rows as T[];
    }

    // Query workout_templates
    if (cleanSql.includes('FROM workout_templates')) {
      let rows = [...(this.tables.workout_templates || [])];
      if (cleanSql.includes('day_of_week = ?')) {
        rows = rows.filter((r) => r.day_of_week === params[0]);
      }
      return rows as T[];
    }

    // Query template_exercises
    if (cleanSql.includes('FROM template_exercises')) {
      let rows = [...(this.tables.template_exercises || [])];
      const exercises = this.tables.exercises || [];
      if (params.length > 0) {
        rows = rows.filter((r) => r.template_id === params[0]);
      }
      rows = rows.map((te) => {
        const ex = exercises.find((e) => e.id === te.exercise_id);
        return {
          ...te,
          exercise_name: ex?.name || 'Exercise',
          category: ex?.category || 'General',
        };
      });
      rows.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      return rows as T[];
    }

    // Query workout_logs
    if (cleanSql.includes('FROM workout_logs')) {
      let rows = [...(this.tables.workout_logs || [])];
      rows.sort((a, b) => b.date.localeCompare(a.date));
      return rows as T[];
    }

    // Query exercise_logs
    if (cleanSql.includes('FROM exercise_logs')) {
      let rows = [...(this.tables.exercise_logs || [])];
      if (cleanSql.includes('workout_log_id = ?')) {
        rows = rows.filter((r) => r.workout_log_id === params[0]);
      }
      return rows as T[];
    }

    // Query study_sessions
    if (cleanSql.includes('FROM study_sessions')) {
      let rows = [...(this.tables.study_sessions || [])];
      if (cleanSql.includes('category_type = ?')) {
        rows = rows.filter((r) => r.category_type === params[0]);
      }
      rows.sort((a, b) => b.date.localeCompare(a.date));
      return rows as T[];
    }

    // Query assignments
    if (cleanSql.includes('FROM assignments')) {
      let rows = [...(this.tables.assignments || [])];
      rows.sort((a, b) => a.due_date.localeCompare(b.due_date));
      return rows as T[];
    }

    // Query internship_applications
    if (cleanSql.includes('FROM internship_applications')) {
      let rows = [...(this.tables.internship_applications || [])];
      rows.sort((a, b) => b.applied_date.localeCompare(a.applied_date));
      return rows as T[];
    }

    // Generic fallback for any other table
    const fromMatch = cleanSql.match(/FROM\s+([a-zA-Z0-9_]+)/i);
    if (fromMatch && this.tables[fromMatch[1]]) {
      return [...this.tables[fromMatch[1]]] as T[];
    }

    return [];
  }

  async getFirst<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    const rows = await this.getAll<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }
}

// Native SQLite Database adapter using expo-sqlite
class NativeSQLiteDatabase implements DatabaseService {
  private db: any = null;

  async init(sqliteModule: any) {
    if (!this.db) {
      this.db = await sqliteModule.openDatabaseAsync('life_os.db');
      await this.db.execAsync('PRAGMA foreign_keys = ON;');
      await this.db.execAsync(CREATE_TABLES_SQL);
    }
  }

  async exec(sql: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.execAsync(sql);
  }

  async run(sql: string, params: any[] = []): Promise<any> {
    if (!this.db) throw new Error('Database not initialized');
    return await this.db.runAsync(sql, params);
  }

  async getAll<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    if (!this.db) throw new Error('Database not initialized');
    return await this.db.getAllAsync(sql, params);
  }

  async getFirst<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    if (!this.db) throw new Error('Database not initialized');
    return await this.db.getFirstAsync(sql, params);
  }
}

let dbInstance: DatabaseService | null = null;
let initPromise: Promise<DatabaseService> | null = null;

export async function getDatabase(): Promise<DatabaseService> {
  if (dbInstance) return dbInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    let service: DatabaseService;

    if (Platform.OS !== 'web') {
      try {
        const SQLite = await import('expo-sqlite');
        const nativeDb = new NativeSQLiteDatabase();
        await nativeDb.init(SQLite);
        service = nativeDb;
      } catch (err) {
        console.warn('Native SQLite init failed, falling back to WebStorageDatabase:', err);
        const webDb = new WebStorageDatabase();
        await webDb.exec(CREATE_TABLES_SQL);
        service = webDb;
      }
    } else {
      const webDb = new WebStorageDatabase();
      await webDb.exec(CREATE_TABLES_SQL);
      service = webDb;
    }

    await seedInitialData(service);
    dbInstance = service;
    return service;
  })();

  return initPromise;
}
