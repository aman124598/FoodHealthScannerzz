/**
 * FoodHealth Scanner — Root Layout
 * Configures theme provider, navigation stack, and database initialization
 */

import { useFonts } from 'expo-font';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import React, { useEffect } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, Alert } from 'react-native';
import * as Picker from 'expo-image-picker';
import { imageStore } from '@/services/imageStore';
import { discardSource } from '@/services/imageService';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';

if (Platform.OS !== 'web')
  void SplashScreen.preventAutoHideAsync().catch(() => {});

function StackLayout() {
  const router = useRouter();
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    // Android can recreate the activity while the system photo picker is open.
    void Picker.getPendingResultAsync()
      .then((result) => {
        if (
          !result ||
          !('assets' in result) ||
          !result.assets?.[0] ||
          imageStore.get().uri
        )
          return;
        const photo = result.assets[0];
        Alert.alert(
          'Resume your scan?',
          'Android restored the photo you picked.',
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => void discardSource(photo.uri),
            },
            {
              text: 'Continue',
              onPress: () => {
                imageStore.set(photo.uri, photo);
                router.push('/analyzing');
              },
            },
          ],
        );
      })
      .catch(() => {});
  }, [router]);
  const { isDark, colors } = useTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen
          name="camera"
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="analyzing"
          options={{ animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen name="result/[id]" />
        <Stack.Screen name="history" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="compare" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Bold: Manrope_800ExtraBold });
  useEffect(() => {
    if (Platform.OS !== 'web' && (loaded || error))
      void SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <ThemeProvider>
      <StackLayout />
    </ThemeProvider>
  );
}
