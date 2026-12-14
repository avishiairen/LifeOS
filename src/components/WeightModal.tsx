import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

interface WeightModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (weight: number, unit: 'kg' | 'lbs', notes?: string) => void;
  latestWeight?: number | null;
}

export const WeightModal: React.FC<WeightModalProps> = ({
  visible,
  onClose,
  onSave,
  latestWeight,
}) => {
  const { colors } = useTheme();
  const [weight, setWeight] = useState(latestWeight ? String(latestWeight) : '');
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const [notes, setNotes] = useState('');

  const handleSave = () => {
    const parsed = parseFloat(weight);
    if (!isNaN(parsed) && parsed > 0) {
      onSave(parsed, unit, notes.trim() || undefined);
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Log Body Weight</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.subText, { color: colors.textSecondary }]}>
            Historical weights are securely stored and never overwritten.
          </Text>

          {/* Input Row */}
          <View style={styles.inputRow}>
            <TextInput
              style={[
                styles.weightInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
              placeholder="e.g. 72.5"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={setWeight}
              autoFocus
            />

            {/* Unit Toggle */}
            <View style={[styles.unitToggle, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <TouchableOpacity
                onPress={() => setUnit('kg')}
                style={[
                  styles.unitBtn,
                  unit === 'kg' && { backgroundColor: colors.accent },
                ]}
              >
                <Text style={[styles.unitText, { color: unit === 'kg' ? '#FFF' : colors.textSecondary }]}>
                  kg
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setUnit('lbs')}
                style={[
                  styles.unitBtn,
                  unit === 'lbs' && { backgroundColor: colors.accent },
                ]}
              >
                <Text style={[styles.unitText, { color: unit === 'lbs' ? '#FFF' : colors.textSecondary }]}>
                  lbs
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Notes Input */}
          <TextInput
            style={[
              styles.notesInput,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
            placeholder="Optional note (e.g., fasting, post-workout)"
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
          />

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.cancelBtn, { borderColor: colors.border }]}
            >
              <Text style={[styles.btnText, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSave}
              style={[styles.saveBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.btnText, { color: '#FFFFFF' }]}>Save Entry</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subText: {
    fontSize: 12,
    marginBottom: 16,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  weightInput: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '600',
  },
  unitToggle: {
    flexDirection: 'row',
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  unitBtn: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  unitText: {
    fontSize: 13,
    fontWeight: '700',
  },
  notesInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13,
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
