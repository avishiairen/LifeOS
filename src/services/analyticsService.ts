import { getDatabase } from '../db/database';
import {
  OverallConsistency,
  CategoryConsistency,
  DayHeatmapData,
  WeeklyReviewStats,
  TaskCompletion,
} from '../types';
import { getTodayDateString, getDayOfWeek } from '../utils/uuid';
import { TaskService } from './taskService';

export class AnalyticsService {
  // Check if a task was scheduled on a given day of the week
  private static isTaskScheduledOnDay(task: any, dayOfWeek: number): boolean {
    if (!task.show_on_today) return false;
    if (!task.schedule) return true;

    const { frequency_type, days_of_week } = task.schedule;
    if (frequency_type === 'daily') return true;
    if (frequency_type === 'weekdays') return dayOfWeek >= 1 && dayOfWeek <= 5;
    if (frequency_type === 'specific_days' || frequency_type === 'custom') {
      return days_of_week.includes(dayOfWeek);
    }
    return true;
  }

  // Calculate stats for a single date string (YYYY-MM-DD)
  static async getDailyStats(dateStr: string = getTodayDateString()): Promise<{
    scheduledCount: number;
    completedCount: number;
    rate: number; // 0 - 100
  }> {
    const tasks = await TaskService.getTasks();
    const db = await getDatabase();
    const dayOfWeek = getDayOfWeek(dateStr);

    const scheduledTasks = tasks.filter((t) => this.isTaskScheduledOnDay(t, dayOfWeek));
    const scheduledTaskIds = new Set(scheduledTasks.map((t) => t.id));

    const completions = await db.getAll<TaskCompletion>(
      'SELECT * FROM task_completions WHERE date = ? AND status = "completed"',
      [dateStr]
    );

    // Only count completions for tasks that were scheduled
    const validCompletions = completions.filter((c) => scheduledTaskIds.has(c.task_id));

    const scheduledCount = scheduledTasks.length;
    const completedCount = validCompletions.length;
    const rate = scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;

    return { scheduledCount, completedCount, rate };
  }

  // Calculate consistency across a date range [startDate, endDate]
  static async getRangeConsistency(startDate: string, endDate: string): Promise<{
    totalScheduled: number;
    totalCompleted: number;
    rate: number;
    dayByDay: { date: string; scheduled: number; completed: number; rate: number }[];
  }> {
    const tasks = await TaskService.getTasks();
    const db = await getDatabase();

    const completions = await db.getAll<TaskCompletion>(
      'SELECT * FROM task_completions WHERE date >= ? AND date <= ? AND status = "completed"',
      [startDate, endDate]
    );

    const completionMap = new Map<string, Set<string>>(); // date -> Set<taskId>
    completions.forEach((c) => {
      if (!completionMap.has(c.date)) {
        completionMap.set(c.date, new Set());
      }
      completionMap.get(c.date)!.add(c.task_id);
    });

    let totalScheduled = 0;
    let totalCompleted = 0;
    const dayByDay: { date: string; scheduled: number; completed: number; rate: number }[] = [];

    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T00:00:00');

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dStr = `${year}-${month}-${day}`;
      const dow = d.getDay();

      const scheduled = tasks.filter((t) => this.isTaskScheduledOnDay(t, dow));
      const scheduledIds = new Set(scheduled.map((t) => t.id));
      const compSet = completionMap.get(dStr) || new Set();

      let compCount = 0;
      compSet.forEach((tId) => {
        if (scheduledIds.has(tId)) compCount++;
      });

      const rate = scheduled.length > 0 ? Math.round((compCount / scheduled.length) * 100) : 0;
      totalScheduled += scheduled.length;
      totalCompleted += compCount;

      dayByDay.push({ date: dStr, scheduled: scheduled.length, completed: compCount, rate });
    }

