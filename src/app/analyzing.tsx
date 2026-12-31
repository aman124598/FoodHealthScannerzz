import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';
import { imageStore } from '@/services/imageStore';
import {
  processImageForAnalysis,
  discardPrepared,
  discardSource,
  saveImageLocallyFromBase64,
  deleteLocalImage,
} from '@/services/imageService';
import { analyzeIngredients, GeminiApiError } from '@/services/geminiApi';
import { lookupBarcode } from '@/services/lookup';
import { photoKey } from '@/services/matching';
import {
  saveScan,
  findSaved,
  recordReuse,
  type ProductMatch,
} from '@/services/database';

const steps = ['Checking saved labels', 'Reading ingredients', 'Saving scan'];

export default function AnalyzingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [photo] = useState(() => imageStore.get());
  const [match, setMatch] = useState<ProductMatch>();
  const [fresh, setFresh] = useState(false);
  const [step, setStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [failure, setFailure] = useState<{ message: string; key: boolean }>();
  const [attempt, retry] = useState(0);
  const active = useRef<AbortController | null>(null);
  const completed = useRef<Awaited<
    ReturnType<typeof analyzeIngredients>
  > | null>(null);
  const prepared = useRef<Awaited<
    ReturnType<typeof processImageForAnalysis>
  > | null>(null);

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // A development StrictMode remount must still be able to read the photo.
      queueMicrotask(() => {
        if (mounted.current) return;
        if (photo.uri) void discardSource(photo.uri);
        if (prepared.current)
          void discardPrepared(prepared.current.compressedUri);
      });
    };
  }, [photo]);

  useEffect(() => {
    const uri = photo.uri;
    if (!uri) {
      router.replace('/');
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    active.current = controller;
    let timer: ReturnType<typeof setInterval> | undefined;
    async function run(source: string) {
      let stage = 0;
      try {
        const image =
          prepared.current ?? (await processImageForAnalysis(source, photo));
        if (signal.aborted) {
          if (!prepared.current) await discardPrepared(image.compressedUri);
          return;
        }
        prepared.current = image;
        const key = photoKey(image.base64);
        if (!fresh && !completed.current) {
          const exact = await findSaved('photo', key);
          if (signal.aborted) return;
          if (exact && (await recordReuse(exact.id))) {
            if (!signal.aborted)
              router.replace({
                pathname: '/result/[id]',
                params: { id: exact.id, reused: 'photo' },
              });
            return;
          }
        }
        const barcode = await lookupBarcode(image.compressedUri, image.base64);
        if (signal.aborted) return;
        if (barcode && !fresh && !completed.current) {
          const saved = await findSaved('barcode', barcode);
          if (signal.aborted) return;
          if (saved) {
            setMatch(saved);
            return;
          }
        }
        if (!completed.current) {
          stage = 1;
          setStep(stage);
          const start = Date.now();
          timer = setInterval(
            () => setElapsed(Math.floor((Date.now() - start) / 1000)),
            1000,
          );
          const response = await analyzeIngredients(image.base64, signal);
          clearInterval(timer);
          if (signal.aborted) return;
          completed.current = response;
        }
        const result = completed.current;
        stage = 2;
        setStep(stage);
        const local = await saveImageLocallyFromBase64(
          image.compressedUri,
          image.base64,
        );
        if (signal.aborted) return void (await deleteLocalImage(local));
        const id = await saveScan(result, local, {
          photoKey: key,
          barcode,
        }).catch(async (error) => {
          await deleteLocalImage(local);
          throw error;
        });
        if (!signal.aborted)
          router.replace({ pathname: '/result/[id]', params: { id } });
      } catch (error) {
        if (signal.aborted) return;
        const message =
          error instanceof GeminiApiError
            ? error.message
            : [
                'Couldn’t open this image. Try a JPEG or PNG.',
                'Couldn’t connect to Gemini. Check your connection.',
                'Analysis finished. Free up some storage, then retry saving without sending the photo again.',
              ][stage];
        setFailure({
          message,
          key:
            error instanceof GeminiApiError &&
            (error.statusCode === 401 || error.statusCode === 403),
        });
      } finally {
        clearInterval(timer);
      }
    }
    void run(uri);
    return () => {
      controller.abort();
      clearInterval(timer);
      imageStore.clear();
    };
  }, [attempt, photo, router, fresh]);

  const ink = { color: colors.textPrimary };
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={s.preview}>
        {photo.uri && (
          <Image
            style={StyleSheet.absoluteFill}
            source={{ uri: photo.uri }}
            resizeMode="contain"
          />
        )}
        <View style={s.badge}>
          {failure || match ? (
            <MaterialIcons name="info-outline" size={20} color="white" />
          ) : (
            <ActivityIndicator color="#B9F7D3" />
          )}
          <Text style={{ color: 'white' }}>
            {match
              ? 'Barcode match'
              : failure
                ? 'Scan paused'
                : step === 1
                  ? 'Gemini · ' + elapsed + 's'
                  : steps[step]}
          </Text>
        </View>
      </View>
      {match ? (
        <>
          <Text style={[s.title, ink]}>{match.product_name}</Text>
          <Text style={[s.body, { color: colors.textSecondary }]}>
            Saved on {new Date(match.timestamp).toLocaleDateString()}. The
            barcode matches. Check the current package for changes to
            ingredients, allergens and dates.
          </Text>
          <TouchableOpacity
            style={s.button}
            onPress={async () => {
              try {
                if (await recordReuse(match.id)) {
                  if (!active.current?.signal.aborted)
                    router.replace({
                      pathname: '/result/[id]',
                      params: { id: match.id, reused: 'barcode' },
                    });
                  return;
                }
              } catch {}
              setMatch(undefined);
              setFailure({
                key: false,
                message: 'Saved report unavailable. Retry to scan again.',
              });
            }}
          >
            <Text style={s.white}>Use saved report</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.cancel}
            onPress={() => {
              setMatch(undefined);
              setFresh(true);
            }}
          >
            <Text style={[s.white, ink]}>Analyze new photo with Gemini</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text accessibilityLiveRegion="polite" style={[s.title, ink]}>
            {failure ? 'Scan incomplete' : steps[step]}
          </Text>
          <Text style={[s.body, { color: colors.textSecondary }]}>
            {failure?.message ??
              (step === 1 && elapsed >= 20
                ? 'Still waiting for Gemini. You can wait up to 90 seconds or cancel this scan.'
                : [
                    'Looking for a matching photo or barcode on this device.',
                    'Gemini is checking the label for ingredients and nutrition facts.',
                    'Adding the result to your history.',
                  ][step])}
          </Text>
          {!failure && (
            <View style={s.row}>
              {steps.map((label, i) => (
                <View
                  key={label}
                  style={[
                    s.segment,
                    { backgroundColor: i <= step ? '#279674' : colors.border },
                  ]}
                />
              ))}
            </View>
          )}
          {failure?.key && (
            <TouchableOpacity
              onPress={() => router.push('/settings')}
              style={s.button}
            >
              <Text style={s.white}>Open settings</Text>
            </TouchableOpacity>
          )}
          {failure && (
            <TouchableOpacity
              style={s.button}
              onPress={() => {
                setFailure(undefined);
                setElapsed(0);
                setStep(0);
                retry((n) => n + 1);
              }}
            >
              <Text style={s.white}>
                {step === 2 ? 'Retry saving' : 'Retry this photo'}
              </Text>
            </TouchableOpacity>
          )}
        </>
      )}
      {(failure || step !== 2) && (
        <TouchableOpacity
          style={s.cancel}
          onPress={() => {
            active.current?.abort();
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        >
          <Text style={[s.white, ink]}>
            {failure ? 'Back to scanner' : 'Cancel scan'}
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 510,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  preview: {
    height: 270,
    backgroundColor: '#102E28',
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: '#0A2622ED',
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Bold',
    fontSize: 28,
    letterSpacing: -1,
    textAlign: 'center',
    marginTop: 10,
  },
  body: { fontSize: 16, lineHeight: 23, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 7, marginTop: 10 },
  segment: { height: 5, borderRadius: 4, flex: 1 },
  button: {
    backgroundColor: '#106551',
    borderRadius: 18,
    padding: 17,
    alignItems: 'center',
  },
  cancel: { padding: 14, alignItems: 'center' },
  white: { color: 'white', fontSize: 16, fontFamily: 'Bold' },
});
