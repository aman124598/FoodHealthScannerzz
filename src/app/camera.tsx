import React, { useRef, useState, useEffect } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Platform,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Picker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { imageStore } from '@/services/imageStore';
import { discardSource } from '@/services/imageService';

type Photo = { uri: string; width: number; height: number };
const mint = '#B9F7D3';

export default function CameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [permission, ask, refreshPermission] = useCameraPermissions();
  const [photo, preview] = useState<Photo>();
  const ownedPreview = useRef<string | null>(null);
  const mountedCamera = useRef(true);
  useEffect(() => {
    mountedCamera.current = true;
    return () => {
      mountedCamera.current = false;
      if (ownedPreview.current) void discardSource(ownedPreview.current);
    };
  }, []);
  function showPreview(picture: Photo) {
    if (!mountedCamera.current) {
      void discardSource(picture.uri);
      return;
    }
    ownedPreview.current = picture.uri;
    preview(picture);
  }
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [front, flip] = useState(false);
  const [light, illuminate] = useState(false);
  const [error, report] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [foreground, setForeground] = useState(true);
  const [requesting, setRequesting] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let mounted = true;
    let generation = 0;
    const listener = AppState.addEventListener('change', (state) => {
      const token = ++generation;
      if (state !== 'active') {
        setForeground(false);
        setReady(false);
        illuminate(false);
        return;
      }
      void refreshPermission()
        .then(() => {
          if (mounted && token === generation) setUnavailable(false);
        })
        .catch(() => {
          if (mounted && token === generation) setUnavailable(true);
        })
        .finally(() => {
          if (mounted && token === generation) setForeground(true);
        });
    });
    return () => {
      mounted = false;
      listener.remove();
    };
  }, [refreshPermission]);
  const live = foreground && permission?.granted && !unavailable;
  const blocked = permission && !permission.canAskAgain && !permission.granted;

  async function take(useCamera: boolean) {
    if (busy || (useCamera && (!live || !ready))) return;
    setBusy(true);
    report('');
    try {
      if (useCamera) {
        const picture = await camera.current?.takePictureAsync({
          quality: 0.88,
          base64: false,
        });
        if (!picture?.uri) throw new Error();
        showPreview(picture);
      } else {
        const choice = await Picker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.9,
        });
        if (!choice.canceled) showPreview(choice.assets[0]);
      }
    } catch {
      report(
        useCamera
          ? 'Capture failed. Try again or choose a photo.'
          : 'Couldn’t open photos. Try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <View
      style={[
        s.page,
        { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16 },
      ]}
    >
      <View style={s.bar}>
        <TouchableOpacity
          accessibilityLabel="Close scanner"
          style={s.icon}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/')
          }
        >
          <MaterialIcons name="close" size={24} color="white" />
        </TouchableOpacity>
        <Text style={s.title}>
          {photo ? 'Check your photo' : 'Scan a label'}
        </Text>
        {!photo && live && !front && Platform.OS !== 'web' ? (
          <TouchableOpacity
            style={s.icon}
            accessibilityLabel="Toggle torch"
            accessibilityState={{ selected: light }}
            onPress={() => illuminate(!light)}
          >
            <MaterialIcons
              name={light ? 'flash-on' : 'flash-off'}
              size={23}
              color={light ? mint : 'white'}
            />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 46 }} />
        )}
      </View>
      <View style={s.stage}>
        {photo ? (
          <Image
            source={{ uri: photo.uri }}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
          />
        ) : live ? (
          <>
            <CameraView
              key={String(front)}
              ref={camera}
              style={StyleSheet.absoluteFill}
              facing={front ? 'front' : 'back'}
              enableTorch={light && !front}
              onCameraReady={() => setReady(true)}
              onMountError={() => {
                setReady(false);
                setUnavailable(true);
              }}
            />
            <View pointerEvents="none" style={s.mask} />
            <View
              pointerEvents="none"
              style={{ flexDirection: 'row', flex: 3 }}
            >
              <View style={s.side} />
              <View style={{ flex: 1 }}>
                {([0, 90, 180, 270] as const).map((angle, i) => (
                  <View
                    key={angle}
                    style={[
                      s.corner,
                      i === 0 || i === 3 ? { left: 0 } : { right: 0 },
                      i < 2 ? { top: 0 } : { bottom: 0 },
                      {
                        transform: [
                          { rotate: (angle + 'deg') as `${number}deg` },
                        ],
                      },
                    ]}
                  />
                ))}
              </View>
              <View style={s.side} />
            </View>
            <View pointerEvents="none" style={s.mask}>
              {!ready && <ActivityIndicator color={mint} />}
            </View>
          </>
        ) : (
          <View style={s.permission}>
            <MaterialIcons name="document-scanner" color={mint} size={54} />
            <Text style={s.title}>
              {unavailable ? 'Camera unavailable' : 'Use your camera'}
            </Text>
            <Text style={s.copy}>
              {blocked && Platform.OS === 'web'
                ? 'Allow camera access in site settings, then reload.'
                : blocked
                  ? 'Allow camera access in device settings or choose a saved photo.'
                  : 'Photograph the ingredients or choose an existing photo below.'}
            </Text>
            {permission && !(blocked && Platform.OS === 'web') && (
              <TouchableOpacity
                style={s.primary}
                disabled={requesting}
                onPress={async () => {
                  setRequesting(true);
                  try {
                    if (blocked) await Linking.openSettings();
                    else if (permission.granted) {
                      setUnavailable(false);
                    } else {
                      setUnavailable(false);
                      await ask();
                    }
                  } catch {
                    report('Check camera permissions or choose a photo.');
                  } finally {
                    setRequesting(false);
                  }
                }}
              >
                <Text style={s.dark}>
                  {blocked
                    ? 'Open settings'
                    : unavailable
                      ? 'Try again'
                      : 'Allow camera'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
      <Text
        style={[s.copy, { marginVertical: 16 }]}
        accessibilityLiveRegion="polite"
      >
        {error ||
          (photo
            ? 'Are the nutrient amounts and units readable?'
            : live
              ? 'Frame the nutrition table and ingredients.'
              : 'You can also scan a saved photo.')}
      </Text>
      {photo ? (
        <View style={s.bar}>
          <TouchableOpacity
            style={s.tool}
            onPress={() => {
              setReady(false);
              ownedPreview.current = null;
              void discardSource(photo.uri);
              preview(undefined);
            }}
          >
            <Text style={s.title}>Retake</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.primary, { flex: 1 }]}
            onPress={() => {
              if (!ownedPreview.current) return;
              ownedPreview.current = null;
              imageStore.set(photo.uri, photo);
              router.replace('/analyzing');
            }}
          >
            <Text style={s.dark}>Analyze photo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={s.bar}>
          <TouchableOpacity
            disabled={busy}
            style={s.tool}
            onPress={() => take(false)}
          >
            <MaterialIcons name="photo-library" color={mint} size={26} />
            <Text style={s.small}>Gallery</Text>
          </TouchableOpacity>
          {live && (
            <TouchableOpacity
              accessibilityLabel="Take photo"
              disabled={!ready || busy}
              onPress={() => take(true)}
              style={[s.shutter, { opacity: ready ? 1 : 0.45 }]}
            >
              {busy ? (
                <ActivityIndicator color={mint} />
              ) : (
                <View style={s.core} />
              )}
            </TouchableOpacity>
          )}
          {live && (
            <TouchableOpacity
              style={s.tool}
              disabled={busy}
              onPress={() => {
                setReady(false);
                illuminate(false);
                flip(!front);
              }}
            >
              <MaterialIcons name="flip-camera-ios" color={mint} size={27} />
              <Text style={s.small}>Flip</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const shade = 'rgba(4,22,18,0.58)';
const s = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#081D19',
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    maxWidth: 610,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#203B34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: 'white',
    fontFamily: 'Bold',
    fontSize: 18,
    textAlign: 'center',
  },
  stage: {
    width: '100%',
    maxWidth: 610,
    flex: 1,
    marginTop: 15,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#14342C',
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 17,
    padding: 20,
  },
  mask: { backgroundColor: shade, flex: 1, justifyContent: 'center' },
  side: { width: '8%', backgroundColor: shade },
  corner: {
    position: 'absolute',
    height: 39,
    width: 39,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 15,
    borderColor: mint,
  },
  copy: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: '#D4E8E0',
    maxWidth: 340,
  },
  tool: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 60,
  },
  small: { color: 'white', fontSize: 14 },
  primary: {
    padding: 17,
    borderRadius: 22,
    backgroundColor: mint,
    alignItems: 'center',
  },
  dark: { fontFamily: 'Bold', color: '#103E36', fontSize: 16 },
  shutter: {
    width: 82,
    height: 82,
    borderWidth: 3,
    borderColor: mint,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
  },
  core: { width: 66, height: 66, borderRadius: 33, backgroundColor: mint },
});
