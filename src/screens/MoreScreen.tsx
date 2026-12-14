import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getDatabase } from '../db/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const MoreScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark, mode, setMode, toggleTheme } = useTheme();

  const handleExportData = async () => {
    try {
      const db = await getDatabase();
      const [cats, tasks, comps, workouts, weights, studies, assigns, apps, metrics] = await Promise.all([
        db.getAll('SELECT * FROM categories'),
        db.getAll('SELECT * FROM tasks'),
        db.getAll('SELECT * FROM task_completions'),
        db.getAll('SELECT * FROM workout_logs'),
        db.getAll('SELECT * FROM body_weight_logs'),
        db.getAll('SELECT * FROM study_sessions'),
        db.getAll('SELECT * FROM assignments'),
        db.getAll('SELECT * FROM internship_applications'),
        db.getAll('SELECT * FROM daily_metrics'),
      ]);

      const backup = {
        version: 1,
        exported_at: new Date().toISOString(),
        categories: cats,
        tasks,
        task_completions: comps,
        workout_logs: workouts,
        body_weight_logs: weights,
        study_sessions: studies,
        assignments: assigns,
        internship_applications: apps,
        daily_metrics: metrics,
      };

      await AsyncStorage.setItem('@life_os_backup_latest', JSON.stringify(backup));
      Alert.alert(
        'Data Backup Created',
        `Successfully backed up ${tasks.length} tasks, ${comps.length} completions, and ${workouts.length} workouts to secure local device storage.`
      );
    } catch (e) {
      Alert.alert('Export Failed', String(e));
    }
  };

  const navItems = [
    {
      title: 'Weekly Review',
      sub: 'Deterministic week-over-week performance & delta',
      icon: 'calendar',
      color: '#6366F1',
      screen: 'WeeklyReview',
    },
    {
      title: 'Category & Routine Manager',
      sub: 'Customize categories, subcategories, tasks & schedules',
      icon: 'options',
      color: '#8B5CF6',
      screen: 'Categories',
    },
    {
      title: 'Assignments & Deadlines',
      sub: 'Track upcoming academic commitments & priorities',
      icon: 'clipboard',
      color: '#F59E0B',
      screen: 'Assignments',
    },
    {
      title: 'Career & Internships',
      sub: 'Application pipeline, interview prep & follow-ups',
      icon: 'briefcase',
      color: '#EC4899',
      screen: 'Career',
    },
  ];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerSub, { color: colors.accentLight }]}>PREFERENCES & HUBS</Text>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>More & System</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Navigation Cards */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>MODULES & EXTENSIONS</Text>

        {navItems.map((item) => (
          <TouchableOpacity
            key={item.title}
            activeOpacity={0.7}
            onPress={() => navigation.navigate(item.screen)}
            style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={[styles.iconCircle, { backgroundColor: item.color + '22' }]}>
              <Ionicons name={item.icon as any} size={20} color={item.color} />
            </View>

            <View style={styles.menuTextCol}>
              <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.menuSub, { color: colors.textSecondary }]}>{item.sub}</Text>
            </View>

            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}

        {/* System & Theme Preferences */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 18 }]}>
          SYSTEM PREFERENCES
        </Text>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Theme Row */}
          <View style={styles.prefRow}>
            <View style={styles.prefLeft}>
              <Ionicons name={isDark ? 'moon' : 'sunny'} size={18} color={colors.accentLight} />
              <View>
                <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>Appearance Theme</Text>
                <Text style={[styles.prefSub, { color: colors.textMuted }]}>
                  {mode === 'dark' ? 'Executive Dark' : mode === 'light' ? 'Crisp Light' : 'System Match'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={toggleTheme}
              style={[styles.themeToggleBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
            >
              <Ionicons name={isDark ? 'sunny-outline' : 'moon-outline'} size={14} color={colors.textPrimary} />
              <Text style={[styles.themeBtnText, { color: colors.textPrimary }]}>
                Switch to {isDark ? 'Light' : 'Dark'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

          {/* Backup Row */}
          <View style={styles.prefRow}>
            <View style={styles.prefLeft}>
              <Ionicons name="cloud-upload-outline" size={18} color="#10B981" />
              <View>
                <Text style={[styles.prefTitle, { color: colors.textPrimary }]}>Export & Local Backup</Text>
                <Text style={[styles.prefSub, { color: colors.textMuted }]}>
                  Snapshot entire database state
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleExportData}
              style={[styles.themeToggleBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
            >
              <Ionicons name="download-outline" size={14} color={colors.textPrimary} />
              <Text style={[styles.themeBtnText, { color: colors.textPrimary }]}>Backup</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* About Card */}
        <View style={[styles.aboutCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.aboutTitle, { color: colors.textPrimary }]}>LIFE OS v1.0.0</Text>
          <Text style={[styles.aboutText, { color: colors.textSecondary }]}>
            A personal lifestyle & productivity operating system built with mobile-first offline storage, schedule-aware routines, and deterministic progress analytics.
          </Text>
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
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  menuSub: {
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  prefLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  prefTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  prefSub: {
    fontSize: 11,
    marginTop: 2,
  },
  themeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  themeBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  aboutCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  aboutTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  aboutText: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
