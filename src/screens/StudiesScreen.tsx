import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { StudySession, StudyType, LeetCodeDifficulty } from '../types';
import { StudyService } from '../services/studyService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString } from '../utils/uuid';

export const StudiesScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();

  const [activeFilter, setActiveFilter] = useState<StudyType | 'all'>('all');
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [todayMetrics, setTodayMetrics] = useState({
    totalMinutes: 0,
    leetcodeSolved: 0,
    cpSolved: 0,
    projectMinutes: 0,
  });

  // Modal for logging study session
  const [modalVisible, setModalVisible] = useState(false);
  const [logType, setLogType] = useState<StudyType>('leetcode');
  const [topic, setTopic] = useState('');
  const [durationMins, setDurationMins] = useState('30');
  const [problemsSolved, setProblemsSolved] = useState('1');
  const [difficulty, setDifficulty] = useState<LeetCodeDifficulty>('Medium');
  const [link, setLink] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    try {
      const [list, metrics] = await Promise.all([
        StudyService.getStudySessions(activeFilter === 'all' ? undefined : activeFilter, 30),
        StudyService.getTodayStudyMetrics(todayStr),
      ]);
      setSessions(list);
      setTodayMetrics(metrics);
    } catch (e) {
      console.error('Error loading studies data:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [activeFilter])
  );

  const handleOpenLogModal = (type: StudyType = 'leetcode') => {
    setLogType(type);
    setTopic(type === 'leetcode' ? 'Two Pointers / Graph BFS' : type === 'cp' ? 'Codeforces Round 950' : 'Life OS Implementation');
    setDurationMins(type === 'project' ? '60' : '45');
    setProblemsSolved(type === 'project' ? '0' : '2');
    setDifficulty('Medium');
    setLink('');
    setNotes('');
    setModalVisible(true);
  };

  const handleSaveSession = async () => {
    if (!topic.trim()) return;

    await StudyService.logStudySession({
      category_type: logType,
      topic: topic.trim(),
      duration_minutes: parseInt(durationMins, 10) || 0,
      problems_solved: parseInt(problemsSolved, 10) || 0,
      difficulty: logType === 'leetcode' ? difficulty : null,
      link: link.trim() || null,
      notes: notes.trim() || null,
    });

    setModalVisible(false);
    await loadData();
  };

  const getDifficultyColor = (diff: LeetCodeDifficulty | null) => {
    switch (diff) {
      case 'Easy':
        return '#10B981';
      case 'Medium':
        return '#F59E0B';
      case 'Hard':
        return '#EF4444';
      default:
        return colors.textMuted;
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>ACADEMICS & TECH</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Studies & Practice</Text>
        </View>

        <TouchableOpacity
          onPress={() => handleOpenLogModal('leetcode')}
          style={[styles.quickAddBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="add" size={16} color="#FFFFFF" />
          <Text style={styles.quickAddText}>Log Session</Text>
        </TouchableOpacity>
      </View>

      {/* Today's Measurable Stats Strip */}
      <View style={styles.statsStrip}>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>LeetCode Today</Text>
          <Text style={[styles.statVal, { color: '#3B82F6' }]}>{todayMetrics.leetcodeSolved}</Text>
          <Text style={[styles.statSub, { color: colors.textSecondary }]}>Target: 2</Text>
        </View>

        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>CP Solved</Text>
          <Text style={[styles.statVal, { color: '#8B5CF6' }]}>{todayMetrics.cpSolved}</Text>
          <Text style={[styles.statSub, { color: colors.textSecondary }]}>Problems</Text>
        </View>

        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Total Study</Text>
          <Text style={[styles.statVal, { color: '#10B981' }]}>{todayMetrics.totalMinutes}</Text>
          <Text style={[styles.statSub, { color: colors.textSecondary }]}>Minutes</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        {[
          { key: 'all', label: 'All Activities' },
          { key: 'leetcode', label: 'LeetCode' },
          { key: 'cp', label: 'Competitive Prog' },
          { key: 'project', label: 'Projects' },
          { key: 'general', label: 'General Study' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveFilter(tab.key as any)}
            style={[
              styles.filterPill,
              {
                backgroundColor: activeFilter === tab.key ? colors.accent : colors.surface,
                borderColor: activeFilter === tab.key ? colors.accent : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                { color: activeFilter === tab.key ? '#FFFFFF' : colors.textSecondary },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Sessions Feed */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>LOGGED SESSIONS</Text>
        </View>

        {sessions.map((s) => (
          <View key={s.id} style={[styles.sessionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardTop}>
              <View style={styles.typeBadge}>
                <Text style={[styles.typeText, { color: colors.accentLight }]}>
                  {s.category_type.toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.dateText, { color: colors.textMuted }]}>{s.date}</Text>
            </View>

            <Text style={[styles.topicTitle, { color: colors.textPrimary }]}>{s.topic}</Text>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="time-outline" size={13} color={colors.textSecondary} />
                <Text style={[styles.metaText, { color: colors.textSecondary }]}>{s.duration_minutes} mins</Text>
              </View>

              {s.problems_solved > 0 && (
                <View style={styles.metaItem}>
                  <Ionicons name="checkbox-outline" size={13} color={colors.textSecondary} />
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {s.problems_solved} solved
                  </Text>
                </View>
              )}

              {s.difficulty && (
                <View style={[styles.diffBadge, { backgroundColor: getDifficultyColor(s.difficulty) + '22' }]}>
                  <Text style={[styles.diffText, { color: getDifficultyColor(s.difficulty) }]}>
                    {s.difficulty}
                  </Text>
                </View>
              )}
            </View>

            {s.notes && <Text style={[styles.notesText, { color: colors.textSecondary }]}>"{s.notes}"</Text>}
          </View>
        ))}

        {sessions.length === 0 && (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="school-outline" size={36} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No sessions logged yet</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Log your daily LeetCode problems, CP practice, or project development time.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Log Study Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Log Study Session</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Type selector */}
            <View style={styles.typeSelectorRow}>
              {(['leetcode', 'cp', 'project', 'general'] as StudyType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setLogType(t)}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor: logType === t ? colors.accent : colors.surfaceElevated,
                      borderColor: logType === t ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.typeBtnText, { color: logType === t ? '#FFF' : colors.textSecondary }]}>
                    {t.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Topic Input */}
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>TOPIC / PROBLEM TITLE</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. Dynamic Programming, Graph BFS"
              placeholderTextColor={colors.textMuted}
              value={topic}
              onChangeText={setTopic}
            />

            {/* Duration and Problems row */}
            <View style={styles.rowTwo}>
              <View style={styles.col}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>DURATION (MINS)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                  keyboardType="numeric"
                  value={durationMins}
                  onChangeText={setDurationMins}
                />
              </View>

              <View style={styles.col}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>PROBLEMS SOLVED</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                  keyboardType="numeric"
                  value={problemsSolved}
                  onChangeText={setProblemsSolved}
                />
              </View>
            </View>

            {/* LeetCode Difficulty selection */}
            {logType === 'leetcode' && (
              <View style={styles.diffSection}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>DIFFICULTY</Text>
                <View style={styles.diffRow}>
                  {(['Easy', 'Medium', 'Hard'] as LeetCodeDifficulty[]).map((d) => (
                    <TouchableOpacity
                      key={d}
                      onPress={() => setDifficulty(d)}
                      style={[
                        styles.diffOption,
                        {
                          backgroundColor: difficulty === d ? getDifficultyColor(d) : colors.surfaceElevated,
                          borderColor: difficulty === d ? getDifficultyColor(d) : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.diffOptionText, { color: difficulty === d ? '#FFF' : colors.textSecondary }]}>
                        {d}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Notes Input */}
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>NOTES / KEY TAKEAWAY</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary, height: 60 }]}
              placeholder="Optional notes or technique used"
              placeholderTextColor={colors.textMuted}
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.modalCancel, { borderColor: colors.border }]}
              >
                <Text style={[styles.modalBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveSession}
                style={[styles.modalSave, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.modalBtnText, { color: '#FFF' }]}>Save Session</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  quickAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  quickAddText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  statsStrip: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },
  statVal: {
    fontSize: 20,
    fontWeight: '800',
  },
  statSub: {
    fontSize: 10,
    marginTop: 2,
  },
  filterScroll: {
    paddingHorizontal: 18,
    gap: 8,
    paddingBottom: 10,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  sectionHeader: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sessionCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 11,
  },
  topicTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
  },
  diffBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  diffText: {
    fontSize: 10,
    fontWeight: '700',
  },
  notesText: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  emptyCard: {
    padding: 30,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  typeBtnText: {
    fontSize: 10,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 10,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  diffSection: {
    marginBottom: 10,
  },
  diffRow: {
    flexDirection: 'row',
    gap: 8,
  },
  diffOption: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  diffOptionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancel: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSave: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
