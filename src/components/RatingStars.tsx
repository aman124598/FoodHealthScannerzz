/**
 * RatingStars Component
 * Displays filled/half/empty stars based on rating value
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getRatingColor } from '@/constants/Colors';

interface RatingStarsProps {
  rating: number;
  size?: 'lg' | 'sm' | 'md';
  showNumeric?: boolean;
}

const STAR_SIZES = {
  sm: 12,
  md: 20,
  lg: 40,
};

export function RatingStars({ rating, size = 'md', showNumeric = false }: RatingStarsProps) {
  const starSize = STAR_SIZES[size];
  const color = getRatingColor(rating);
  const stars = [];

  for (let i = 1; i <= 5; i++) {
    if (rating >= i) {
      stars.push(
        <MaterialIcons key={i} name="star" size={starSize} color={color} />
      );
    } else if (rating >= i - 0.5) {
      stars.push(
        <MaterialIcons key={i} name="star-half" size={starSize} color={color} />
      );
    } else {
      stars.push(
        <MaterialIcons key={i} name="star-outline" size={starSize} color={color} style={{ opacity: 0.3 }} />
      );
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.starsRow}>{stars}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
  },
});
