/**
 * GeminiBadge Component
 * "Powered by Gemini AI" pill badge
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

interface GeminiBadgeProps {
  variant?: 'full' | 'compact';
}

export function GeminiBadge({ variant = 'full' }: GeminiBadgeProps) {
  const { isDark } = useTheme();
  
  // Gemini core brand color is a nice tech blue
  const geminiColor = '#1A73E8';

  return (
    <View style={[
      styles.container,
      { backgroundColor: isDark ? 'rgba(26, 115, 232, 0.15)' : 'rgba(26, 115, 232, 0.08)' }
    ]}>
      <Text style={styles.emoji}>✨</Text>
      <Text style={[styles.text, { color: geminiColor }]}>
        {variant === 'full' ? 'Powered by Gemini AI' : 'Gemini AI'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  emoji: {
    fontSize: 14,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    fontStyle: 'italic',
  },
});
