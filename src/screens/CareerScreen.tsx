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
import { InternshipApplication, ApplicationStatus } from '../types';
import { CareerService } from '../services/careerService';
import { useTheme } from '../theme/ThemeContext';
import { getTodayDateString } from '../utils/uuid';

export const CareerScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const todayStr = getTodayDateString();

  const [applications, setApplications] = useState<InternshipApplication[]>([]);
  const [pipelineCounts, setPipelineCounts] = useState<Record<ApplicationStatus, number>>({
    applied: 0,
    screening: 0,
    technical: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
  });

  const [filterStatus, setFilterStatus] = useState<ApplicationStatus | 'all'>('all');
  const [modalVisible, setModalVisible] = useState(false);

  // Form
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [appliedDate, setAppliedDate] = useState(todayStr);
  const [status, setStatus] = useState<ApplicationStatus>('applied');
  const [followUpDate, setFollowUpDate] = useState('');
  const [link, setLink] = useState('');
  const [notes, setNotes] = useState('');

  const loadData = async () => {
    try {
      const [apps, counts] = await Promise.all([
        CareerService.getApplications(),
        CareerService.getPipelineCounts(),
      ]);
      setApplications(apps);
      setPipelineCounts(counts);
    } catch (e) {
      console.error('Error loading career data:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleSave = async () => {
    if (!company.trim() || !role.trim()) return;

    await CareerService.createApplication({
      company: company.trim(),
      role: role.trim(),
      applied_date: appliedDate,
      status,
      follow_up_date: followUpDate.trim() || null,
      link: link.trim() || null,
      notes: notes.trim() || null,
    });

    setCompany('');
    setRole('');
    setNotes('');
    setModalVisible(false);
    await loadData();
  };

  const handleStatusChange = async (id: string, newStatus: ApplicationStatus) => {
    await CareerService.updateApplicationStatus(id, newStatus);
    await loadData();
  };

  const getStatusColor = (s: ApplicationStatus) => {
    switch (s) {
      case 'offer':
        return '#10B981';
      case 'interview':
        return '#8B5CF6';
      case 'technical':
        return '#3B82F6';
      case 'screening':
        return '#F59E0B';
      case 'rejected':
        return '#EF4444';
      case 'applied':
      default:
        return '#6B7280';
    }
  };

  const filteredApps =
    filterStatus === 'all'
      ? applications
      : applications.filter((a) => a.status === filterStatus);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={[styles.headerSub, { color: colors.accentLight }]}>CAREER & INTERNSHIPS</Text>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Application Tracker</Text>
        </View>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.accent }]}
        >
          <Ionicons name="add" size={16} color="#FFF" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Pipeline Summary Bar */}
      <View style={styles.pipelineBar}>
        {(['applied', 'screening', 'interview', 'offer'] as ApplicationStatus[]).map((st) => (
          <View key={st} style={[styles.pipelineCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.pipelineCount, { color: getStatusColor(st) }]}>
              {pipelineCounts[st] || 0}
            </Text>
            <Text style={[styles.pipelineLabel, { color: colors.textMuted }]}>{st.toUpperCase()}</Text>
          </View>
        ))}
      </View>

      {/* Filter Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        {(['all', 'applied', 'screening', 'technical', 'interview', 'offer', 'rejected'] as const).map(
          (st) => (
            <TouchableOpacity
              key={st}
              onPress={() => setFilterStatus(st as any)}
              style={[
                styles.chip,
                {
                  backgroundColor: filterStatus === st ? colors.accent : colors.surface,
                  borderColor: filterStatus === st ? colors.accent : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: filterStatus === st ? '#FFF' : colors.textSecondary },
                ]}
              >
                {st.toUpperCase()}
              </Text>
            </TouchableOpacity>
          )
        )}
      </ScrollView>

      {/* Applications List */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {filteredApps.map((app) => (
          <View key={app.id} style={[styles.appCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.appHeaderRow}>
              <View>
                <Text style={[styles.companyText, { color: colors.textPrimary }]}>{app.company}</Text>
                <Text style={[styles.roleText, { color: colors.textSecondary }]}>{app.role}</Text>
              </View>

              {/* Status Badge */}
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(app.status) + '22' }]}>
                <Text style={[styles.statusText, { color: getStatusColor(app.status) }]}>
                  {app.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.appMetaRow}>
              <Text style={[styles.appliedDate, { color: colors.textMuted }]}>
                Applied: {app.applied_date}
              </Text>
              {app.follow_up_date && (
                <Text style={[styles.followUpDate, { color: colors.accentLight }]}>
                  Follow-up: {app.follow_up_date}
                </Text>
              )}
            </View>

            {app.notes && <Text style={[styles.notes, { color: colors.textSecondary }]}>"{app.notes}"</Text>}

            {/* Quick Status Advance Strip */}
            <View style={[styles.advanceStrip, { borderTopColor: colors.borderSubtle }]}>
              {(['screening', 'interview', 'offer', 'rejected'] as ApplicationStatus[]).map((nextSt) => (
                <TouchableOpacity
                  key={nextSt}
                  onPress={() => handleStatusChange(app.id, nextSt)}
                  style={[
                    styles.advanceBtn,
                    app.status === nextSt && { backgroundColor: getStatusColor(nextSt) + '25', borderColor: getStatusColor(nextSt) },
                  ]}
                >
                  <Text style={[styles.advanceBtnText, { color: app.status === nextSt ? getStatusColor(nextSt) : colors.textMuted }]}>
                    {nextSt.slice(0, 4)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {filteredApps.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="briefcase-outline" size={36} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No applications found</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Track your internship applications and follow-ups systematic and structured.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>New Application</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>COMPANY</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. OpenAI, Google, Stripe"
              placeholderTextColor={colors.textMuted}
              value={company}
              onChangeText={setCompany}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>ROLE</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
              placeholder="e.g. Software Engineer Intern"
              placeholderTextColor={colors.textMuted}
              value={role}
              onChangeText={setRole}
            />

            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>APPLIED DATE</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                  value={appliedDate}
                  onChangeText={setAppliedDate}
                />
              </View>

              <View style={styles.col}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>FOLLOW-UP DATE</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={followUpDate}
                  onChangeText={setFollowUpDate}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: colors.textSecondary }]}>NOTES / REFERRAL</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, color: colors.textPrimary, height: 60 }]}
              placeholder="e.g. Referred by engineer, submitted resume v3"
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
                <Text style={[styles.btnText, { color: '#FFF' }]}>Add Application</Text>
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
  pipelineBar: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    gap: 8,
    marginBottom: 12,
  },
  pipelineCard: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  pipelineCount: {
    fontSize: 18,
    fontWeight: '800',
  },
  pipelineLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  chipsScroll: {
    paddingHorizontal: 18,
    gap: 8,
    paddingBottom: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  appCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  appHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  companyText: {
    fontSize: 16,
    fontWeight: '700',
  },
  roleText: {
    fontSize: 13,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  appMetaRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 6,
  },
  appliedDate: {
    fontSize: 11,
  },
  followUpDate: {
    fontSize: 11,
    fontWeight: '600',
  },
  notes: {
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 10,
  },
  advanceStrip: {
    flexDirection: 'row',
    gap: 6,
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 6,
  },
  advanceBtn: {
    flex: 1,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  advanceBtnText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  emptyState: {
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
