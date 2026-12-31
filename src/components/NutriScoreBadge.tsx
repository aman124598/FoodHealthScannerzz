/**
 * NutriScoreBadge Component
 * Pill-shaped badge showing NutriScore letter (A-E)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getNutriScoreColor } from '@/constants/Colors';

interface NutriScoreBadgeProps {
  score: string | null;
  size?: 'sm' | 'md';
}

export function NutriScoreBadge({ score, size = 'md' }: NutriScoreBadgeProps) {
  if (!score) return null;

  const color = getNutriScoreColor(score);
  const isSmall = size === 'sm';

  return (
    <View style={[
      styles.container,
      { backgroundColor: color },
      isSmall && styles.containerSmall,
    ]}>
      <Text style={[styles.prefix, isSmall && styles.textSmall]}>NutriScore</Text>
      <Text style={[styles.letter, isSmall && styles.letterSmall]}>{score}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  containerSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  prefix: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  letter: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Bold',
  },
  textSmall: {
    fontSize: 10,
  },
  letterSmall: {
    fontSize: 13,
  },
});
