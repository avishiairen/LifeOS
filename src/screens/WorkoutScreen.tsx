import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { WorkoutTemplate, Exercise, WorkoutLog, BodyWeightLog, SetPerformance } from '../types';
import { WorkoutService } from '../services/workoutService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString, formatDateDisplay } from '../utils/uuid';
import { WeightModal } from '../components/WeightModal';

export const WorkoutScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();
  const { dayName } = formatDateDisplay(todayStr);

  const [activeTab, setActiveTab] = useState<'routine' | 'history' | 'weight'>('routine');
  const [todayTemplate, setTodayTemplate] = useState<WorkoutTemplate | null>(null);
  const [allTemplates, setAllTemplates] = useState<WorkoutTemplate[]>([]);
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutLog[]>([]);
  const [personalRecords, setPersonalRecords] = useState<{ exerciseName: string; maxWeight: number; date: string }[]>([]);
  const [weightLogs, setWeightLogs] = useState<BodyWeightLog[]>([]);
  const [weightModalVisible, setWeightModalVisible] = useState(false);

  // Active workout session logging state
  const [durationMinutes, setDurationMinutes] = useState<string>('45');
  const [workoutNotes, setWorkoutNotes] = useState<string>('');
  const [loggedSets, setLoggedSets] = useState<Record<string, SetPerformance[]>>({}); // exercise_id -> SetPerformance[]
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);

  const loadData = async () => {
    try {
      const [tmpl, templates, history, prs, weights] = await Promise.all([
        WorkoutService.getTodayTemplate(todayStr),
        WorkoutService.getTemplates(),
        WorkoutService.getWorkoutHistory(20),
        WorkoutService.getPersonalRecords(),
        WorkoutService.getWeightLogs(30),
      ]);

      setTodayTemplate(tmpl);
      setAllTemplates(templates);
      setWorkoutHistory(history);
      setPersonalRecords(prs);
      setWeightLogs(weights);

      // Initialize default planned sets for today's template
      if (tmpl && tmpl.exercises) {
        const initialSets: Record<string, SetPerformance[]> = {};
        tmpl.exercises.forEach((te) => {
          const setsArr: SetPerformance[] = [];
          for (let s = 1; s <= te.planned_sets; s++) {
            setsArr.push({
              set_number: s,
              reps: te.planned_reps,
              weight: te.planned_weight,
              completed: false,
            });
          }
          initialSets[te.exercise_id] = setsArr;
        });
        setLoggedSets(initialSets);
      }
    } catch (e) {
      console.error('Error loading WorkoutScreen data:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleUpdateSet = (exerciseId: string, setIndex: number, field: 'reps' | 'weight' | 'completed', val: any) => {
    setLoggedSets((prev) => {
      const exSets = [...(prev[exerciseId] || [])];
      if (exSets[setIndex]) {
        exSets[setIndex] = { ...exSets[setIndex], [field]: val };
      }
      return { ...prev, [exerciseId]: exSets };
    });
  };

  const handleAddSet = (exerciseId: string) => {
    setLoggedSets((prev) => {
      const exSets = [...(prev[exerciseId] || [])];
      const nextSetNum = exSets.length + 1;
      const lastSet = exSets[exSets.length - 1];
      exSets.push({
        set_number: nextSetNum,
        reps: lastSet ? lastSet.reps : 10,
        weight: lastSet ? lastSet.weight : 40,
        completed: false,
      });
      return { ...prev, [exerciseId]: exSets };
    });
  };

  const handleSaveWorkoutSession = async () => {
    if (!todayTemplate || !todayTemplate.exercises) return;

    const exercisesToLog = todayTemplate.exercises.map((te) => ({
      exercise_id: te.exercise_id,
      exercise_name: te.exercise?.name || 'Exercise',
      sets: loggedSets[te.exercise_id] || [],
    }));

    await WorkoutService.logWorkoutSession({
      template_id: todayTemplate.id,
      template_name: todayTemplate.name,
      date: todayStr,
      duration_minutes: parseInt(durationMinutes, 10) || 45,
      notes: workoutNotes,
      exercises: exercisesToLog,
    });

    setSessionCompleted(true);
    await loadData();
    Alert.alert('Workout Logged!', 'Your actual performance, volume, and personal records were recorded.');
  };

  const handleSaveWeight = async (weight: number, unit: 'kg' | 'lbs', notes?: string) => {
    await WorkoutService.logBodyWeight(weight, unit, notes, todayStr);
    await loadData();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>{dayName.toUpperCase()}</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Workout & Fitness</Text>
        </View>

        {/* Weight Quick Button */}
        <TouchableOpacity
          onPress={() => setWeightModalVisible(true)}
          style={[styles.weightBadge, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Ionicons name="speedometer-outline" size={14} color="#10B981" />
          <Text style={[styles.weightBadgeText, { color: colors.textPrimary }]}>
            {weightLogs[0] ? `${weightLogs[0].weight} ${weightLogs[0].unit}` : 'Log Weight'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('routine')}
          style={[
            styles.tabItem,
            activeTab === 'routine' && { borderBottomColor: colors.accent, borderBottomWidth: 2 },
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'routine' ? colors.accent : colors.textSecondary },
            ]}
          >
            Today's Routine
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('history')}
          style={[
            styles.tabItem,
            activeTab === 'history' && { borderBottomColor: colors.accent, borderBottomWidth: 2 },
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'history' ? colors.accent : colors.textSecondary },
            ]}
          >
            History & PRs
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('weight')}
          style={[
            styles.tabItem,
            activeTab === 'weight' && { borderBottomColor: colors.accent, borderBottomWidth: 2 },
          ]}
        >
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'weight' ? colors.accent : colors.textSecondary },
            ]}
          >
            Weight Log
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* TAB 1: TODAY'S ROUTINE */}
        {activeTab === 'routine' && (
          <View>
            {todayTemplate ? (
              <View>
                {/* Template Info Card */}
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.cardHeaderRow}>
                    <View>
                      <Text style={[styles.templateName, { color: colors.textPrimary }]}>
                        {todayTemplate.name}
                      </Text>
                      {todayTemplate.description && (
                        <Text style={[styles.templateDesc, { color: colors.textSecondary }]}>
                          {todayTemplate.description}
                        </Text>
                      )}
                    </View>
                    <View style={[styles.dayPill, { backgroundColor: colors.accentSubtle }]}>
                      <Text style={[styles.dayPillText, { color: colors.accentLight }]}>Scheduled</Text>
                    </View>
                  </View>

                  {/* Duration and Notes quick inputs */}
                  <View style={styles.sessionMetaRow}>
                    <View style={styles.metaInputGroup}>
                      <Text style={[styles.metaLabel, { color: colors.textMuted }]}>Duration (min)</Text>
                      <TextInput
                        style={[styles.metaInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                        keyboardType="numeric"
                        value={durationMinutes}
                        onChangeText={setDurationMinutes}
                      />
                    </View>

                    <View style={[styles.metaInputGroup, { flex: 2 }]}>
                      <Text style={[styles.metaLabel, { color: colors.textMuted }]}>Session Notes</Text>
                      <TextInput
                        style={[styles.metaInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                        placeholder="e.g. good pump, increased bench"
                        placeholderTextColor={colors.textMuted}
                        value={workoutNotes}
                        onChangeText={setWorkoutNotes}
                      />
                    </View>
                  </View>
                </View>

                {/* Exercises Planned vs Actual Logger */}
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>EXERCISES (PLANNED VS ACTUAL)</Text>

                {todayTemplate.exercises?.map((te) => {
                  const exSets = loggedSets[te.exercise_id] || [];

                  return (
                    <View
                      key={te.id}
                      style={[styles.exerciseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      <View style={styles.exCardHeader}>
                        <View>
                          <Text style={[styles.exName, { color: colors.textPrimary }]}>
                            {te.exercise?.name || 'Exercise'}
                          </Text>
                          <Text style={[styles.exPlan, { color: colors.textSecondary }]}>
                            Planned: {te.planned_sets} sets × {te.planned_reps} reps @ {te.planned_weight} kg
                          </Text>
                        </View>
                        <Text style={[styles.exMuscle, { color: colors.accentLight }]}>
                          {te.exercise?.category}
                        </Text>
                      </View>

                      {/* Sets Table Header */}
                      <View style={[styles.setsHeaderRow, { borderBottomColor: colors.borderSubtle }]}>
                        <Text style={[styles.colHeader, { flex: 0.8, color: colors.textMuted }]}>SET</Text>
                        <Text style={[styles.colHeader, { flex: 1.5, color: colors.textMuted }]}>KG</Text>
                        <Text style={[styles.colHeader, { flex: 1.5, color: colors.textMuted }]}>REPS</Text>
                        <Text style={[styles.colHeader, { flex: 1, color: colors.textMuted, textAlign: 'center' }]}>DONE</Text>
                      </View>

                      {/* Sets Rows */}
                      {exSets.map((s, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.setRow,
                            s.completed && { backgroundColor: colors.accentSubtle + '40' },
                          ]}
                        >
                          <Text style={[styles.setNum, { flex: 0.8, color: colors.textPrimary }]}>
                            {s.set_number}
                          </Text>

                          {/* Weight input */}
                          <TextInput
                            style={[styles.tableInput, { flex: 1.5, backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                            keyboardType="numeric"
                            value={String(s.weight)}
                            onChangeText={(val) => handleUpdateSet(te.exercise_id, idx, 'weight', parseFloat(val) || 0)}
                          />

                          {/* Reps input */}
                          <TextInput
                            style={[styles.tableInput, { flex: 1.5, backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                            keyboardType="numeric"
                            value={String(s.reps)}
                            onChangeText={(val) => handleUpdateSet(te.exercise_id, idx, 'reps', parseInt(val, 10) || 0)}
                          />

                          {/* Completed toggle */}
                          <TouchableOpacity
                            onPress={() => handleUpdateSet(te.exercise_id, idx, 'completed', !s.completed)}
                            style={[
                              styles.doneCheck,
                              { flex: 1, backgroundColor: s.completed ? colors.success : colors.surfaceElevated, borderColor: s.completed ? colors.success : colors.border },
                            ]}
                          >
                            <Ionicons
                              name="checkmark"
                              size={14}
                              color={s.completed ? '#FFFFFF' : colors.textMuted}
                            />
                          </TouchableOpacity>
                        </View>
                      ))}

                      {/* Add Set Button */}
                      <TouchableOpacity
                        onPress={() => handleAddSet(te.exercise_id)}
                        style={styles.addSetBtn}
                      >
                        <Ionicons name="add" size={14} color={colors.accentLight} />
                        <Text style={[styles.addSetText, { color: colors.accentLight }]}>Add Set</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}

                {/* Log Workout Button */}
                <TouchableOpacity
                  onPress={handleSaveWorkoutSession}
                  style={[styles.saveWorkoutBtn, { backgroundColor: colors.accent }]}
                >
                  <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
                  <Text style={styles.saveWorkoutBtnText}>
                    {sessionCompleted ? 'Update Workout Log' : 'Complete & Log Workout'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, alignItems: 'center', padding: 30 }]}>
                <Ionicons name="bed-outline" size={40} color={colors.textMuted} />
                <Text style={[styles.restTitle, { color: colors.textPrimary }]}>Active Rest Day</Text>
                <Text style={[styles.restSub, { color: colors.textSecondary }]}>
                  No heavy workout scheduled for {dayName}. Focus on mobility, light walking, hydration, and recovery.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* TAB 2: HISTORY & PRS */}
        {activeTab === 'history' && (
          <View>
            {/* Personal Records Banner */}
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.prHeader}>
                <Ionicons name="trophy" size={18} color="#F59E0B" />
                <Text style={[styles.prTitle, { color: colors.textPrimary }]}>PERSONAL RECORDS (PR)</Text>
              </View>

              {personalRecords.length > 0 ? (
                personalRecords.map((pr, idx) => (
                  <View key={idx} style={[styles.prRow, { borderBottomColor: colors.borderSubtle }]}>
                    <Text style={[styles.prName, { color: colors.textPrimary }]}>{pr.exerciseName}</Text>
                    <View style={styles.prValueCol}>
                      <Text style={[styles.prWeight, { color: colors.accentLight }]}>{pr.maxWeight} kg</Text>
                      <Text style={[styles.prDate, { color: colors.textMuted }]}>{pr.date}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={[styles.emptyPr, { color: colors.textMuted }]}>
                  Log workouts to automatically track your personal records.
                </Text>
              )}
            </View>

            {/* Past Workouts */}
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>RECENT SESSIONS</Text>
            {workoutHistory.map((log) => (
              <View key={log.id} style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.histHeader}>
                  <View>
                    <Text style={[styles.histTitle, { color: colors.textPrimary }]}>{log.template_name}</Text>
                    <Text style={[styles.histDate, { color: colors.textMuted }]}>
                      {log.date} • {log.duration_minutes} mins
                    </Text>
                  </View>
                  <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                </View>

                {log.notes && (
                  <Text style={[styles.histNotes, { color: colors.textSecondary }]}>"{log.notes}"</Text>
                )}

                {/* Exercises summary */}
                <View style={styles.histExList}>
                  {log.exercise_logs.map((el, i) => (
                    <Text key={i} style={[styles.histExItem, { color: colors.textSecondary }]}>
                      • {el.exercise_name}: {el.sets.map((s) => `${s.reps}×${s.weight}kg`).join(', ')}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* TAB 3: WEIGHT LOG */}
        {activeTab === 'weight' && (
          <View>
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.cardHeaderRow}>
                <View>
                  <Text style={[styles.templateName, { color: colors.textPrimary }]}>Daily Weight Tracking</Text>
                  <Text style={[styles.templateDesc, { color: colors.textSecondary }]}>
                    Track your body weight trends over time.
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setWeightModalVisible(true)}
                  style={[styles.addWeightBtn, { backgroundColor: colors.accent }]}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.addWeightText}>Log</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>WEIGHT HISTORY</Text>
            {weightLogs.map((w) => (
              <View key={w.id} style={[styles.weightItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View>
                  <Text style={[styles.weightVal, { color: colors.textPrimary }]}>
                    {w.weight} {w.unit}
                  </Text>
                  {w.notes && (
                    <Text style={[styles.weightNotes, { color: colors.textSecondary }]}>{w.notes}</Text>
                  )}
                </View>
                <Text style={[styles.weightDate, { color: colors.textMuted }]}>{w.date}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Weight Modal */}
      <WeightModal
        visible={weightModalVisible}
        onClose={() => setWeightModalVisible(false)}
        onSave={handleSaveWeight}
        latestWeight={weightLogs[0]?.weight}
      />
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
  weightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  weightBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    borderBottomWidth: 1,
  },
  tabItem: {
    paddingVertical: 10,
    marginRight: 20,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  templateName: {
    fontSize: 17,
    fontWeight: '700',
  },
  templateDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  dayPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dayPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sessionMetaRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metaInputGroup: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaInput: {
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 12,
    marginTop: 4,
  },
  exerciseCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  exCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  exName: {
    fontSize: 15,
    fontWeight: '700',
  },
  exPlan: {
    fontSize: 12,
    marginTop: 2,
  },
  exMuscle: {
    fontSize: 11,
    fontWeight: '600',
  },
  setsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '700',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: 6,
  },
  setNum: {
    fontSize: 13,
    fontWeight: '600',
  },
  tableInput: {
    height: 34,
    borderRadius: 6,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
  },
  doneCheck: {
    height: 34,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    marginTop: 6,
  },
  addSetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveWorkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 20,
  },
  saveWorkoutBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  restTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  restSub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  prHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  prTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  prRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  prName: {
    fontSize: 13,
    fontWeight: '600',
  },
  prValueCol: {
    alignItems: 'flex-end',
  },
  prWeight: {
    fontSize: 14,
    fontWeight: '700',
  },
  prDate: {
    fontSize: 10,
  },
  emptyPr: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 8,
  },
  historyCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  histHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  histTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  histDate: {
    fontSize: 11,
  },
  histNotes: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  histExList: {
    gap: 2,
  },
  histExItem: {
    fontSize: 12,
  },
  addWeightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addWeightText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  weightItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  weightVal: {
    fontSize: 16,
    fontWeight: '700',
  },
  weightNotes: {
    fontSize: 11,
    marginTop: 2,
  },
  weightDate: {
    fontSize: 12,
  },
});
