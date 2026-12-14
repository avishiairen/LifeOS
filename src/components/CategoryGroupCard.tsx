import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Category, Task, TaskCompletion } from '../types';
import { useTheme } from '../theme/ThemeContext';
import { TaskItem } from './TaskItem';

interface CategoryGroupCardProps {
  category: Category;
  tasksWithCompletions: { task: Task; completion: TaskCompletion | null }[];
  onToggleTask: (taskId: string) => void;
  onLongPressTask?: (task: Task) => void;
}

export const CategoryGroupCard: React.FC<CategoryGroupCardProps> = ({
  category,
  tasksWithCompletions,
  onToggleTask,
  onLongPressTask,
}) => {
  const { colors } = useTheme();

  if (tasksWithCompletions.length === 0) {
    return null;
  }

  const completedCount = tasksWithCompletions.filter((t) => t.completion !== null).length;
  const totalCount = tasksWithCompletions.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  // Map category icon name to Ionicons
  const getIconName = (icon: string): any => {
    switch (icon.toLowerCase()) {
      case 'sparkles':
        return 'sparkles';
      case 'barbell':
        return 'barbell-outline';
      case 'book':
        return 'book-outline';
      case 'clipboard':
        return 'clipboard-outline';
      case 'briefcase':
        return 'briefcase-outline';
      case 'heart':
        return 'heart-outline';
      case 'wallet':
        return 'wallet-outline';
      case 'code':
        return 'code-slash-outline';
      default:
        return 'list-outline';
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Category Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconCircle, { backgroundColor: category.color + '22' }]}>
            <Ionicons name={getIconName(category.icon)} size={16} color={category.color} />
          </View>
          <Text style={[styles.categoryTitle, { color: colors.textPrimary }]}>
            {category.name.toUpperCase()}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {completedCount}/{totalCount}
          </Text>
        </View>
      </View>

      {/* Category Mini Progress Bar */}
      <View style={[styles.progressBarTrack, { backgroundColor: colors.borderSubtle }]}>
        <View
          style={[
            styles.progressBarFill,
            { width: `${progress * 100}%`, backgroundColor: category.color },
          ]}
        />
      </View>

      {/* Task List */}
      <View style={styles.tasksContainer}>
        {tasksWithCompletions.map(({ task, completion }) => (
          <TaskItem
            key={task.id}
            task={task}
            completion={completion}
            onToggle={onToggleTask}
            onLongPress={onLongPressTask}
            categoryColor={category.color}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressBarTrack: {
    height: 4,
    borderRadius: 2,
    marginBottom: 12,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  tasksContainer: {
    marginTop: 2,
  },
});
