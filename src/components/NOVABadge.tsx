/**
 * NOVABadge Component
 * Pill-shaped badge showing NOVA processing level (1-4)
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getNovaColor, getNovaLabel } from '@/constants/Colors';

interface NOVABadgeProps {
  level: number | null;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export function NOVABadge({ level, size = 'md', showLabel = false }: NOVABadgeProps) {
  if (level === null || level === undefined) return null;

  const color = getNovaColor(level);
  const label = getNovaLabel(level);
  const isSmall = size === 'sm';

  return (
    <View style={[
      styles.container,
      { backgroundColor: color },
      isSmall && styles.containerSmall,
    ]}>
      <Text style={[styles.prefix, isSmall && styles.textSmall]}>NOVA</Text>
      <Text style={[styles.number, isSmall && styles.numberSmall]}>{level}</Text>
      {showLabel && (
        <Text style={[styles.label, isSmall && styles.textSmall]}> - {label}</Text>
      )}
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
    gap: 4,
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
  number: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Bold',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
  },
  textSmall: {
    fontSize: 10,
  },
  numberSmall: {
    fontSize: 13,
  },
});
