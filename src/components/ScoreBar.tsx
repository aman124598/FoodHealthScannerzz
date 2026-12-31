/**
 * ScoreBar Component
 * Premium progress indicator with thin track, fill, and drop shadow marker
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { getRatingColor } from '@/constants/Colors';

interface ScoreBarProps {
  label: string;
  value: string;
  percentage: number; // 0-100
  color?: string;
}

export function ScoreBar({ label, value, percentage, color }: ScoreBarProps) {
  const { colors } = useTheme();
  const barColor = color || getRatingColor(percentage / 20); // Map 0-100 to 0-5 for color

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.textPrimary }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.textSecondary }]}>{value}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.min(100, Math.max(0, percentage))}%`,
              backgroundColor: barColor,
            },
          ]}
        />
        <View
          style={[
            styles.dot,
            {
              left: `${Math.min(97, Math.max(3, percentage))}%`,
              backgroundColor: barColor,
              shadowColor: colors.shadowColor,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.1,
  },
  value: {
    fontSize: 14,
    fontWeight: '700',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'visible',
    position: 'relative',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    opacity: 0.95,
  },
  dot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    top: -4,
    marginLeft: -7,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
});
