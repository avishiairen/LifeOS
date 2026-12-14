import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Category, Task, TaskCompletion, DailyMetric, BodyWeightLog } from '../types';
import { TaskService } from '../services/taskService';
import { MetricsService } from '../services/metricsService';
import { WorkoutService } from '../services/workoutService';
import { AnalyticsService } from '../services/analyticsService';
import { StudyService } from '../services/studyService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString, formatDateDisplay } from '../utils/uuid';
import { CompletionRing } from '../components/CompletionRing';
import { CategoryGroupCard } from '../components/CategoryGroupCard';
import { MoodEnergyBar } from '../components/MoodEnergyBar';
import { WeightModal } from '../components/WeightModal';
import { DailyNotesModal } from '../components/DailyNotesModal';

export const TodayScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();
  const { dayName, formattedDate } = formatDateDisplay(todayStr);

  const [categories, setCategories] = useState<Category[]>([]);
  const [tasksWithCompletions, setTasksWithCompletions] = useState<
    { task: Task; completion: TaskCompletion | null }[]
  >([]);
  const [dailyMetric, setDailyMetric] = useState<DailyMetric | null>(null);
  const [latestWeight, setLatestWeight] = useState<BodyWeightLog | null>(null);
  const [dailyRate, setDailyRate] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [studySummary, setStudySummary] = useState<{ totalMinutes: number; leetcodeSolved: number }>({
    totalMinutes: 0,
    leetcodeSolved: 0,
  });

  const [refreshing, setRefreshing] = useState(false);
  const [weightModalVisible, setWeightModalVisible] = useState(false);
  const [notesModalVisible, setNotesModalVisible] = useState(false);

  const loadData = async () => {
    try {
      const [cats, items, metric, weight, overall, study] = await Promise.all([
        TaskService.getCategories(),
        TaskService.getTodayTasks(todayStr),
        MetricsService.getMetricForDate(todayStr),
        WorkoutService.getLatestWeight(),
        AnalyticsService.getOverallConsistency(todayStr),
        StudyService.getTodayStudyMetrics(todayStr),
      ]);

      setCategories(cats);
      setTasksWithCompletions(items);
      setDailyMetric(metric);
      setLatestWeight(weight);
      setDailyRate(overall.daily_rate);
      setStreak(overall.current_streak);
      setStudySummary({
        totalMinutes: study.totalMinutes,
        leetcodeSolved: study.leetcodeSolved,
      });
    } catch (e) {
      console.error('Error loading TodayScreen data:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleToggleTask = async (taskId: string) => {
    const item = tasksWithCompletions.find((i) => i.task.id === taskId);
    const targetVal = item?.task.target_value || 1;

    // Optimistic UI update
    setTasksWithCompletions((prev) =>
      prev.map((i) => {
        if (i.task.id === taskId) {
          const isComp = i.completion !== null;
          return {
            ...i,
            completion: isComp
              ? null
              : {
                  id: 'temp',
                  task_id: taskId,
                  date: todayStr,
                  completed_at: new Date().toISOString(),
                  value: targetVal,
                  notes: null,
                  status: 'completed',
                },
          };
        }
        return i;
      })
    );

    await TaskService.toggleTaskCompletion(taskId, todayStr, targetVal);

    // Refresh overall percentage
    const stats = await AnalyticsService.getDailyStats(todayStr);
    setDailyRate(stats.rate);
  };

  const handleSelectMood = async (val: number) => {
    const updated = await MetricsService.saveMetric({ date: todayStr, mood: val });
    setDailyMetric(updated);
  };

  const handleSelectEnergy = async (val: number) => {
    const updated = await MetricsService.saveMetric({ date: todayStr, energy: val });
    setDailyMetric(updated);
  };

  const handleSaveNotes = async (notesText: string) => {
    const updated = await MetricsService.saveMetric({ date: todayStr, notes: notesText });
    setDailyMetric(updated);
  };

  const handleSaveWeight = async (weight: number, unit: 'kg' | 'lbs', notes?: string) => {
    const entry = await WorkoutService.logBodyWeight(weight, unit, notes, todayStr);
    setLatestWeight(entry);
    await loadData();
  };

  // Group tasks by category
  const tasksByCategory = categories.map((cat) => ({
    category: cat,
    items: tasksWithCompletions.filter((i) => i.task.category_id === cat.id),
  }));

  // Greeting
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12 ? 'GOOD MORNING' : currentHour < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        {/* Top Greeting Header */}
        <View style={styles.topHeader}>
          <View>
            <Text style={[styles.greetingText, { color: colors.accentLight }]}>{greeting}</Text>
            <Text style={[styles.dateText, { color: colors.textPrimary }]}>
              {dayName}, {formattedDate}
            </Text>
          </View>

          {/* Current Streak Badge */}
          <View style={[styles.streakBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="flame" size={16} color="#F59E0B" />
            <Text style={[styles.streakText, { color: colors.textPrimary }]}>{streak}d</Text>
          </View>
        </View>

        {/* Hero Progress Banner */}
        <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.heroTextCol}>
            <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>TODAY'S PROGRESS</Text>
            <Text style={[styles.heroPercent, { color: colors.textPrimary }]}>{dailyRate}%</Text>
            <Text style={[styles.heroSub, { color: colors.textMuted }]}>
              {tasksWithCompletions.filter((t) => t.completion !== null).length} of{' '}
              {tasksWithCompletions.length} scheduled actions completed
            </Text>
          </View>

          <CompletionRing percentage={dailyRate} size={84} strokeWidth={8} />
        </View>

        {/* Measurable Targets Quick Strip */}
        <View style={styles.targetsRow}>
          {/* LeetCode Quick Stat */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Studies')}
            style={[styles.targetCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.targetHeader}>
              <Ionicons name="code-slash" size={14} color="#3B82F6" />
              <Text style={[styles.targetLabel, { color: colors.textSecondary }]}>LEETCODE</Text>
            </View>
            <Text style={[styles.targetValue, { color: colors.textPrimary }]}>
              {studySummary.leetcodeSolved} <Text style={styles.targetUnit}>solved</Text>
            </Text>
          </TouchableOpacity>

          {/* Weight Quick Stat / Log Button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setWeightModalVisible(true)}
            style={[styles.targetCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.targetHeader}>
              <Ionicons name="speedometer-outline" size={14} color="#10B981" />
              <Text style={[styles.targetLabel, { color: colors.textSecondary }]}>WEIGHT</Text>
            </View>
            <Text style={[styles.targetValue, { color: colors.textPrimary }]}>
              {latestWeight ? `${latestWeight.weight}` : '--'}{' '}
              <Text style={styles.targetUnit}>{latestWeight?.unit || 'kg'}</Text>
            </Text>
          </TouchableOpacity>

          {/* Study Time Quick Stat */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Studies')}
            style={[styles.targetCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.targetHeader}>
              <Ionicons name="time-outline" size={14} color="#8B5CF6" />
              <Text style={[styles.targetLabel, { color: colors.textSecondary }]}>STUDY</Text>
            </View>
            <Text style={[styles.targetValue, { color: colors.textPrimary }]}>
              {studySummary.totalMinutes} <Text style={styles.targetUnit}>min</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Mood, Energy & Notes Tracker Bar */}
        <MoodEnergyBar
          mood={dailyMetric?.mood || null}
          energy={dailyMetric?.energy || null}
          hasNotes={Boolean(dailyMetric?.notes && dailyMetric.notes.length > 0)}
          onSelectMood={handleSelectMood}
          onSelectEnergy={handleSelectEnergy}
          onOpenNotes={() => setNotesModalVisible(true)}
        />

        {/* Category-Grouped Tasks Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>SCHEDULED ACTIONS</Text>
          <TouchableOpacity onPress={() => navigation.navigate('More', { screen: 'Categories' })}>
            <Text style={[styles.manageLink, { color: colors.accentLight }]}>Customize</Text>
          </TouchableOpacity>
        </View>

        {tasksByCategory.map(({ category, items }) => (
          <CategoryGroupCard
            key={category.id}
            category={category}
            tasksWithCompletions={items}
            onToggleTask={handleToggleTask}
            onLongPressTask={() => navigation.navigate('More', { screen: 'Categories' })}
          />
        ))}

        {tasksWithCompletions.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="checkbox-outline" size={36} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No actions scheduled for today</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Create tasks and customize their recurring schedule in the Category Manager.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Weight Modal */}
      <WeightModal
        visible={weightModalVisible}
        onClose={() => setWeightModalVisible(false)}
        onSave={handleSaveWeight}
        latestWeight={latestWeight?.weight}
      />

      {/* Daily Notes Modal */}
      <DailyNotesModal
        visible={notesModalVisible}
        onClose={() => setNotesModalVisible(false)}
        onSave={handleSaveNotes}
        initialNotes={dailyMetric?.notes}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  greetingText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  heroTextCol: {
    flex: 1,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  heroPercent: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -1,
  },
  heroSub: {
    fontSize: 12,
    marginTop: 4,
  },
  targetsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  targetCard: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  targetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  targetLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  targetValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  targetUnit: {
    fontSize: 11,
    fontWeight: '400',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  manageLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    padding: 30,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
