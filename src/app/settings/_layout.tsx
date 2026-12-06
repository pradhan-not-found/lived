import { Stack } from 'expo-router';
import { usePalette } from '@/lib/theme';

/** Settings live in their own stack inside the modal, so sub-pages slide in. */
export default function SettingsLayout() {
  const c = usePalette();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.scheme === 'dark' ? '#0E0E10' : '#F2F2F5' } }} />;
}
