import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Switch,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Category, Subcategory, Task, FrequencyType, TimeOfDay, TargetType } from '../types';
import { TaskService } from '../services/taskService';
import { useTheme } from '../theme/ThemeContext';

export const CategoryManagerScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  // Modals
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('sparkles');
  const [catColor, setCatColor] = useState('#8B5CF6');

  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskTargetType, setTaskTargetType] = useState<TargetType>('boolean');
  const [taskTargetVal, setTaskTargetVal] = useState('1');
  const [taskTargetUnit, setTaskTargetUnit] = useState('');
  const [taskFreq, setTaskFreq] = useState<FrequencyType>('daily');
  const [taskTimeOfDay, setTaskTimeOfDay] = useState<TimeOfDay>('anytime');
  const [taskShowOnToday, setTaskShowOnToday] = useState(true);

  // Subcategory Modal
  const [subModalVisible, setSubModalVisible] = useState(false);
  const [subName, setSubName] = useState('');

  const loadData = async () => {
    try {
      const cats = await TaskService.getCategories();
      setCategories(cats);
      if (cats.length > 0) {
        const currentCat = selectedCategory
          ? cats.find((c) => c.id === selectedCategory.id) || cats[0]
          : cats[0];
        setSelectedCategory(currentCat);
        const [subs, catTasks] = await Promise.all([
          TaskService.getSubcategories(currentCat.id),
          TaskService.getTasks(currentCat.id),
        ]);
        setSubcategories(subs);
        setTasks(catTasks);
      }
    } catch (e) {
      console.error('Error loading category manager:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleSelectCategory = async (cat: Category) => {
    setSelectedCategory(cat);
    const [subs, catTasks] = await Promise.all([
      TaskService.getSubcategories(cat.id),
      TaskService.getTasks(cat.id),
    ]);
    setSubcategories(subs);
    setTasks(catTasks);
  };

  const handleCreateCategory = async () => {
    if (!catName.trim()) return;
    const newCat = await TaskService.createCategory({
      name: catName.trim(),
      icon: catIcon,
      color: catColor,
    });
    setCatName('');
    setCategoryModalVisible(false);
    await loadData();
    await handleSelectCategory(newCat);
  };

  const handleDeleteCategory = (catId: string, catName: string) => {
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${catName}" and all its tasks?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await TaskService.deleteCategory(catId);
            await loadData();
          },
        },
      ]
    );
  };

  const handleCreateSubcategory = async () => {
    if (!selectedCategory || !subName.trim()) return;
    await TaskService.createSubcategory(selectedCategory.id, subName.trim());
    setSubName('');
    setSubModalVisible(false);
    const subs = await TaskService.getSubcategories(selectedCategory.id);
    setSubcategories(subs);
  };

  const handleDeleteSubcategory = async (subId: string) => {
    await TaskService.deleteSubcategory(subId);
    if (selectedCategory) {
      const subs = await TaskService.getSubcategories(selectedCategory.id);
      setSubcategories(subs);
    }
  };

  const handleOpenTaskModal = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setTaskTitle(task.title);
      setTaskTargetType(task.target_type);
      setTaskTargetVal(String(task.target_value));
      setTaskTargetUnit(task.target_unit || '');
      setTaskFreq(task.schedule?.frequency_type || 'daily');
      setTaskTimeOfDay(task.schedule?.time_of_day || 'anytime');
      setTaskShowOnToday(task.show_on_today);
    } else {
      setEditingTask(null);
      setTaskTitle('');
      setTaskTargetType('boolean');
      setTaskTargetVal('1');
      setTaskTargetUnit('');
      setTaskFreq('daily');
      setTaskTimeOfDay('anytime');
      setTaskShowOnToday(true);
    }
    setTaskModalVisible(true);
  };

  const handleSaveTask = async () => {
    if (!selectedCategory || !taskTitle.trim()) return;

    if (editingTask) {
      await TaskService.updateTask(editingTask.id, {
        title: taskTitle.trim(),
        target_type: taskTargetType,
        target_value: parseFloat(taskTargetVal) || 1,
        target_unit: taskTargetUnit.trim() || null,
        frequency_type: taskFreq,
        time_of_day: taskTimeOfDay,
        show_on_today: taskShowOnToday,
      });
    } else {
      await TaskService.createTask({
        category_id: selectedCategory.id,
        title: taskTitle.trim(),
        target_type: taskTargetType,
        target_value: parseFloat(taskTargetVal) || 1,
        target_unit: taskTargetUnit.trim() || null,
        frequency_type: taskFreq,
        time_of_day: taskTimeOfDay,
        show_on_today: taskShowOnToday,
      });
    }

    setTaskModalVisible(false);
    const catTasks = await TaskService.getTasks(selectedCategory.id);
    setTasks(catTasks);
  };

  const handleDeleteTask = async (taskId: string) => {
    await TaskService.deleteTask(taskId);
    if (selectedCategory) {
      const catTasks = await TaskService.getTasks(selectedCategory.id);
      setTasks(catTasks);
    }
  };

  const handleMoveTask = async (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= tasks.length) return;

    const reordered = [...tasks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(newIdx, 0, moved);
    setTasks(reordered);

    await TaskService.reorderTasks(reordered.map((t) => t.id));
  };

  const availableIcons = ['sparkles', 'barbell', 'book', 'clipboard', 'briefcase', 'heart', 'wallet', 'code'];
  const availableColors = ['#8B5CF6', '#10B981', '#3B82F6', '#F59E0B', '#EC4899', '#14B8A6', '#6366F1'];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>CUSTOM OPERATING SYSTEM</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Category Manager</Text>
        </View>
        <TouchableOpacity
          onPress={() => setCategoryModalVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="add" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>New Cat</Text>
        </TouchableOpacity>
      </View>

      {/* Categories Horizontal Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
        {categories.map((cat) => {
          const isSelected = selectedCategory?.id === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => handleSelectCategory(cat)}
              style={[
                styles.catPill,
                {
                  backgroundColor: isSelected ? cat.color + '22' : colors.surface,
                  borderColor: isSelected ? cat.color : colors.border,
                },
              ]}
            >
              <View style={[styles.pillDot, { backgroundColor: cat.color }]} />
              <Text style={[styles.pillText, { color: isSelected ? colors.textPrimary : colors.textSecondary }]}>
                {cat.name}
              </Text>
              {!cat.is_system && isSelected && (
                <TouchableOpacity
                  onPress={() => handleDeleteCategory(cat.id, cat.name)}
                  style={styles.pillDelete}
                >
                  <Ionicons name="close-circle" size={14} color="#EF4444" />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {selectedCategory && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Category Banner */}
          <View style={[styles.selectedBanner, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.bannerLeft}>
              <View style={[styles.iconCircle, { backgroundColor: selectedCategory.color + '22' }]}>
                <Ionicons name="folder-outline" size={18} color={selectedCategory.color} />
              </View>
              <View>
                <Text style={[styles.bannerTitle, { color: colors.textPrimary }]}>
                  {selectedCategory.name}
                </Text>
                <Text style={[styles.bannerSub, { color: colors.textMuted }]}>
                  {tasks.length} total tasks configured
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => handleOpenTaskModal()}
              style={[styles.addTaskBtn, { backgroundColor: colors.accent }]}
            >
              <Ionicons name="add" size={14} color="#FFF" />
              <Text style={styles.addTaskText}>Add Task</Text>
            </TouchableOpacity>
          </View>

          {/* Subcategories Strip */}
          <View style={styles.subHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>SUBCATEGORIES</Text>
            <TouchableOpacity onPress={() => setSubModalVisible(true)}>
              <Text style={[styles.addSubLink, { color: colors.accentLight }]}>+ Add Subcategory</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.subcategoriesWrap}>
            {subcategories.map((sub) => (
              <View key={sub.id} style={[styles.subPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Text style={[styles.subPillText, { color: colors.textSecondary }]}>{sub.name}</Text>
                <TouchableOpacity onPress={() => handleDeleteSubcategory(sub.id)}>
                  <Ionicons name="close" size={12} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
            {subcategories.length === 0 && (
              <Text style={[styles.emptySubHint, { color: colors.textMuted }]}>
                Optional: Group tasks into subroutines (e.g. Skincare, LeetCode, Project).
              </Text>
            )}
          </View>

          {/* Tasks List */}
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: 18 }]}>
            CONFIGURED TASKS
          </Text>

          {tasks.map((t, idx) => (
            <View
              key={t.id}
              style={[styles.taskRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              {/* Reorder Buttons */}
              <View style={styles.reorderCol}>
                <TouchableOpacity
                  disabled={idx === 0}
                  onPress={() => handleMoveTask(idx, 'up')}
                  style={[styles.moveBtn, idx === 0 && { opacity: 0.3 }]}
                >
                  <Ionicons name="chevron-up" size={14} color={colors.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={idx === tasks.length - 1}
                  onPress={() => handleMoveTask(idx, 'down')}
                  style={[styles.moveBtn, idx === tasks.length - 1 && { opacity: 0.3 }]}
                >
                  <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Task Details */}
              <View style={styles.taskContentCol}>
                <Text style={[styles.taskItemTitle, { color: colors.textPrimary }]}>{t.title}</Text>
                <View style={styles.taskItemMeta}>
                  <View style={[styles.metaBadge, { backgroundColor: colors.surfaceElevated }]}>
                    <Text style={[styles.metaBadgeText, { color: colors.textSecondary }]}>
                      {t.schedule?.frequency_type.toUpperCase()}
                    </Text>
                  </View>

                  {t.schedule?.time_of_day !== 'anytime' && (
                    <View style={[styles.metaBadge, { backgroundColor: colors.surfaceElevated }]}>
                      <Text style={[styles.metaBadgeText, { color: colors.textSecondary }]}>
                        {t.schedule?.time_of_day.toUpperCase()}
                      </Text>
                    </View>
                  )}

                  {t.target_type !== 'boolean' && (
                    <View style={[styles.metaBadge, { backgroundColor: colors.accentSubtle }]}>
                      <Text style={[styles.metaBadgeText, { color: colors.accentLight }]}>
                        Target: {t.target_value} {t.target_unit || ''}
                      </Text>
                    </View>
                  )}

                  <Text style={[styles.todayFlag, { color: t.show_on_today ? colors.success : colors.textMuted }]}>
                    {t.show_on_today ? '• On Today' : '• Hidden'}
                  </Text>
                </View>
              </View>

              {/* Actions */}
              <View style={styles.actionsCol}>
                <TouchableOpacity onPress={() => handleOpenTaskModal(t)} style={styles.actionIconBtn}>
                  <Ionicons name="pencil" size={14} color={colors.accentLight} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteTask(t.id)} style={styles.actionIconBtn}>
                  <Ionicons name="trash-outline" size={14} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>
          ))}

          {tasks.length === 0 && (
            <View style={[styles.emptyTasksCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons name="list-outline" size={32} color={colors.textMuted} />
              <Text style={[styles.emptyTasksTitle, { color: colors.textPrimary }]}>No tasks in this category</Text>
              <Text style={[styles.emptyTasksSub, { color: colors.textSecondary }]}>
                Add custom tasks, recurring schedules, and targets to populate this category.
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* CREATE CATEGORY MODAL */}
      <Modal visible={categoryModalVisible} animationType="slide" transparent onRequestClose={() => setCategoryModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Category</Text>
              <TouchableOpacity onPress={() => setCategoryModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>CATEGORY NAME</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. Reading, Finance, Languages"
              placeholderTextColor={colors.textMuted}
              value={catName}
              onChangeText={setCatName}
            />

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>SELECT COLOR</Text>
            <View style={styles.paletteRow}>
              {availableColors.map((color) => (
                <TouchableOpacity
                  key={color}
                  onPress={() => setCatColor(color)}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: color },
                    catColor === color && styles.colorSelected,
                  ]}
                />
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setCategoryModalVisible(false)}
                style={[styles.modalCancel, { borderColor: colors.border }]}
              >
                <Text style={[styles.modalBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateCategory}
                style={[styles.modalSave, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.modalBtnText, { color: '#FFF' }]}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CREATE/EDIT TASK MODAL */}
      <Modal visible={taskModalVisible} animationType="slide" transparent onRequestClose={() => setTaskModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                {editingTask ? 'Edit Task' : 'New Task'}
              </Text>
              <TouchableOpacity onPress={() => setTaskModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>TASK TITLE</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. AM Routine, Read 20 Pages, Solve 2 LC"
              placeholderTextColor={colors.textMuted}
              value={taskTitle}
              onChangeText={setTaskTitle}
            />

            {/* Target Type */}
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>TARGET TYPE</Text>
            <View style={styles.targetTypeRow}>
              {(['boolean', 'count', 'duration'] as TargetType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTaskTargetType(t)}
                  style={[
                    styles.targetTypeBtn,
                    {
                      backgroundColor: taskTargetType === t ? colors.accent : colors.surfaceElevated,
                      borderColor: taskTargetType === t ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.targetTypeText, { color: taskTargetType === t ? '#FFF' : colors.textSecondary }]}>
                    {t.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {taskTargetType !== 'boolean' && (
              <View style={styles.targetValRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>TARGET VALUE</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                    keyboardType="numeric"
                    value={taskTargetVal}
                    onChangeText={setTaskTargetVal}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>UNIT (e.g. pages, mins)</Text>
                  <TextInput
                    style={[styles.modalInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                    placeholder="problems"
                    placeholderTextColor={colors.textMuted}
                    value={taskTargetUnit}
                    onChangeText={setTaskTargetUnit}
                  />
                </View>
              </View>
            )}

            {/* Recurrence Schedule */}
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>RECURRING SCHEDULE</Text>
            <View style={styles.targetTypeRow}>
              {(['daily', 'weekdays', 'specific_days'] as FrequencyType[]).map((f) => (
                <TouchableOpacity
                  key={f}
                  onPress={() => setTaskFreq(f)}
                  style={[
                    styles.targetTypeBtn,
                    {
                      backgroundColor: taskFreq === f ? colors.accent : colors.surfaceElevated,
                      borderColor: taskFreq === f ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.targetTypeText, { color: taskFreq === f ? '#FFF' : colors.textSecondary }]}>
                    {f.replace('_', ' ').toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Time of Day */}
            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>TIME OF DAY</Text>
            <View style={styles.targetTypeRow}>
              {(['morning', 'evening', 'anytime'] as TimeOfDay[]).map((tod) => (
                <TouchableOpacity
                  key={tod}
                  onPress={() => setTaskTimeOfDay(tod)}
                  style={[
                    styles.targetTypeBtn,
                    {
                      backgroundColor: taskTimeOfDay === tod ? colors.accent : colors.surfaceElevated,
                      borderColor: taskTimeOfDay === tod ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.targetTypeText, { color: taskTimeOfDay === tod ? '#FFF' : colors.textSecondary }]}>
                    {tod.toUpperCase()}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Show on Today switch */}
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.textPrimary }]}>Show on Today Screen</Text>
              <Switch
                value={taskShowOnToday}
                onValueChange={setTaskShowOnToday}
                trackColor={{ false: colors.border, true: colors.accent }}
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setTaskModalVisible(false)}
                style={[styles.modalCancel, { borderColor: colors.border }]}
              >
                <Text style={[styles.modalBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveTask}
                style={[styles.modalSave, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.modalBtnText, { color: '#FFF' }]}>Save Task</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CREATE SUBCATEGORY MODAL */}
      <Modal visible={subModalVisible} animationType="slide" transparent onRequestClose={() => setSubModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Subcategory</Text>
              <TouchableOpacity onPress={() => setSubModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.modalLabel, { color: colors.textSecondary }]}>NAME</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. Skincare, LeetCode, Night Routine"
              placeholderTextColor={colors.textMuted}
              value={subName}
              onChangeText={setSubName}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setSubModalVisible(false)}
                style={[styles.modalCancel, { borderColor: colors.border }]}
              >
                <Text style={[styles.modalBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateSubcategory}
                style={[styles.modalSave, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.modalBtnText, { color: '#FFF' }]}>Add</Text>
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
    fontSize: 11,
    fontWeight: '700',
  },
  catScroll: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 10,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pillDelete: {
    marginLeft: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  bannerSub: {
    fontSize: 11,
  },
  addTaskBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addTaskText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  addSubLink: {
    fontSize: 11,
    fontWeight: '700',
  },
  subcategoriesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  subPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  subPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptySubHint: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  reorderCol: {
    marginRight: 8,
    alignItems: 'center',
    gap: 2,
  },
  moveBtn: {
    padding: 2,
  },
  taskContentCol: {
    flex: 1,
  },
  taskItemTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  taskItemMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
    alignItems: 'center',
  },
  metaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  metaBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  todayFlag: {
    fontSize: 10,
    fontWeight: '600',
  },
  actionsCol: {
    flexDirection: 'row',
    gap: 10,
    marginLeft: 8,
  },
  actionIconBtn: {
    padding: 4,
  },
  emptyTasksCard: {
    padding: 30,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  emptyTasksTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  emptyTasksSub: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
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
  modalLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  modalInput: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 10,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  colorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  colorSelected: {
    borderWidth: 2,
    borderColor: '#FFF',
  },
  targetTypeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  targetTypeBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  targetTypeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  targetValRow: {
    flexDirection: 'row',
    gap: 10,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalSave: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
