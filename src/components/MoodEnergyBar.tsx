import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

interface MoodEnergyBarProps {
  mood: number | null;
  energy: number | null;
  onSelectMood: (val: number) => void;
  onSelectEnergy: (val: number) => void;
  onOpenNotes: () => void;
  hasNotes: boolean;
}

export const MoodEnergyBar: React.FC<MoodEnergyBarProps> = ({
  mood,
  energy,
  onSelectMood,
  onSelectEnergy,
  onOpenNotes,
  hasNotes,
}) => {
  const { colors } = useTheme();

  const moodLevels = [
    { val: 1, label: 'Low', icon: 'sad-outline', color: '#EF4444' },
    { val: 2, label: 'Meh', icon: 'remove-circle-outline', color: '#F97316' },
    { val: 3, label: 'Steady', icon: 'radio-button-on-outline', color: '#EAB308' },
    { val: 4, label: 'Good', icon: 'happy-outline', color: '#10B981' },
    { val: 5, label: 'Peak', icon: 'sunny-outline', color: '#6366F1' },
  ];

  const energyLevels = [1, 2, 3, 4, 5];

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {/* Mood Row */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>MOOD</Text>
          {mood && (
            <Text style={[styles.selectedLabel, { color: colors.textMuted }]}>
              {moodLevels.find((m) => m.val === mood)?.label}
            </Text>
          )}
        </View>

        <View style={styles.optionsRow}>
          {moodLevels.map((item) => {
            const isSelected = mood === item.val;
            return (
              <TouchableOpacity
                key={item.val}
                activeOpacity={0.7}
                onPress={() => onSelectMood(item.val)}
                style={[
                  styles.circleBtn,
                  {
                    backgroundColor: isSelected ? item.color + '25' : colors.surfaceElevated,
                    borderColor: isSelected ? item.color : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={item.icon as any}
                  size={16}
                  color={isSelected ? item.color : colors.textMuted}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Energy Row */}
      <View style={[styles.section, { borderTopWidth: 1, borderTopColor: colors.borderSubtle, paddingTop: 10, marginTop: 10 }]}>
        <View style={styles.labelRow}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>ENERGY</Text>
          <Text style={[styles.selectedLabel, { color: colors.textMuted }]}>
            {energy ? `Level ${energy}/5` : 'Not set'}
          </Text>
        </View>

        <View style={styles.optionsRow}>
          {energyLevels.map((val) => {
            const isSelected = energy === val;
            return (
              <TouchableOpacity
                key={val}
                activeOpacity={0.7}
                onPress={() => onSelectEnergy(val)}
                style={[
                  styles.energyPill,
                  {
                    backgroundColor: isSelected ? colors.accent : colors.surfaceElevated,
                    borderColor: isSelected ? colors.accent : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="flash"
                  size={11}
                  color={isSelected ? '#FFFFFF' : colors.textMuted}
                />
                <Text
                  style={[
                    styles.energyText,
                    { color: isSelected ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {val}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Daily Notes Quick Tap */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onOpenNotes}
        style={[
          styles.notesButton,
          {
            backgroundColor: hasNotes ? colors.accentSubtle : colors.surfaceElevated,
            borderColor: hasNotes ? colors.accentLight : colors.border,
          },
        ]}
      >
        <Ionicons
          name={hasNotes ? 'document-text' : 'document-text-outline'}
          size={14}
          color={hasNotes ? colors.accentLight : colors.textSecondary}
        />
        <Text
          style={[
            styles.notesBtnText,
            { color: hasNotes ? colors.accentLight : colors.textSecondary },
          ]}
        >
          {hasNotes ? 'View Daily Notes' : 'Add Daily Notes'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
  },
  section: {
    marginBottom: 2,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  selectedLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  circleBtn: {
    flex: 1,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  energyPill: {
    flex: 1,
    height: 32,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
  },
  energyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  notesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 12,
  },
  notesBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
