import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { DayHeatmapData } from '../types';
import { useTheme } from '../theme/ThemeContext';

interface HeatmapGridProps {
  data: DayHeatmapData[];
}

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({ data }) => {
  const { colors } = useTheme();

  // Color mapping based on level (0 - 4)
  const getBoxColor = (level: number): string => {
    switch (level) {
      case 4:
        return '#10B981'; // vibrant emerald
      case 3:
        return '#34D399'; // medium green
      case 2:
        return '#6EE7B7'; // light green
      case 1:
        return '#A7F3D0'; // pale green
      case 0:
      default:
        return colors.surfaceElevated;
    }
  };

  // Group into weeks of 7 days
  const weeks: DayHeatmapData[][] = [];
  for (let i = 0; i < data.length; i += 7) {
    weeks.push(data.slice(i, i + 7));
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>CONSISTENCY HEATMAP</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Past 4 Weeks</Text>
      </View>

      <View style={styles.gridContainer}>
        {weeks.map((week, wIdx) => (
          <View key={wIdx} style={styles.weekColumn}>
            {week.map((day) => (
              <View
                key={day.date}
                style={[
                  styles.dayBox,
                  {
                    backgroundColor: getBoxColor(day.level),
                    borderColor: colors.borderSubtle,
                  },
                ]}
              />
            ))}
          </View>
        ))}
      </View>

      {/* Legend */}
      <View style={styles.legendRow}>
        <Text style={[styles.legendText, { color: colors.textMuted }]}>Less</Text>
        <View style={[styles.legendBox, { backgroundColor: colors.surfaceElevated }]} />
        <View style={[styles.legendBox, { backgroundColor: '#A7F3D0' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#6EE7B7' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#34D399' }]} />
        <View style={[styles.legendBox, { backgroundColor: '#10B981' }]} />
        <Text style={[styles.legendText, { color: colors.textMuted }]}>More</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  subtitle: {
    fontSize: 11,
  },
  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  weekColumn: {
    flex: 1,
    gap: 6,
  },
  dayBox: {
    aspectRatio: 1,
    borderRadius: 5,
    borderWidth: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '500',
  },
  legendBox: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
