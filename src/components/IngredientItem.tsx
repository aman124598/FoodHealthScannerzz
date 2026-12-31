/**
 * IngredientItem Component
 * Color-coded ingredient row with concern dot and explanation
 */

import React, { useState } from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { getConcernColor } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { IngredientAnalysis } from '@/constants/Types';

interface IngredientItemProps {
  ingredient: IngredientAnalysis;
  isExpanded?: boolean;
}

export function IngredientItem({ ingredient, isExpanded: initialExpanded = false }: IngredientItemProps) {
  const { colors } = useTheme();
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const dotColor = getConcernColor(ingredient.concern);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => setIsExpanded(!isExpanded)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <Text style={[styles.name, { color: colors.textPrimary }]}>
          {ingredient.name}
        </Text>
      </View>

      {(isExpanded || initialExpanded) && ingredient.explanation ? (
        <Text style={[styles.explanation, { color: colors.textSecondary }]}>
          {ingredient.explanation}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  name: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  explanation: {
    fontSize: 13,
    lineHeight: 18,
    marginLeft: 20,
    marginTop: 4,
  },
});
