/**
 * FoodHealth Scanner — Scan History Screen
 * Previously analyzed products grouped by date
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { RatingStars } from '@/components/RatingStars';
import { EmptyState } from '@/components/EmptyState';
import { Colors } from '@/constants/Colors';
import { getHistory, clearHistory, deleteScan } from '@/services/database';
import { ScanRecord } from '@/constants/Types';

interface GroupedScans {
  title: string;
  data: ScanRecord[];
}

function groupScansByDate(scans: ScanRecord[]): GroupedScans[] {
  const groups: Map<string, ScanRecord[]> = new Map();
  const now = new Date();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  ).getTime();

  for (const scan of scans) {
    const scanDate = new Date(scan.timestamp);
    const scanDay = new Date(
      scanDate.getFullYear(),
      scanDate.getMonth(),
      scanDate.getDate(),
    ).getTime();

    let title: string;
    if (scanDay >= today) {
      title = 'Today';
    } else if (scanDay >= yesterday) {
      title = 'Yesterday';
    } else {
      title = scanDate.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }

    if (!groups.has(title)) {
      groups.set(title, []);
    }
    groups.get(title)!.push(scan);
  }

  return Array.from(groups.entries()).map(([title, data]) => ({ title, data }));
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

const FOOD_EMOJIS = ['🥗', '🍞', '🥫', '🧀', '🥛', '🍪', '🥣', '🍕'];

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [groups, setGroups] = useState<GroupedScans[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const history = await getHistory(100);
      setHistoryError('');
      setScans(history);
      setGroups(groupScansByDate(history));
    } catch {
      setHistoryError('Could not read your history. Tap to retry.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory]),
  );

  const clearSaved = useCallback(async () => {
    try {
      await clearHistory();
      await loadHistory();
    } catch {
      setHistoryError('Could not clear history. Tap to reload.');
    }
  }, [loadHistory]);

  const handleClearAll = useCallback(async () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete all local reports, photos and matches?')) {
        await clearSaved();
      }
      return;
    }
    Alert.alert(
      'Clear History',
      'Are you sure you want to delete all scan history? This cannot be undone.',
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

  const handleDeleteScan = useCallback(
    async (id: string) => {
      try {
        await deleteScan(id);
        await loadHistory();
      } catch {
        setHistoryError('Could not delete this scan. Tap to reload.');
      }
    },
    [loadHistory],
  );

  const handleDeletePrompt = useCallback(
    (id: string, name: string) => {
      if (Platform.OS === 'web') {
        if (window.confirm('Delete this saved report and its local match?'))
          void handleDeleteScan(id);
        return;
      }
      Alert.alert(
        'Delete Scan',
        `Are you sure you want to delete the scan for "${name}"?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => handleDeleteScan(id),
          },
        ],
      );
    },
    [handleDeleteScan],
  );

  const renderItem = ({ item }: { item: ScanRecord }) => {
    const emojiIndex =
      item.product_name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) %
      FOOD_EMOJIS.length;

    return (
      <TouchableOpacity
        style={[
          styles.historyCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            ...colors.cardShadow,
          },
        ]}
        onPress={() =>
          router.push({
            pathname: '/result/[id]',
            params: { id: item.id },
          })
        }
        onLongPress={() => handleDeletePrompt(item.id, item.product_name)}
        activeOpacity={0.75}
      >
        <View
          style={[
            styles.cardImage,
            {
              backgroundColor: isDark ? colors.surfaceSecondary : '#E7F1EB',
            },
          ]}
        >
          {item.image_uri ? (
            <Image
              source={{ uri: item.image_uri }}
              style={styles.cardImageInner}
            />
          ) : (
            <Text style={styles.cardEmoji}>{FOOD_EMOJIS[emojiIndex]}</Text>
          )}
        </View>

        <View style={styles.cardInfo}>
          <Text
            style={[styles.cardName, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {item.product_name}
          </Text>
          <View style={styles.cardMeta}>
            <Text style={[styles.cardTime, { color: colors.textSecondary }]}>
              {formatTime(item.timestamp)}
            </Text>
            <Text style={[styles.cardDot, { color: colors.textTertiary }]}>
              •
            </Text>
            <Text style={[styles.cardAI, { color: Colors.accent }]}>
              AI Analysed
            </Text>
          </View>
        </View>

        <View style={styles.ratingBadge}>
          <RatingStars rating={item.rating} size="sm" />
          <Text style={[styles.ratingVal, { color: colors.textPrimary }]}>
            {item.rating.toFixed(1)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Build flat list with section headers
  const flatData: (GroupedScans | ScanRecord)[] = [];
  for (const group of groups) {
    flatData.push(group); // header
    for (const scan of group.data) {
      flatData.push(scan); // item
    }
  }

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
          accessibilityLabel="Go back"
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
          History
        </Text>
        {scans.length > 0 && (
          <TouchableOpacity
            onPress={handleClearAll}
            style={[
              styles.clearButton,
              { backgroundColor: colors.surfaceSecondary },
            ]}
          >
            <MaterialIcons name="delete-sweep" size={20} color={Colors.red} />
          </TouchableOpacity>
        )}
      </View>

      {!!historyError && (
        <TouchableOpacity onPress={loadHistory} style={{ padding: 16 }}>
          <Text accessibilityRole="alert" style={{ color: colors.textPrimary }}>
            {historyError}
          </Text>
        </TouchableOpacity>
      )}
      {scans.length === 0 && !historyError ? (
        <EmptyState
          icon="📷"
          title="No scans yet"
          subtitle="Scan your first product to see it appear here."
          ctaLabel="Scan a Product"
          ctaIcon="camera-alt"
          onCtaPress={() => router.push('/camera')}
        />
      ) : (
        <FlatList
          data={flatData}
          keyExtractor={(item, index) => {
            if ('data' in item) return `header-${item.title}`;
            return (item as ScanRecord).id;
          }}
          renderItem={({ item }) => {
            if ('data' in item) {
              return (
                <Text
                  style={[
                    styles.sectionHeader,
                    { color: colors.textSecondary },
                  ]}
                >
                  {item.title}
                </Text>
              );
            }
            return renderItem({ item: item as ScanRecord });
          }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            <Text style={[styles.footerText, { color: colors.textTertiary }]}>
              No more scans to show
            </Text>
          }
        />
      )}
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
  clearButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  sectionHeader: {
    fontSize: 12,
    fontFamily: 'Bold',
    marginTop: 24,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 20,
    marginBottom: 10,
    gap: 12,
    borderWidth: 1,
  },
  cardImage: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  cardImageInner: {
    width: 48,
    height: 48,
    borderRadius: 12,
  },
  cardEmoji: {
    fontSize: 22,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTime: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardDot: {
    fontSize: 12,
  },
  cardAI: {
    fontSize: 12,
    fontWeight: '600',
  },
  ratingBadge: {
    alignItems: 'flex-end',
    gap: 2,
  },
  ratingVal: {
    fontSize: 12,
    fontWeight: '700',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 32,
    paddingBottom: 20,
  },
});
