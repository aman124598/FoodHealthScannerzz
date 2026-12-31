/**
 * MostScannedCard Component
 * Circular thumbnail card for popular products grid
 */

import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet, Image } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { RatingStars } from '@/components/RatingStars';
import { Colors } from '@/constants/Colors';


interface MostScannedCardProps {
  productName: string;
  rating: number;
  scanCount: number;
  imageUri: string | null;
  onPress: () => void;
}

const FOOD_EMOJIS = ['🥗', '🍞', '🥫', '🧀', '🥛', '🍪', '🥣', '🍕'];

export function MostScannedCard({
  productName,
  rating,
  scanCount,
  imageUri,
  onPress,
}: MostScannedCardProps) {
  const { colors, isDark } = useTheme();

  // Get a consistent emoji based on product name hash
  const emojiIndex = productName.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % FOOD_EMOJIS.length;
  const placeholderEmoji = FOOD_EMOJIS[emojiIndex];

  const truncatedName = productName.length > 8 ? productName.substring(0, 7) + '…' : productName;

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={[
        styles.imageCircle,
        {
          backgroundColor: isDark ? colors.surfaceSecondary : '#E8F7ED',
          borderColor: isDark ? colors.border : '#D6EFE3',
        }
      ]}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} />
        ) : (
          <Text style={styles.emoji}>{placeholderEmoji}</Text>
        )}
      </View>

      <Text
        style={[styles.name, { color: colors.textPrimary }]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {truncatedName}
      </Text>

      <RatingStars rating={rating} size="sm" />

      <View style={[styles.badge, { backgroundColor: isDark ? 'rgba(59,130,246,0.2)' : 'rgba(59,130,246,0.1)' }]}>
        <Text style={styles.badgeText}>{scanCount}x</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 90,
    gap: 4,
  },
  imageCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    overflow: 'hidden',
  },
  image: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  emoji: {
    fontSize: 28,
  },
  name: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.accent,
  },
});
