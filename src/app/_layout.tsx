import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { UpdateSheet } from '@/components/UpdateSheet';
import { useSettings } from '@/lib/store';
import { usePalette } from '@/lib/theme';
import { syncWidgets } from '@/lib/widgets';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const c = usePalette();
  const widgetMode = useSettings((s) => s.widgetMode);
  const birth = useSettings((s) => s.birth);
  const lifespan = useSettings((s) => s.lifespan);
  const hydrated = useSettings.persist.hasHydrated();

  useEffect(() => {
    const done = () => SplashScreen.hideAsync();
    if (useSettings.persist.hasHydrated()) done();
    return useSettings.persist.onFinishHydration(done);
  }, []);

  // Keep the widgets in step with the settings.
  useEffect(() => {
    if (hydrated) syncWidgets(widgetMode, birth, lifespan);
  }, [hydrated, widgetMode, birth, lifespan]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={c.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="settings" options={{ presentation: 'modal' }} />
      </Stack>
      <UpdateSheet ready={hydrated} />
    </GestureHandlerRootView>
  );
}
