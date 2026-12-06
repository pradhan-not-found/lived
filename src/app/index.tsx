import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import { DotGrid } from '@/components/DotGrid';
import { Check, More, Share, UpDown } from '@/components/icons';
import { haptic, useNow } from '@/lib/hooks';
import { useSettings } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { describeDot, headline, MODES, parseBirth, progress, type Mode } from '@/lib/time';

export default function Home() {
  const c = usePalette();
  const now = useNow();
  const { mode, display, birth, lifespan, showHeader, set } = useSettings();
  const [menu, setMenu] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);
  const shot = useRef<ComponentRef<typeof View>>(null);

  const born = parseBirth(birth);
  const p = progress(mode, now, born, lifespan);
  const dot = scrub != null ? describeDot(mode, scrub, now, born) : null;
  const title = dot ? dot.title : headline(p, display);
  const caption = dot ? dot.caption : p.caption;

  // Life needs a birthday: ask once, the first time Life is picked.
  const choose = (m: Mode) => {
    haptic();
    setMenu(false);
    set({ mode: m });
    if (m === 'life' && !birth) setTimeout(() => router.push('/settings/age'), 180);
  };

  useEffect(() => {
    if (scrub != null) haptic();
  }, [scrub]);

  const share = async () => {
    haptic('light');
    try {
      const uri = await captureRef(shot as never, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your dots' });
    } catch {
      // sharing dismissed or unavailable
    }
  };

  return (
    <SafeAreaView style={[s.screen, { backgroundColor: c.bg }]} edges={['top', 'bottom']}>
      {/* The shareable canvas: header + dots */}
      <View ref={shot} collapsable={false} style={[s.canvas, { backgroundColor: c.bg }]}>
        <View style={s.topRow}>
          {Platform.OS !== 'web' ? (
            <RoundButton label="Share" bg={c.surface} line={c.line} onPress={share}>
              <Share color={c.ink} size={19} />
            </RoundButton>
          ) : (
            <View />
          )}
          <RoundButton label="Settings" bg={c.surface} line={c.line} onPress={() => (haptic(), router.push('/settings'))}>
            <More color={c.ink} />
          </RoundButton>
        </View>

        {showHeader ? (
          <View style={s.header} accessibilityLiveRegion="polite">
            <Text style={[s.big, { color: c.ink }]} numberOfLines={1} adjustsFontSizeToFit>
              {title}
            </Text>
            <Text style={[s.caption, { color: c.muted }]}>{caption}</Text>
          </View>
        ) : null}

        <View style={s.grid}>
          <DotGrid key={mode} mode={mode} total={p.total} passed={p.passed} ink={c.ink} rest={c.rest} onScrub={setScrub} />
        </View>
      </View>

      {/* Controls */}
      <View style={s.bottom}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View: ${MODES.find((m) => m.value === mode)?.label}`}
          onPress={() => (haptic(), setMenu((v) => !v))}
          style={({ pressed }) => [s.pill, { backgroundColor: c.surface, borderColor: c.line }, pressed && { opacity: 0.7 }]}
        >
          <Text style={[s.pillText, { color: c.ink }]}>{MODES.find((m) => m.value === mode)?.label}</Text>
          <UpDown color={c.muted} />
        </Pressable>

        <RoundButton
          size={52}
          label={display === 'percent' ? 'Show what is left' : 'Show percentage'}
          bg={c.surface}
          line={c.line}
          onPress={() => (haptic(), set({ display: display === 'percent' ? 'count' : 'percent' }))}
        >
          <Animated.Text key={display} entering={ZoomIn.duration(160)} style={[s.toggle, { color: c.ink }]}>
            {display === 'percent' ? '%' : '#'}
          </Animated.Text>
        </RoundButton>
      </View>

      {/* Mode menu, anchored to the pill */}
      {menu ? (
        <>
          <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)} style={StyleSheet.absoluteFill}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenu(false)} accessibilityLabel="Close menu" />
          </Animated.View>
          <Animated.View entering={ZoomIn.duration(180)} exiting={ZoomOut.duration(140)} style={[s.menu, { backgroundColor: c.surface, borderColor: c.line }]}>
            {MODES.map((m) => (
              <Pressable
                key={m.value}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: m.value === mode }}
                onPress={() => choose(m.value)}
                style={({ pressed }) => [s.menuRow, pressed && { backgroundColor: c.line }]}
              >
                <View style={s.menuCheck}>{m.value === mode ? <Check color={c.ink} /> : null}</View>
                <Text style={[s.menuText, { color: c.ink }]}>{m.label}</Text>
              </Pressable>
            ))}
          </Animated.View>
        </>
      ) : null}
    </SafeAreaView>
  );
}

function RoundButton({
  children,
  onPress,
  label,
  bg,
  line,
  size = 48,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
  bg: string;
  line: string;
  size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg, borderColor: line, borderWidth: StyleSheet.hairlineWidth },
        s.center,
        pressed && { opacity: 0.7, transform: [{ scale: 0.96 }] },
      ]}
    >
      {children}
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  canvas: { flex: 1, paddingHorizontal: 26 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, marginHorizontal: -6 },
  header: { marginTop: 28, marginBottom: 28 },
  big: { fontSize: 34, letterSpacing: -0.6, ...font.semibold },
  caption: { fontSize: 22, letterSpacing: -0.3, marginTop: 2, ...font.semibold },
  grid: { flex: 1, marginBottom: 20 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 8, paddingTop: 4 },
  pill: { height: 52, paddingHorizontal: 20, borderRadius: 26, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: StyleSheet.hairlineWidth },
  pillText: { fontSize: 18, ...font.semibold },
  toggle: { fontSize: 22, ...font.semibold },
  center: { alignItems: 'center', justifyContent: 'center' },
  menu: {
    position: 'absolute',
    left: 20,
    bottom: 76,
    width: 240,
    borderRadius: 26,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  menuRow: { height: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: 14, marginHorizontal: 6 },
  menuCheck: { width: 30, alignItems: 'center' },
  menuText: { fontSize: 18, ...font.regular },
});
