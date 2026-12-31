/**
 * FoodHealth Scanner — Result layout
 * Layout for result screens
 */

import { Stack } from 'expo-router';

export default function ResultLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="detail" />
    </Stack>
  );
}
