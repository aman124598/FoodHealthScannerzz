/**
 * ActionButton Component
 * Premium clicky call-to-actions for scan and upload screens
 */

import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { Typography, BorderRadius } from '@/constants/Typography';

interface ActionButtonProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  variant?: 'primary' | 'secondary';
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function ActionButton({
  icon,
  label,
  variant = 'primary',
  onPress,
  disabled = false,
  loading = false,
}: ActionButtonProps) {
  const { colors, isDark } = useTheme();
  const isPrimary = variant === 'primary';

  return (
    <TouchableOpacity
      style={[
        styles.container,
        isPrimary
          ? [styles.primary, {
              backgroundColor: Colors.accent,
              shadowColor: Colors.accent,
            }]
          : [styles.secondary, {
              borderColor: colors.border,
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF',
              shadowColor: colors.shadowColor,
            }],
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : Colors.accent} size="small" />
      ) : (
        <View style={styles.content}>
          <MaterialIcons
            name={icon}
            size={22}
            color={isPrimary ? '#FFFFFF' : Colors.accent}
          />
          <Text
            style={[
              styles.label,
              { color: isPrimary ? '#FFFFFF' : colors.textPrimary },
            ]}
          >
            {label}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 56,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  primary: {},
  secondary: {},
  disabled: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  label: {
    ...Typography.button,
    fontSize: 15,
    fontWeight: '700',
  },
});
