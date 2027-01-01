/**
 * MethodologyModal Component
 * Explains how Grok AI rates products
 */

import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Pressable,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { BorderRadius } from '@/constants/Typography';

interface MethodologyModalProps {
  visible: boolean;
  onClose: () => void;
}

export function MethodologyModal({ visible, onClose }: MethodologyModalProps) {
  const { colors } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[styles.content, { backgroundColor: colors.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              How We Calculate Ratings
            </Text>

            <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
              Each product is analyzed by Gemini AI (Google) which examines:
            </Text>

            <View style={styles.bulletList}>
              {[
                'Ingredient list from your photo',
                'Nutritional profile',
                'Processing level',
                'Additives and preservatives',
                'Overall health impact',
              ].map((item, index) => (
                <View key={index} style={styles.bulletRow}>
                  <Text style={[styles.bulletDot, { color: Colors.accent }]}>•</Text>
                  <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Rating Scale
            </Text>

            <View style={styles.ratingScale}>
              {[
                { stars: '★★★★★', label: 'Excellent', range: '4.5–5', color: Colors.green },
                { stars: '★★★★☆', label: 'Good', range: '3.5–4', color: Colors.green },
                { stars: '★★★☆☆', label: 'Fair', range: '2–3', color: Colors.yellow },
                { stars: '★★☆☆☆', label: 'Poor', range: '0–1.5', color: Colors.red },
              ].map((item, index) => (
                <View key={index} style={styles.scaleRow}>
                  <Text style={[styles.scaleStars, { color: item.color }]}>{item.stars}</Text>
                  <Text style={[styles.scaleLabel, { color: colors.textPrimary }]}>
                    {item.label}
                  </Text>
                  <Text style={[styles.scaleRange, { color: colors.textSecondary }]}>
                    ({item.range})
                  </Text>
                </View>
              ))}
            </View>

            <Text style={[styles.disclaimer, { color: colors.textTertiary }]}>
              Gemini estimates the rating from the label. Saved reports keep the original rating. Check the package for ingredient changes and allergens.
            </Text>

            <TouchableOpacity
              style={styles.dismissButton}
              onPress={onClose}
              activeOpacity={0.8}
            >
              <Text style={styles.dismissText}>Got it</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  content: {
    borderRadius: BorderRadius.xl,
    padding: 24,
    maxWidth: 400,
    width: '100%',
    maxHeight: '80%',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  bulletList: {
    gap: 6,
    marginBottom: 20,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingLeft: 4,
  },
  bulletDot: {
    fontSize: 16,
    lineHeight: 22,
  },
  bulletText: {
    fontSize: 15,
    lineHeight: 22,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 12,
  },
  ratingScale: {
    gap: 8,
    marginBottom: 20,
  },
  scaleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scaleStars: {
    fontSize: 14,
    fontWeight: '600',
    width: 80,
  },
  scaleLabel: {
    fontSize: 14,
    fontWeight: '600',
    width: 70,
  },
  scaleRange: {
    fontSize: 13,
  },
  disclaimer: {
    fontSize: 13,
    lineHeight: 18,
    fontStyle: 'italic',
    marginBottom: 20,
  },
  dismissButton: {
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  dismissText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

