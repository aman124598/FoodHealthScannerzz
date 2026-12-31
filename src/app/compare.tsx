/**
 * FoodHealth Scanner — Compare Screen (P2 Stub)
 * Placeholder for the future product comparison feature
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';

export default function CompareScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Compare</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Coming Soon Content */}
      <View style={styles.content}>
        <Text style={styles.icon}>⚖️</Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Coming Soon</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Side-by-side product comparison is coming in the next update.
          You&apos;ll be able to compare ratings, ingredients, and nutrition
          across two scanned products.
        </Text>

        <View style={[styles.previewCard, {
          backgroundColor: colors.surfaceSecondary,
          borderColor: colors.border,
        }]}>
          <View style={styles.previewRow}>
            <View style={[styles.previewProduct, { borderColor: colors.border }]}>
              <Text style={styles.previewEmoji}>🥣</Text>
              <Text style={[styles.previewLabel, { color: colors.textTertiary }]}>Product A</Text>
            </View>
            <MaterialIcons name="compare-arrows" size={28} color={colors.textTertiary} />
            <View style={[styles.previewProduct, { borderColor: colors.border }]}>
              <Text style={styles.previewEmoji}>🍪</Text>
              <Text style={[styles.previewLabel, { color: colors.textTertiary }]}>Product B</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.backHomeButton}
          onPress={() => router.replace('/')}
          activeOpacity={0.8}
        >
          <Text style={styles.backHomeText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 12,
    marginTop: -40,
  },
  icon: {
    fontSize: 64,
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 300,
  },
  previewCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    marginTop: 16,
    width: '100%',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  previewProduct: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 8,
  },
  previewEmoji: {
    fontSize: 32,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  backHomeButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 20,
  },
  backHomeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
