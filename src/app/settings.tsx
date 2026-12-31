/**
 * FoodHealth Scanner — Settings Screen
 * App preferences, API key configuration, cache size, and methodology deep-dive
 */

import { isRemembered, readKey, saveKey } from '@/services/key';
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  Platform,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { MethodologyModal } from '@/components/MethodologyModal';
import { Colors } from '@/constants/Colors';
import { clearHistory, getCacheSize } from '@/services/database';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark, toggleDarkMode } = useTheme();
  const [showMethodology, setShowMethodology] = useState(false);
  const [cacheSize, setCacheSize] = useState('0 B');

  // API settings state
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [configured, setConfigured] = useState(false);
  const [loadingKey, setLoadingKey] = useState(true);
  const [saving, setSaving] = useState(false);
  const [historyMessage, setHistoryMessage] = useState('');
  const [remember, setRemember] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [geminiSaved, setGeminiSaved] = useState(false);

  useEffect(() => {
    let active = true;

    getCacheSize()
      .then((size) => {
        if (active) setCacheSize(size);
      })
      .catch(() => {});

    readKey()
      .then((key) => {
        if (!active) return;
        setRemember(isRemembered());
        setConfigured(Boolean(key));
      })
      .catch(() => {
        if (active)
          setStorageError(
            'Could not read the saved key. Check storage access and use HTTPS or localhost on the web.',
          );
      })
      .finally(() => {
        if (active) setLoadingKey(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const storeKey = async (value: string) => {
    if (saving) return;
    setSaving(true);
    setGeminiSaved(false);
    try {
      await saveKey(value, remember);
      setConfigured(Boolean(value));
      setGeminiApiKey('');
      setStorageError('');
      setGeminiSaved(true);
    } catch {
      setStorageError(
        'Could not update the key. Check storage access and use HTTPS or localhost on the web.',
      );
    } finally {
      setSaving(false);
    }
  };

  const removeKey = () => {
    if (Platform.OS === 'web') {
      if (
        window.confirm(
          'Remove the saved Gemini key from this browser session and local storage?',
        )
      )
        void storeKey('');
    } else {
      Alert.alert(
        'Remove Gemini key?',
        'Your saved reports will remain available.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => void storeKey(''),
          },
        ],
      );
    }
  };

  const clearSaved = useCallback(async () => {
    try {
      await clearHistory();
      setCacheSize(await getCacheSize());
      setHistoryMessage('Scan history cleared.');
    } catch {
      setHistoryMessage('Could not finish clearing history. Please retry.');
    }
  }, []);

  const handleClearHistory = useCallback(async () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete all local reports, photos and matches?')) {
        await clearSaved();
      }
      return;
    }
    Alert.alert(
      'Clear Scan History',
      'This will permanently delete all scan history and cached results. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: clearSaved,
        },
      ],
    );
  }, [clearSaved]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + 8, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/')
          }
          style={styles.backButton}
        >
          <MaterialIcons
            name="arrow-back"
            size={24}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Settings
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Appearance
        </Text>
        <SettingRow
          icon="palette"
          label="Dark Mode"
          rightElement={
            <Switch
              value={isDark}
              onValueChange={toggleDarkMode}
              trackColor={{ false: '#D1D5DB', true: Colors.accent }}
              thumbColor="#FFFFFF"
            />
          }
        />

        {/* API Configuration */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          API Configuration
        </Text>
        <View
          style={[
            styles.apiKeySection,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              ...colors.cardShadow,
            },
          ]}
        >
          <Text style={[styles.apiKeyLabel, { color: colors.textPrimary }]}>
            Google Gemini API key
          </Text>
          <Text style={[styles.apiKeyHint, { color: colors.textSecondary }]}>
            {Platform.OS === 'web'
              ? 'Your key survives refreshes in this tab. Remember it only on a private device. Scripts on this site can read browser storage.'
              : 'Your key is saved in device secure storage.'}{' '}
            Only new analyses send your key and photo to Google.
          </Text>
          {Platform.OS === 'web' && configured && !geminiApiKey && (
            <Text style={[styles.apiKeyHint, { color: colors.textSecondary }]}>
              {remember
                ? 'Remembered in this browser.'
                : 'Saved for this tab only.'}
            </Text>
          )}
          {Platform.OS === 'web' && (!configured || !!geminiApiKey) && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <Text style={{ color: colors.textPrimary, flex: 1 }}>
                Remember on this browser
              </Text>
              <Switch
                accessibilityLabel="Remember on this browser"
                value={remember}
                onValueChange={(value) => {
                  setRemember(value);
                  setGeminiSaved(false);
                }}
              />
            </View>
          )}
          {!!storageError && (
            <Text accessibilityRole="alert" style={{ color: Colors.red }}>
              {storageError}
            </Text>
          )}
          <View style={styles.apiKeyInputContainer}>
            <TextInput
              style={[
                styles.input,
                {
                  color: colors.textPrimary,
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.border,
                },
              ]}
              value={geminiApiKey}
              accessibilityLabel="Google Gemini API key"
              onChangeText={(value) => {
                setGeminiSaved(false);
                setGeminiApiKey(value);
              }}
              editable={!saving && !loadingKey}
              placeholder={
                configured
                  ? 'Key saved • Enter a replacement'
                  : 'Enter your Gemini key'
              }
              autoComplete="off"
              importantForAutofill="no"
              textContentType="none"
              maxLength={512}
              placeholderTextColor={colors.textTertiary}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          <TouchableOpacity
            style={[
              styles.saveButton,
              {
                backgroundColor: Colors.accent,
                opacity: saving || !geminiApiKey.trim() ? 0.65 : 1,
              },
            ]}
            disabled={saving || !geminiApiKey.trim()}
            onPress={() => void storeKey(geminiApiKey.trim())}
          >
            <Text style={styles.saveButtonText}>
              {saving
                ? 'Saving…'
                : geminiSaved
                  ? configured
                    ? 'Key saved'
                    : 'Key removed'
                  : configured
                    ? 'Replace key'
                    : 'Save API Key'}
            </Text>
          </TouchableOpacity>
          {configured && (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={saving}
              onPress={removeKey}
              style={{ padding: 14 }}
            >
              <Text style={{ color: colors.textPrimary, textAlign: 'center' }}>
                Remove saved key
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Analysis */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Model
        </Text>
        <SettingRow
          icon="settings-input-component"
          label="AI Model"
          value="Gemini 3.5 Flash-Lite"
        />

        {/* Data */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Data
        </Text>
        <SettingRow
          icon="delete-sweep"
          label="Clear Scan History"
          onPress={handleClearHistory}
          destructive
        />
        <SettingRow
          icon="folder-open"
          label="Scan data size"
          value={cacheSize}
        />

        {!!historyMessage && (
          <Text
            accessibilityLiveRegion="polite"
            style={{ color: colors.textSecondary }}
          >
            {historyMessage}
          </Text>
        )}
        {/* About */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          About
        </Text>
        <SettingRow
          icon="menu-book"
          label="How Rating Works"
          onPress={() => setShowMethodology(true)}
        />
        <SettingRow
          icon="open-in-new"
          label="Google AI Studio"
          onPress={() => Linking.openURL('https://aistudio.google.com/apikey')}
        />
        <SettingRow icon="info-outline" label="Version" value="2.0.0" />
      </ScrollView>

      <MethodologyModal
        visible={showMethodology}
        onClose={() => setShowMethodology(false)}
      />
    </View>
  );
}

interface SettingRowProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  destructive?: boolean;
}

const SettingRow = ({
  icon,
  label,
  value,
  onPress,
  rightElement,
  destructive = false,
}: SettingRowProps) => {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={[
        styles.settingRow,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          ...colors.cardShadow,
        },
      ]}
      onPress={onPress}
      disabled={!onPress && !rightElement}
      activeOpacity={onPress ? 0.75 : 1}
    >
      <MaterialIcons
        name={icon}
        size={20}
        color={destructive ? Colors.red : Colors.accent}
        style={styles.settingIcon}
      />
      <Text
        style={[
          styles.settingLabel,
          { color: destructive ? Colors.red : colors.textPrimary },
        ]}
      >
        {label}
      </Text>
      {value && (
        <Text style={[styles.settingValue, { color: colors.textSecondary }]}>
          {value}
        </Text>
      )}
      {rightElement}
      {onPress && !rightElement && (
        <MaterialIcons
          name="chevron-right"
          size={20}
          color={colors.textTertiary}
        />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  backButton: {
    padding: 6,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Bold',
    flex: 1,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Bold',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 12,
    paddingLeft: 4,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
  },
  settingIcon: {
    marginRight: 2,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  apiKeySection: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 10,
    gap: 10,
    borderWidth: 1,
  },
  apiKeyLabel: {
    fontSize: 15,
    fontFamily: 'Bold',
  },
  apiKeyHint: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  apiKeyInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    marginTop: 4,
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    borderRadius: 14,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
