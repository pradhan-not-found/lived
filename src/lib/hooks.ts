import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useSettings } from './store';

/** Current time, refreshed every 30 s and whenever the app comes back to the front. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 30_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
  return now;
}

/** Haptics that respect the user's setting. */
export function haptic(kind: 'select' | 'light' | 'success' = 'select') {
  if (Platform.OS === 'web' || !useSettings.getState().haptics) return;
  if (kind === 'select') Haptics.selectionAsync();
  else if (kind === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}
