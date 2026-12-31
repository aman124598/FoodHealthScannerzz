/**
 * KeyPointsList Component
 * Bullet list for key positives (green) and key concerns (yellow/red)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

interface KeyPointsListProps {
  type: 'positive' | 'concern';
  items: string[];
  maxItems?: number;
}

export function KeyPointsList({ type, items, maxItems = 3 }: KeyPointsListProps) {
  const { colors } = useTheme();

  if (!items || items.length === 0) return null;

  const isPositive = type === 'positive';
  const icon = isPositive ? '✅' : '⚠️';
  const bulletColor = isPositive ? Colors.green : Colors.yellow;
  const title = isPositive ? 'Key Positives' : 'Key Concerns';
  const displayItems = items.slice(0, maxItems);

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {icon}  {title}
      </Text>
      {displayItems.map((item, index) => (
        <View key={index} style={styles.bulletRow}>
          <View style={[styles.bullet, { backgroundColor: bulletColor }]} />
          <Text style={[styles.text, { color: colors.textSecondary }]}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingLeft: 4,
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
  },
});