    const rate = totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;
    return { totalScheduled, totalCompleted, rate, dayByDay };
  }

  // Calculate streaks and consistency
  static async getOverallConsistency(todayStr: string = getTodayDateString()): Promise<OverallConsistency> {
    const todayStats = await this.getDailyStats(todayStr);

    // Past 7 days (Weekly)
    const today = new Date(todayStr + 'T00:00:00');
    const past7Date = new Date(today);
    past7Date.setDate(past7Date.getDate() - 6);
    const past7Str = past7Date.toISOString().split('T')[0];
    const weekly = await this.getRangeConsistency(past7Str, todayStr);

    // Past 30 days (Monthly)
    const past30Date = new Date(today);
    past30Date.setDate(past30Date.getDate() - 29);
    const past30Str = past30Date.toISOString().split('T')[0];
    const monthly = await this.getRangeConsistency(past30Str, todayStr);

    // Calculate streaks by examining consecutive days up to today
    // Check past 90 days for streaks
    const past90Date = new Date(today);
    past90Date.setDate(past90Date.getDate() - 89);
    const past90Str = past90Date.toISOString().split('T')[0];
    const streakRange = await this.getRangeConsistency(past90Str, todayStr);

    let current_streak = 0;
    let longest_streak = 0;
    let temp_streak = 0;

    // Check backwards from today for current streak
    const daysDesc = [...streakRange.dayByDay].reverse();
    for (const day of daysDesc) {
      if (day.scheduled === 0) continue; // Skip days with no scheduled tasks
      if (day.rate >= 60) {
        current_streak++;
      } else {
        break;
      }
    }

    // Forward check for longest streak
    for (const day of streakRange.dayByDay) {
      if (day.scheduled === 0) continue;
      if (day.rate >= 60) {
        temp_streak++;
        if (temp_streak > longest_streak) longest_streak = temp_streak;
      } else {
        temp_streak = 0;
      }
    }

    return {
      daily_rate: todayStats.rate,
      weekly_rate: weekly.rate,
      monthly_rate: monthly.rate,
      current_streak,
      longest_streak: Math.max(longest_streak, current_streak),
    };
  }

  // Category consistency breakdown for a 14-day window
  static async getCategoryConsistency(daysBack: number = 14): Promise<CategoryConsistency[]> {
    const categories = await TaskService.getCategories();
    const tasks = await TaskService.getTasks();
    const db = await getDatabase();

    const today = new Date();
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - (daysBack - 1));
    const startDate = startDateObj.toISOString().split('T')[0];
    const endDate = today.toISOString().split('T')[0];

    const completions = await db.getAll<TaskCompletion>(
      'SELECT * FROM task_completions WHERE date >= ? AND date <= ? AND status = "completed"',
      [startDate, endDate]
    );

    const compSetByDate = new Map<string, Set<string>>();
    completions.forEach((c) => {
      if (!compSetByDate.has(c.date)) compSetByDate.set(c.date, new Set());
      compSetByDate.get(c.date)!.add(c.task_id);
    });

    const result: CategoryConsistency[] = [];

    for (const cat of categories) {
      const catTasks = tasks.filter((t) => t.category_id === cat.id);
      let catScheduled = 0;
      let catCompleted = 0;

      for (let d = new Date(startDateObj); d <= today; d.setDate(d.getDate() + 1)) {
        const dStr = d.toISOString().split('T')[0];
        const dow = d.getDay();
        const scheduled = catTasks.filter((t) => this.isTaskScheduledOnDay(t, dow));
        const scheduledIds = new Set(scheduled.map((t) => t.id));
        const dayComps = compSetByDate.get(dStr) || new Set();

        catScheduled += scheduled.length;
        dayComps.forEach((tId) => {
          if (scheduledIds.has(tId)) catCompleted++;
        });
      }

      const rate = catScheduled > 0 ? Math.round((catCompleted / catScheduled) * 100) : 0;
      result.push({
        category_id: cat.id,
        category_name: cat.name,
        color: cat.color,
        icon: cat.icon,
        scheduled_count: catScheduled,
        completed_count: catCompleted,
        rate,
      });
    }

    return result;
  }

  // Calendar Heatmap: 28 days (4 weeks) grid
  static async getHeatmap(days: number = 28): Promise<DayHeatmapData[]> {
    const today = new Date();
    const startObj = new Date(today);
    startObj.setDate(startObj.getDate() - (days - 1));
    const startStr = startObj.toISOString().split('T')[0];
    const endStr = today.toISOString().split('T')[0];

    const range = await this.getRangeConsistency(startStr, endStr);

    return range.dayByDay.map((d) => {
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (d.rate >= 85) level = 4;
      else if (d.rate >= 65) level = 3;
      else if (d.rate >= 40) level = 2;
      else if (d.rate > 0) level = 1;
      return {
        date: d.date,
        scheduled_count: d.scheduled,
        completed_count: d.completed,
        rate: d.rate,
        level,
      };
    });
  }

  // Weekly Review: Current Week vs Previous Week with deterministic comparisons
  static async getWeeklyReview(dateStr: string = getTodayDateString()): Promise<WeeklyReviewStats> {
    const targetDate = new Date(dateStr + 'T00:00:00');
    const dayOfWeek = targetDate.getDay(); // 0 is Sun

    // Find current week Monday (or start of week)
    const currentWeekStart = new Date(targetDate);
    const diffToMonday = (dayOfWeek + 6) % 7;
    currentWeekStart.setDate(currentWeekStart.getDate() - diffToMonday);

    const currentWeekEnd = new Date(currentWeekStart);
    currentWeekEnd.setDate(currentWeekEnd.getDate() + 6);

    const prevWeekStart = new Date(currentWeekStart);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);

    const prevWeekEnd = new Date(currentWeekStart);
    prevWeekEnd.setDate(prevWeekEnd.getDate() - 1);

    const cwStartStr = currentWeekStart.toISOString().split('T')[0];
    const cwEndStr = currentWeekEnd.toISOString().split('T')[0];
    const pwStartStr = prevWeekStart.toISOString().split('T')[0];
    const pwEndStr = prevWeekEnd.toISOString().split('T')[0];

    const currentRange = await this.getRangeConsistency(cwStartStr, cwEndStr);
    const prevRange = await this.getRangeConsistency(pwStartStr, pwEndStr);
    const rateDelta = Math.round((currentRange.rate - prevRange.rate) * 10) / 10;

    const db = await getDatabase();

    // Workouts count
    const cwWorkouts = await db.getAll<any>(
      'SELECT id FROM workout_logs WHERE date >= ? AND date <= ? AND completed = 1',
      [cwStartStr, cwEndStr]
    );
    const pwWorkouts = await db.getAll<any>(
      'SELECT id FROM workout_logs WHERE date >= ? AND date <= ? AND completed = 1',
      [pwStartStr, pwEndStr]
    );

    // Study sessions
    const cwStudies = await db.getAll<any>(
      'SELECT * FROM study_sessions WHERE date >= ? AND date <= ?',
      [cwStartStr, cwEndStr]
    );
    const pwStudies = await db.getAll<any>(
      'SELECT * FROM study_sessions WHERE date >= ? AND date <= ?',
      [pwStartStr, pwEndStr]
    );

    let cwStudyMinutes = 0;
    let cwLeetcode = 0;
    let cwCp = 0;
    let cwProjectMinutes = 0;

    cwStudies.forEach((s) => {
      cwStudyMinutes += s.duration_minutes || 0;
      if (s.category_type === 'leetcode') cwLeetcode += s.problems_solved || 0;
      if (s.category_type === 'cp') cwCp += s.problems_solved || 0;
      if (s.category_type === 'project') cwProjectMinutes += s.duration_minutes || 0;
    });

    let pwStudyMinutes = 0;
    pwStudies.forEach((s) => (pwStudyMinutes += s.duration_minutes || 0));

    // Career applications
    const cwApplications = await db.getAll<any>(
      'SELECT id FROM internship_applications WHERE applied_date >= ? AND applied_date <= ?',
      [cwStartStr, cwEndStr]
    );

    // Completed assignments
    const cwAssignments = await db.getAll<any>(
      'SELECT id FROM assignments WHERE is_completed = 1 AND due_date >= ? AND due_date <= ?',
      [cwStartStr, cwEndStr]
    );

    // Body weight trend
    const weights = await db.getAll<any>(
      'SELECT weight, date FROM body_weight_logs WHERE date >= ? AND date <= ? ORDER BY date ASC',
      [cwStartStr, cwEndStr]
    );

    let start_weight: number | null = null;
    let end_weight: number | null = null;
    let weight_delta: number | null = null;

    if (weights.length > 0) {
      start_weight = weights[0].weight;
      end_weight = weights[weights.length - 1].weight;
      if (start_weight !== null && end_weight !== null) {
        weight_delta = Math.round((end_weight - start_weight) * 10) / 10;
      }
    }

    const categoryBreakdown = await this.getCategoryConsistency(7);

    return {
      week_start: cwStartStr,
      week_end: cwEndStr,
      overall_rate: currentRange.rate,
      prev_week_rate: prevRange.rate,
      rate_delta: rateDelta,
      workout_count: cwWorkouts.length,
      prev_workout_count: pwWorkouts.length,
      study_hours: Math.round((cwStudyMinutes / 60) * 10) / 10,
      prev_study_hours: Math.round((pwStudyMinutes / 60) * 10) / 10,
      leetcode_problems: cwLeetcode,
      cp_problems: cwCp,
      project_hours: Math.round((cwProjectMinutes / 60) * 10) / 10,
      internship_applications: cwApplications.length,
      assignments_completed: cwAssignments.length,
      weight_trend: {
        start_weight,
        end_weight,
        delta: weight_delta,
      },
      category_breakdown: categoryBreakdown,
    };
  }
}
