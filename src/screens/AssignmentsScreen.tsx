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
import { Assignment, PriorityLevel } from '../types';
import { AssignmentService } from '../services/assignmentService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString } from '../utils/uuid';

export const AssignmentsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();

  const [grouped, setGrouped] = useState<{
    overdue: Assignment[];
    dueToday: Assignment[];
    upcoming: Assignment[];
    completed: Assignment[];
  }>({
    overdue: [],
    dueToday: [],
    upcoming: [],
    completed: [],
  });

  // Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [dueDate, setDueDate] = useState(todayStr);
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    try {
      const data = await AssignmentService.getGroupedAssignments(todayStr);
      setGrouped(data);
    } catch (e) {
      console.error('Error loading assignments:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleToggle = async (id: string) => {
    await AssignmentService.toggleAssignmentCompletion(id);
    await loadData();
  };

  const handleSave = async () => {
    if (!title.trim() || !subject.trim()) return;

    await AssignmentService.createAssignment({
      title: title.trim(),
      subject: subject.trim(),
      due_date: dueDate,
      priority,
      notes: notes.trim() || undefined,
    });

    setTitle('');
    setSubject('');
    setNotes('');
    setModalVisible(false);
    await loadData();
  };

  const getPriorityBadge = (p: PriorityLevel) => {
    switch (p) {
      case 'urgent':
        return { color: '#EF4444', label: 'URGENT' };
      case 'high':
        return { color: '#F97316', label: 'HIGH' };
      case 'medium':
        return { color: '#EAB308', label: 'MED' };
      case 'low':
      default:
        return { color: '#10B981', label: 'LOW' };
    }
  };

  const renderAssignmentCard = (a: Assignment) => {
    const badge = getPriorityBadge(a.priority);

    return (
      <View
        key={a.id}
        style={[
          styles.assignmentCard,
          {
            backgroundColor: colors.surface,
            borderColor: a.is_completed ? colors.borderSubtle : colors.border,
            opacity: a.is_completed ? 0.6 : 1,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => handleToggle(a.id)}
          style={[
            styles.checkCircle,
            {
              backgroundColor: a.is_completed ? colors.success : 'transparent',
              borderColor: a.is_completed ? colors.success : colors.border,
            },
          ]}
        >
          {a.is_completed && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
        </TouchableOpacity>

        <View style={styles.contentCol}>
          <Text
            style={[
              styles.assignmentTitle,
              {
                color: a.is_completed ? colors.textMuted : colors.textPrimary,
                textDecorationLine: a.is_completed ? 'line-through' : 'none',
              },
            ]}
          >
            {a.title}
          </Text>

          <View style={styles.metaRow}>
            <Text style={[styles.subjectText, { color: colors.accentLight }]}>{a.subject}</Text>
            <Text style={[styles.dueText, { color: colors.textSecondary }]}>Due {a.due_date}</Text>
            <View style={[styles.priorityPill, { backgroundColor: badge.color + '22' }]}>
              <Text style={[styles.priorityText, { color: badge.color }]}>{badge.label}</Text>
            </View>
          </View>

          {a.notes && <Text style={[styles.notesText, { color: colors.textMuted }]}>"{a.notes}"</Text>}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>DEADLINES & SUBJECTS</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Assignments</Text>
        </View>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="add" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Overdue */}
        {grouped.overdue.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={[styles.sectionHeading, { color: '#EF4444' }]}>
                OVERDUE ({grouped.overdue.length})
              </Text>
            </View>
            {grouped.overdue.map(renderAssignmentCard)}
          </View>
        )}

        {/* Due Today */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="today-outline" size={16} color={colors.accentLight} />
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
              DUE TODAY ({grouped.dueToday.length})
            </Text>
          </View>
          {grouped.dueToday.length > 0 ? (
            grouped.dueToday.map(renderAssignmentCard)
          ) : (
            <Text style={[styles.emptySection, { color: colors.textMuted }]}>No assignments due today.</Text>
          )}
        </View>

        {/* Upcoming */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
              UPCOMING ({grouped.upcoming.length})
            </Text>
          </View>
          {grouped.upcoming.length > 0 ? (
            grouped.upcoming.map(renderAssignmentCard)
          ) : (
            <Text style={[styles.emptySection, { color: colors.textMuted }]}>No upcoming assignments.</Text>
          )}
        </View>

        {/* Completed */}
        {grouped.completed.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="checkmark-done" size={16} color={colors.success} />
              <Text style={[styles.sectionHeading, { color: colors.textSecondary }]}>
                COMPLETED ({grouped.completed.length})
              </Text>
            </View>
            {grouped.completed.map(renderAssignmentCard)}
          </View>
        )}
      </ScrollView>

      {/* Add Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Assignment</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>TITLE</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. Distributed Systems Lab 3"
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>SUBJECT</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. Computer Science"
              placeholderTextColor={colors.textMuted}
              value={subject}
              onChangeText={setSubject}
            />

            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>DUE DATE (YYYY-MM-DD)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                  value={dueDate}
                  onChangeText={setDueDate}
                />
              </View>

              <View style={styles.col}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>PRIORITY</Text>
                <View style={styles.priorityRow}>
                  {(['low', 'medium', 'high', 'urgent'] as PriorityLevel[]).map((p) => (
                    <TouchableOpacity
                      key={p}
                      onPress={() => setPriority(p)}
                      style={[
                        styles.priorityBtn,
                        {
                          backgroundColor: priority === p ? colors.accent : colors.surfaceElevated,
                          borderColor: priority === p ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.priorityBtnText, { color: priority === p ? '#FFF' : colors.textSecondary }]}>
                        {p.slice(0, 3).toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>NOTES</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary, height: 60 }]}
              placeholder="Optional details, links or requirements"
              placeholderTextColor={colors.textMuted}
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={[styles.cancelBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.btnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.btnText, { color: '#FFF' }]}>Add Assignment</Text>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  emptySection: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 4,
  },
  assignmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  contentCol: {
    flex: 1,
  },
  assignmentTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  subjectText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dueText: {
    fontSize: 11,
  },
  priorityPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  notesText: {
    fontSize: 11,
    marginTop: 4,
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
  label: {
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
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 4,
  },
  priorityBtn: {
    flex: 1,
    height: 38,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  priorityBtnText: {
    fontSize: 9,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtn: {
    flex: 1,
    height: 42,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
