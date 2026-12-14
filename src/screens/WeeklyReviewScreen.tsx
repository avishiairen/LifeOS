import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { WeeklyReviewStats } from '../types';
import { AnalyticsService } from '../services/analyticsService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString } from '../utils/uuid';

export const WeeklyReviewScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();

  const [stats, setStats] = useState<WeeklyReviewStats | null>(null);

  const loadReview = async () => {
    try {
      const data = await AnalyticsService.getWeeklyReview(todayStr);
      setStats(data);
    } catch (e) {
      console.error('Error loading weekly review:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadReview();
    }, [])
  );

  if (!stats) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <Text style={[styles.loading, { color: colors.textSecondary }]}>Loading weekly review...</Text>
      </SafeAreaView>
    );
  }

  const deltaSign = stats.rate_delta >= 0 ? '+' : '';
  const isImproved = stats.rate_delta >= 0;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>DETERMINISTIC REVIEW</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Weekly Summary</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Date Span Banner */}
        <View style={[styles.spanBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="calendar" size={16} color={colors.accentLight} />
          <Text style={[styles.spanText, { color: colors.textSecondary }]}>
            Week of {stats.week_start} to {stats.week_end}
          </Text>
        </View>

        {/* HERO: Week-over-Week Comparison */}
        <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>OVERALL COMPLETION</Text>
          <View style={styles.rateComparisonRow}>
            <View>
              <Text style={[styles.mainRate, { color: colors.textPrimary }]}>{stats.overall_rate}%</Text>
              <Text style={[styles.rateSub, { color: colors.textMuted }]}>This Week</Text>
            </View>

            <View style={styles.vsDivider}>
              <Text style={[styles.vsText, { color: colors.textMuted }]}>vs</Text>
            </View>

            <View>
              <Text style={[styles.prevRate, { color: colors.textSecondary }]}>{stats.prev_week_rate}%</Text>
              <Text style={[styles.rateSub, { color: colors.textMuted }]}>Previous Week</Text>
            </View>

            {/* Delta Badge */}
            <View
              style={[
                styles.deltaBadge,
                {
                  backgroundColor: isImproved ? colors.successSubtle : colors.dangerSubtle,
                  borderColor: isImproved ? colors.success : colors.danger,
                },
              ]}
            >
              <Ionicons
                name={isImproved ? 'trending-up' : 'trending-down'}
                size={14}
                color={isImproved ? colors.success : colors.danger}
              />
              <Text style={[styles.deltaText, { color: isImproved ? colors.success : colors.danger }]}>
                {deltaSign}{stats.rate_delta} pp
              </Text>
            </View>
          </View>
        </View>

        {/* Core Pillars Breakdown */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>PERFORMANCE BY PILLAR</Text>

        <View style={styles.pillarsGrid}>
          {/* Workouts */}
          <View style={[styles.pillarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.pillarHeader}>
              <Ionicons name="barbell" size={16} color="#10B981" />
              <Text style={[styles.pillarTitle, { color: colors.textSecondary }]}>WORKOUTS</Text>
            </View>
            <Text style={[styles.pillarVal, { color: colors.textPrimary }]}>{stats.workout_count} sessions</Text>
            <Text style={[styles.pillarSub, { color: colors.textMuted }]}>
              Previous: {stats.prev_workout_count}
            </Text>
          </View>

          {/* Study Hours */}
          <View style={[styles.pillarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.pillarHeader}>
              <Ionicons name="book" size={16} color="#3B82F6" />
              <Text style={[styles.pillarTitle, { color: colors.textSecondary }]}>STUDY HOURS</Text>
            </View>
            <Text style={[styles.pillarVal, { color: colors.textPrimary }]}>{stats.study_hours} hrs</Text>
            <Text style={[styles.pillarSub, { color: colors.textMuted }]}>
              Previous: {stats.prev_study_hours} hrs
            </Text>
          </View>

          {/* LeetCode & CP */}
          <View style={[styles.pillarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.pillarHeader}>
              <Ionicons name="code-slash" size={16} color="#8B5CF6" />
              <Text style={[styles.pillarTitle, { color: colors.textSecondary }]}>PROBLEMS SOLVED</Text>
            </View>
            <Text style={[styles.pillarVal, { color: colors.textPrimary }]}>
              {stats.leetcode_problems + stats.cp_problems}
            </Text>
            <Text style={[styles.pillarSub, { color: colors.textMuted }]}>
              {stats.leetcode_problems} LC • {stats.cp_problems} CP
            </Text>
          </View>

          {/* Internship Applications */}
          <View style={[styles.pillarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.pillarHeader}>
              <Ionicons name="briefcase" size={16} color="#EC4899" />
              <Text style={[styles.pillarTitle, { color: colors.textSecondary }]}>APPLICATIONS</Text>
            </View>
            <Text style={[styles.pillarVal, { color: colors.textPrimary }]}>
              {stats.internship_applications} sent
            </Text>
            <Text style={[styles.pillarSub, { color: colors.textMuted }]}>Career pipeline</Text>
          </View>

          {/* Assignments Completed */}
          <View style={[styles.pillarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.pillarHeader}>
              <Ionicons name="clipboard" size={16} color="#F59E0B" />
              <Text style={[styles.pillarTitle, { color: colors.textSecondary }]}>ASSIGNMENTS</Text>
            </View>
            <Text style={[styles.pillarVal, { color: colors.textPrimary }]}>
              {stats.assignments_completed} done
            </Text>
            <Text style={[styles.pillarSub, { color: colors.textMuted }]}>Academic deadlines</Text>
          </View>

          {/* Weight Delta */}
          <View style={[styles.pillarCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.pillarHeader}>
              <Ionicons name="speedometer" size={16} color="#14B8A6" />
              <Text style={[styles.pillarTitle, { color: colors.textSecondary }]}>WEIGHT TREND</Text>
            </View>
            <Text style={[styles.pillarVal, { color: colors.textPrimary }]}>
              {stats.weight_trend.end_weight ? `${stats.weight_trend.end_weight} kg` : 'N/A'}
            </Text>
            <Text style={[styles.pillarSub, { color: colors.textMuted }]}>
              {stats.weight_trend.delta !== null
                ? `${stats.weight_trend.delta >= 0 ? '+' : ''}${stats.weight_trend.delta} kg this wk`
                : 'No delta recorded'}
            </Text>
          </View>
        </View>

        {/* Category Consistency Breakdown */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 16 }]}>
          CATEGORY BREAKDOWN
        </Text>

        <View style={[styles.catCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {stats.category_breakdown.map((cat, idx) => (
            <View
              key={cat.category_id}
              style={[
                styles.catRow,
                idx < stats.category_breakdown.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.catLeft}>
                <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                <Text style={[styles.catName, { color: colors.textPrimary }]}>{cat.category_name}</Text>
              </View>

              <View style={styles.catRight}>
                <Text style={[styles.catCount, { color: colors.textMuted }]}>
                  {cat.completed_count}/{cat.scheduled_count}
                </Text>
                <Text style={[styles.catRate, { color: cat.rate >= 70 ? colors.success : colors.textPrimary }]}>
                  {cat.rate}%
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  loading: {
    padding: 20,
    textAlign: 'center',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
  },
  backBtn: {
    padding: 6,
  },
  headerSub: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  spanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  spanText: {
    fontSize: 12,
    fontWeight: '500',
  },
  heroCard: {
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    marginBottom: 18,
  },
  heroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  rateComparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  mainRate: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -1,
  },
  prevRate: {
    fontSize: 24,
    fontWeight: '700',
  },
  rateSub: {
    fontSize: 11,
    marginTop: 2,
  },
  vsDivider: {
    paddingHorizontal: 4,
  },
  vsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  deltaText: {
    fontSize: 13,
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  pillarsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pillarCard: {
    width: '48%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  pillarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  pillarTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pillarVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  pillarSub: {
    fontSize: 11,
    marginTop: 2,
  },
  catCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  catRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catName: {
    fontSize: 13,
    fontWeight: '600',
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  catCount: {
    fontSize: 11,
  },
  catRate: {
    fontSize: 13,
    fontWeight: '700',
  },
});
