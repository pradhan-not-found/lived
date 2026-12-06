import { useEffect } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/lib/hooks';
import { font, usePalette } from '@/lib/theme';
import { checkForUpdate, installedVersion, installUpdate, snoozeUpdate, useUpdate } from '@/lib/update';
import { Logo } from './Logo';
import { useSheetColors } from './SettingsUI';

/** Checks for a newer Lived when the app opens or comes back, and offers it in a sheet. */
export function UpdateSheet({ ready }: { ready: boolean }) {
  const c = usePalette();
  const k = useSheetColors();
  const insets = useSafeAreaInsets();
  const { update, visible } = useUpdate();

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => checkForUpdate(), 1200);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') checkForUpdate();
    });
    return () => {
      clearTimeout(t);
      sub.remove();
    };
  }, [ready]);

  if (!update) return null;
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={snoozeUpdate}>
      <Animated.View entering={FadeIn.duration(200)} style={[StyleSheet.absoluteFill, s.scrim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={snoozeUpdate} accessibilityLabel="Not now" />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(320)} style={[s.sheet, { backgroundColor: k.sheet, paddingBottom: insets.bottom + 20 }]}>
        <View style={[s.grabber, { backgroundColor: c.line }]} />
        <View style={s.head}>
          <Logo size={56} />
          <View style={s.headText}>
            <Text style={[s.kicker, { color: c.muted }]}>Update available</Text>
            <Text style={[s.version, { color: c.ink }]}>Lived {update.version}</Text>
          </View>
        </View>

        {update.title ? <Text style={[s.title, { color: c.ink }]}>{update.title}</Text> : null}
        {update.summary ? (
          <Text style={[s.summary, { color: c.muted }]} numberOfLines={5}>
            {update.summary}
          </Text>
        ) : null}
        <Text style={[s.note, { color: c.muted }]}>You have {installedVersion()}. The update installs over it and keeps your settings.</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => (haptic('light'), installUpdate())}
          style={({ pressed }) => [s.primary, { backgroundColor: c.ink }, pressed && { opacity: 0.85 }]}
        >
          <Text style={[s.primaryText, { color: c.bg }]}>Update now</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => (haptic(), snoozeUpdate())} style={({ pressed }) => [s.secondary, pressed && { opacity: 0.6 }]}>
          <Text style={[s.secondaryText, { color: c.muted }]}>Not now</Text>
        </Pressable>
      </Animated.View>
    </Modal>
  );
}

const s = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 10, maxWidth: 640, alignSelf: 'center', width: '100%' },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, marginBottom: 22 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  headText: { flex: 1 },
  kicker: { fontSize: 14, ...font.medium },
  version: { fontSize: 24, letterSpacing: -0.4, marginTop: 2, ...font.semibold },
  title: { fontSize: 19, lineHeight: 25, marginTop: 24, ...font.semibold },
  summary: { fontSize: 16, lineHeight: 23, marginTop: 8, ...font.regular },
  note: { fontSize: 13.5, lineHeight: 19, marginTop: 16, opacity: 0.85, ...font.regular },
  primary: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginTop: 26 },
  primaryText: { fontSize: 17, ...font.semibold },
  secondary: { height: 50, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { fontSize: 16, ...font.medium },
});
