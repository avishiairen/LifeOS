import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Task, TaskCompletion } from '../types';
import { useTheme } from '../theme/ThemeContext';

interface TaskItemProps {
  task: Task;
  completion: TaskCompletion | null;
  onToggle: (taskId: string) => void;
  onLongPress?: (task: Task) => void;
  categoryColor?: string;
}

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  completion,
  onToggle,
  onLongPress,
  categoryColor,
}) => {
  const { colors } = useTheme();
  const isCompleted = completion !== null && completion.status === 'completed';

  const timePill =
    task.schedule?.time_of_day && task.schedule.time_of_day !== 'anytime'
      ? task.schedule.time_of_day.toUpperCase()
      : null;

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onToggle(task.id)}
      onLongPress={() => onLongPress && onLongPress(task)}
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: isCompleted ? colors.borderSubtle : colors.border,
          opacity: isCompleted ? 0.55 : 1,
        },
      ]}
    >
      {/* Interactive Checkbox */}
      <View
        style={[
          styles.checkbox,
          {
            borderColor: isCompleted
              ? colors.success
              : categoryColor || colors.accent,
            backgroundColor: isCompleted ? colors.success : 'transparent',
          },
        ]}
      >
        {isCompleted && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
      </View>

      {/* Task Content */}
      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            {
              color: isCompleted ? colors.textMuted : colors.textPrimary,
              textDecorationLine: isCompleted ? 'line-through' : 'none',
            },
          ]}
          numberOfLines={2}
        >
          {task.title}
        </Text>

        {/* Badges / Targets / Time */}
        <View style={styles.badgesRow}>
          {timePill && (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.textSecondary }]}>
                {timePill}
              </Text>
            </View>
          )}

          {task.target_type !== 'boolean' && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: colors.accentSubtle,
                  borderColor: 'transparent',
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.accentLight }]}>
                Target: {task.target_value} {task.target_unit || ''}
              </Text>
            </View>
          )}

          {task.reminder_time && (
            <View style={styles.reminderRow}>
              <Ionicons name="notifications-outline" size={11} color={colors.textMuted} />
              <Text style={[styles.reminderText, { color: colors.textMuted }]}>
                {task.reminder_time}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Subtle completion indicator text / undo hint */}
      {isCompleted && (
        <View style={styles.undoContainer}>
          <Text style={[styles.undoText, { color: colors.textMuted }]}>Done</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 20,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 4,
    gap: 6,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  reminderText: {
    fontSize: 10,
    fontWeight: '500',
  },
  undoContainer: {
    paddingLeft: 8,
  },
  undoText: {
    fontSize: 11,
    fontWeight: '500',
  },
});
