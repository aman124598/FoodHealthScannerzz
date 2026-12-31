import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Picker from 'expo-image-picker';
import { useTheme } from '@/context/ThemeContext';
import {
  getMostScanned,
  indexExisting,
  nextUnindexed,
} from '@/services/database';
import { imageToBase64 } from '@/services/imageService';
import { lookupBarcode } from '@/services/lookup';
import { photoKey } from '@/services/matching';
import { readKey } from '@/services/key';
import { imageStore } from '@/services/imageStore';
import { MostScannedProduct } from '@/constants/Types';

export default function Home() {
  const router = useRouter();
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<MostScannedProduct[]>([]);
  const [ready, setReady] = useState<boolean>();
  const [refreshing, refresh] = useState(false);
  const [failed, fail] = useState(false);
  const load = useCallback(async () => {
    try {
      await Promise.all([
        getMostScanned(5).then(setItems),
        readKey().then((key) => setReady(Boolean(key))),
      ]);
      fail(false);
    } catch {
      fail(true);
    } finally {
      refresh(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useFocusEffect(
    useCallback(() => {
      let stopped = false;
      let cursor = Number.MAX_SAFE_INTEGER;
      async function advance() {
        const row = await nextUnindexed(cursor).catch(() => null);
        if (!row || stopped) return;
        cursor = row.cursor;
        try {
          const bytes = await imageToBase64(row.image_uri);
          if (stopped) return;
          await indexExisting(
            row.id,
            photoKey(bytes),
            await lookupBarcode(row.image_uri, bytes),
          );
        } catch {
          /* Older photos may no longer exist on disk. */
        }
        if (!stopped) timer = setTimeout(advance, 350);
      }
      let timer = setTimeout(advance, 500);
      return () => {
        stopped = true;
        clearTimeout(timer);
      };
    }, []),
  );

  async function scan(camera: boolean) {
    if (camera) return router.push('/camera');
    try {
      const photo = await Picker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
      if (!photo.canceled) {
        imageStore.set(photo.assets[0].uri, photo.assets[0]);
        router.push('/analyzing');
      }
    } catch {
      Alert.alert(
        'Couldn’t open photos',
        'Try again or take a photo with the camera.',
      );
    }
  }
  const ink = { color: c.textPrimary };
  const muted = { color: c.textSecondary };
  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            refresh(true);
            void load();
          }}
        />
      }
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <View style={s.row}>
        <Image
          source={require('../../assets/foodhealth/icon.png')}
          style={{ width: 36, height: 36, borderRadius: 11 }}
        />
        <Text style={[s.brand, ink]}>FoodHealth</Text>
        {(['history', 'settings'] as const).map((route) => (
          <TouchableOpacity
            key={route}
            accessibilityRole="button"
            accessibilityLabel={
              route === 'history' ? 'Scan history' : 'Settings'
            }
            onPress={() =>
              router.push(route === 'history' ? '/history' : '/settings')
            }
            style={[s.icon, { backgroundColor: c.surfaceSecondary }]}
          >
            <MaterialIcons
              name={route === 'history' ? 'history' : 'tune'}
              size={23}
              color={ink.color}
            />
          </TouchableOpacity>
        ))}
      </View>
      <View style={s.hero}>
        <Image
          source={require('../../assets/images/label.svg')}
          contentFit="contain"
          style={s.art}
        />
        <Text style={s.title}>Read the label</Text>
        <Text style={s.copy}>
          Photograph the full ingredient list for a breakdown of what’s inside.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          style={[s.action, { backgroundColor: '#103E36' }]}
          onPress={() => scan(true)}
        >
          <MaterialIcons name="center-focus-strong" color="white" size={24} />
          <Text style={[s.label, { color: 'white' }]}>Scan a label</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          style={[s.action, { backgroundColor: '#FFFFFFBF' }]}
          onPress={() => scan(false)}
        >
          <MaterialIcons name="photo-library" color="#103E36" size={21} />
          <Text style={[s.label, { color: '#103E36' }]}>Choose a photo</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        style={s.notice}
        onPress={() => (failed ? load() : router.push('/settings'))}
      >
        <MaterialIcons
          name={failed ? 'refresh' : ready ? 'auto-awesome' : 'key'}
          size={19}
          color={muted.color}
        />
        <Text style={[s.body, muted]}>
          {failed
            ? 'Couldn’t load your data. Tap to retry.'
            : ready === false
              ? 'Add your Gemini key before your first scan'
              : 'Saved photos open locally. New labels go to Gemini.'}
        </Text>
        <MaterialIcons name="chevron-right" size={20} color={muted.color} />
      </TouchableOpacity>
      <View style={s.row}>
        <Text style={[s.heading, ink]}>
          {items.length ? 'Most scanned' : 'For a clear scan'}
        </Text>
        {!!items.length && (
          <TouchableOpacity
            hitSlop={10}
            onPress={() => router.push('/history')}
          >
            <Text style={[s.label, muted]}>History</Text>
          </TouchableOpacity>
        )}
      </View>
      {items.length
        ? items.map((item) => (
            <TouchableOpacity
              key={item.latest_scan_id}
              style={[s.line, { borderColor: c.divider }]}
              onPress={() =>
                router.push({
                  pathname: '/result/[id]',
                  params: { id: item.latest_scan_id },
                })
              }
            >
              <Image
                source={item.image_uri}
                style={[s.thumb, { backgroundColor: c.surfaceSecondary }]}
              />
              <View style={{ flex: 1 }}>
                <Text style={[s.label, ink]} numberOfLines={2}>
                  {item.product_name}
                </Text>
                <Text style={muted}>
                  {item.scan_count} {item.scan_count === 1 ? 'scan' : 'scans'}
                </Text>
              </View>
              <Text style={[s.label, ink]}>{item.rating}/5</Text>
              <MaterialIcons
                name="chevron-right"
                size={20}
                color={muted.color}
              />
            </TouchableOpacity>
          ))
        : [
            'Include the barcode to recognize this product next time.',
            'Keep every line in focus, including the last one.',
          ].map((tip, i) => (
            <View key={tip} style={[s.line, { borderColor: c.divider }]}>
              <MaterialIcons
                name={i ? 'crop-free' : 'wb-sunny'}
                color={ink.color}
                size={22}
              />
              <Text style={[s.body, muted]}>{tip}</Text>
            </View>
          ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brand: { flex: 1, fontFamily: 'Bold', fontSize: 23, letterSpacing: -1 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    marginTop: 20,
    borderRadius: 32,
    backgroundColor: '#D6F5DF',
    padding: 20,
    gap: 10,
  },
  art: { width: '100%', height: 176 },
  title: {
    fontFamily: 'Bold',
    color: '#103E36',
    fontSize: 34,
    letterSpacing: -1.6,
    textAlign: 'center',
  },
  copy: {
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    color: '#36594B',
    marginBottom: 12,
  },
  action: {
    minHeight: 54,
    padding: 12,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  label: { fontFamily: 'Bold', fontSize: 16 },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 20,
    marginBottom: 10,
  },
  body: { flex: 1, fontSize: 15, lineHeight: 22 },
  heading: { flex: 1, fontFamily: 'Bold', fontSize: 21, letterSpacing: -0.6 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  thumb: { width: 50, height: 50, borderRadius: 14 },
});
