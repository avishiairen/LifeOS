import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import {
  OverallConsistency,
  CategoryConsistency,
  DayHeatmapData,
  BodyWeightLog,
} from '../types';
import { AnalyticsService } from '../services/analyticsService';
import { WorkoutService } from '../services/workoutService';
import { StudyService } from '../services/studyService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString } from '../utils/uuid';
import { HeatmapGrid } from '../components/HeatmapGrid';

export const ProgressScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();

  const [overall, setOverall] = useState<OverallConsistency>({
    daily_rate: 0,
    weekly_rate: 0,
    monthly_rate: 0,
    current_streak: 0,
    longest_streak: 0,
  });
  const [categories, setCategories] = useState<CategoryConsistency[]>([]);
  const [heatmap, setHeatmap] = useState<DayHeatmapData[]>([]);
  const [weightLogs, setWeightLogs] = useState<BodyWeightLog[]>([]);
  const [prCount, setPrCount] = useState<number>(0);
  const [studyTotals, setStudyTotals] = useState({
    totalHours: 0,
    leetcodeSolved: 0,
    cpSolved: 0,
  });

  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const [ov, catCons, heat, weights, prs, studySessions] = await Promise.all([
        AnalyticsService.getOverallConsistency(todayStr),
        AnalyticsService.getCategoryConsistency(14),
        AnalyticsService.getHeatmap(28),
        WorkoutService.getWeightLogs(14),
        WorkoutService.getPersonalRecords(),
        StudyService.getStudySessions(undefined, 100),
      ]);

      setOverall(ov);
      setCategories(catCons);
      setHeatmap(heat);
      setWeightLogs(weights);
      setPrCount(prs.length);

      let minutes = 0;
      let lc = 0;
      let cp = 0;
      studySessions.forEach((s) => {
        minutes += s.duration_minutes || 0;
        if (s.category_type === 'leetcode') lc += s.problems_solved || 0;
        if (s.category_type === 'cp') cp += s.problems_solved || 0;
      });
      setStudyTotals({
        totalHours: Math.round((minutes / 60) * 10) / 10,
        leetcodeSolved: lc,
        cpSolved: cp,
      });
    } catch (e) {
      console.error('Error loading analytics:', e);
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

  // Calculate weight delta
  let weightDelta: number | null = null;
  if (weightLogs.length >= 2) {
    const latest = weightLogs[0].weight;
    const oldest = weightLogs[weightLogs.length - 1].weight;
    weightDelta = Math.round((latest - oldest) * 10) / 10;
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>SYSTEM ANALYTICS</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Progress & Trends</Text>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate('More', { screen: 'WeeklyReview' })}
          style={[styles.reviewBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="calendar-outline" size={14} color={colors.accentLight} />
          <Text style={[styles.reviewBtnText, { color: colors.accentLight }]}>Weekly Review</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
      >
        {/* A. OVERALL CONSISTENCY METRICS */}
        <View style={styles.consistencyRow}>
          <View style={[styles.consistencyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>DAILY</Text>
            <Text style={[styles.metricVal, { color: colors.textPrimary }]}>{overall.daily_rate}%</Text>
            <Text style={[styles.metricSub, { color: colors.textSecondary }]}>Today</Text>
          </View>

          <View style={[styles.consistencyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>WEEKLY</Text>
            <Text style={[styles.metricVal, { color: colors.accentLight }]}>{overall.weekly_rate}%</Text>
            <Text style={[styles.metricSub, { color: colors.textSecondary }]}>7-Day Rate</Text>
          </View>

          <View style={[styles.consistencyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>MONTHLY</Text>
            <Text style={[styles.metricVal, { color: '#10B981' }]}>{overall.monthly_rate}%</Text>
            <Text style={[styles.metricSub, { color: colors.textSecondary }]}>30-Day Rate</Text>
          </View>
        </View>

        {/* Streaks Banner */}
        <View style={[styles.streakBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.streakCol}>
            <View style={styles.streakTitleRow}>
              <Ionicons name="flame" size={16} color="#F59E0B" />
              <Text style={[styles.streakBannerTitle, { color: colors.textPrimary }]}>Current Streak</Text>
            </View>
            <Text style={[styles.streakBannerVal, { color: colors.textPrimary }]}>
              {overall.current_streak} <Text style={styles.daysUnit}>consecutive days</Text>
            </Text>
          </View>

          <View style={[styles.streakDivider, { backgroundColor: colors.borderSubtle }]} />

          <View style={styles.streakCol}>
            <View style={styles.streakTitleRow}>
              <Ionicons name="ribbon-outline" size={16} color={colors.accentLight} />
              <Text style={[styles.streakBannerTitle, { color: colors.textPrimary }]}>Longest Streak</Text>
            </View>
            <Text style={[styles.streakBannerVal, { color: colors.textPrimary }]}>
              {overall.longest_streak} <Text style={styles.daysUnit}>consecutive days</Text>
            </Text>
          </View>
        </View>

        {/* D. CALENDAR HEATMAP */}
        <HeatmapGrid data={heatmap} />

        {/* 10. HABITS VS OUTCOMES SEPARATION */}
        {/* SECTION 1: HABITS & ACTIONS (What You Did) */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.accentLight} />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              HABITS & ACTIONS (WHAT YOU DID)
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
            Consistency across all dynamic categories (past 14 days)
          </Text>
        </View>

        {/* B. Category Breakdown Cards */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {categories.map((cat, idx) => (
            <View
              key={cat.category_id}
              style={[
                styles.catRow,
                idx < categories.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
              ]}
            >
              <View style={styles.catInfo}>
                <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                <Text style={[styles.catName, { color: colors.textPrimary }]}>{cat.category_name}</Text>
              </View>

              <View style={styles.catStats}>
                <Text style={[styles.catCount, { color: colors.textMuted }]}>
                  {cat.completed_count}/{cat.scheduled_count}
                </Text>
                <Text style={[styles.catRate, { color: cat.rate >= 70 ? colors.success : colors.textPrimary }]}>
                  {cat.rate}%
                </Text>
              </View>

              {/* Mini progress bar */}
              <View style={[styles.catBarTrack, { backgroundColor: colors.borderSubtle }]}>
                <View
                  style={[
                    styles.catBarFill,
                    { width: `${cat.rate}%`, backgroundColor: cat.color },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>

        {/* SECTION 2: OUTCOMES & PROGRESSION (What Changed Over Time) */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="trending-up-outline" size={16} color="#10B981" />
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              OUTCOMES & IMPACT (WHAT CHANGED)
            </Text>
          </View>
          <Text style={[styles.sectionSubtitle, { color: colors.textMuted }]}>
            Measurable results, strength progression & study capital
          </Text>
        </View>

        {/* Outcome Cards Grid */}
        <View style={styles.outcomesGrid}>
          {/* Body Weight Outcome */}
          <View style={[styles.outcomeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.outcomeTop}>
              <Ionicons name="speedometer-outline" size={16} color="#10B981" />
              <Text style={[styles.outcomeLabel, { color: colors.textSecondary }]}>BODY WEIGHT</Text>
            </View>
            <Text style={[styles.outcomeMainVal, { color: colors.textPrimary }]}>
              {weightLogs[0] ? `${weightLogs[0].weight} ${weightLogs[0].unit}` : 'N/A'}
            </Text>
            <Text style={[styles.outcomeDelta, { color: weightDelta !== null ? colors.accentLight : colors.textMuted }]}>
              {weightDelta !== null ? `${weightDelta > 0 ? '+' : ''}${weightDelta} kg in 14d` : 'Baseline set'}
            </Text>
          </View>

          {/* Strength Progression / PRs */}
          <View style={[styles.outcomeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.outcomeTop}>
              <Ionicons name="trophy-outline" size={16} color="#F59E0B" />
              <Text style={[styles.outcomeLabel, { color: colors.textSecondary }]}>PERSONAL RECORDS</Text>
            </View>
            <Text style={[styles.outcomeMainVal, { color: colors.textPrimary }]}>{prCount}</Text>
            <Text style={[styles.outcomeDelta, { color: colors.textSecondary }]}>Lifts with tracked PRs</Text>
          </View>

          {/* LeetCode Capital */}
          <View style={[styles.outcomeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.outcomeTop}>
              <Ionicons name="code-slash-outline" size={16} color="#3B82F6" />
              <Text style={[styles.outcomeLabel, { color: colors.textSecondary }]}>LEETCODE SOLVED</Text>
            </View>
            <Text style={[styles.outcomeMainVal, { color: colors.textPrimary }]}>
              {studyTotals.leetcodeSolved}
            </Text>
            <Text style={[styles.outcomeDelta, { color: colors.textSecondary }]}>DSA problems mastered</Text>
          </View>

          {/* Study Capital */}
          <View style={[styles.outcomeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.outcomeTop}>
              <Ionicons name="book-outline" size={16} color="#8B5CF6" />
              <Text style={[styles.outcomeLabel, { color: colors.textSecondary }]}>STUDY ACCUMULATED</Text>
            </View>
            <Text style={[styles.outcomeMainVal, { color: colors.textPrimary }]}>
              {studyTotals.totalHours} <Text style={styles.daysUnit}>hrs</Text>
            </Text>
            <Text style={[styles.outcomeDelta, { color: colors.textSecondary }]}>Deep work hours logged</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  reviewBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  consistencyRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  consistencyCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  metricVal: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  metricSub: {
    fontSize: 11,
    marginTop: 2,
  },
  streakBanner: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  streakCol: {
    flex: 1,
  },
  streakTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  streakBannerTitle: {
    fontSize: 11,
    fontWeight: '600',
  },
  streakBannerVal: {
    fontSize: 17,
    fontWeight: '800',
  },
  daysUnit: {
    fontSize: 11,
    fontWeight: '400',
  },
  streakDivider: {
    width: 1,
    marginHorizontal: 12,
  },
  sectionHeader: {
    marginBottom: 10,
    marginTop: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  sectionSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  card: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
  },
  catRow: {
    paddingVertical: 10,
  },
  catInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catName: {
    fontSize: 14,
    fontWeight: '600',
  },
  catStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catCount: {
    fontSize: 12,
  },
  catRate: {
    fontSize: 13,
    fontWeight: '700',
  },
  catBarTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  catBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  outcomesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  outcomeCard: {
    width: '48%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  outcomeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  outcomeLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  outcomeMainVal: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  outcomeDelta: {
    fontSize: 11,
    marginTop: 4,
  },
});
