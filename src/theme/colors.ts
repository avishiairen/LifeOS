export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSubtle: string;
  accentLight: string;
  success: string;
  successSubtle: string;
  warning: string;
  warningSubtle: string;
  danger: string;
  dangerSubtle: string;
  info: string;
  infoSubtle: string;
  cardShadow: string;
  tabBar: string;
}

export const darkTheme: ThemeColors = {
  background: '#0D0F17',
  surface: '#161926',
  surfaceElevated: '#1F2436',
  border: '#2A3048',
  borderSubtle: '#1C2133',
  textPrimary: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  accent: '#6366F1',
  accentSubtle: 'rgba(99, 102, 241, 0.15)',
  accentLight: '#818CF8',
  success: '#10B981',
  successSubtle: 'rgba(16, 185, 129, 0.15)',
  warning: '#F59E0B',
  warningSubtle: 'rgba(245, 158, 11, 0.15)',
  danger: '#EF4444',
  dangerSubtle: 'rgba(239, 68, 68, 0.15)',
  info: '#38BDF8',
  infoSubtle: 'rgba(56, 189, 248, 0.15)',
  cardShadow: 'rgba(0, 0, 0, 0.4)',
  tabBar: '#121522',
};

export const lightTheme: ThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F5F9',
  border: '#E2E8F0',
  borderSubtle: '#EDF2F7',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  accent: '#4F46E5',
  accentSubtle: 'rgba(79, 70, 229, 0.1)',
  accentLight: '#6366F1',
  success: '#059669',
  successSubtle: 'rgba(5, 150, 105, 0.1)',
  warning: '#D97706',
  warningSubtle: 'rgba(217, 119, 6, 0.1)',
  danger: '#DC2626',
  dangerSubtle: 'rgba(220, 38, 38, 0.1)',
  info: '#0284C7',
  infoSubtle: 'rgba(2, 132, 199, 0.1)',
  cardShadow: 'rgba(15, 23, 42, 0.06)',
  tabBar: '#FFFFFF',
};
