import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from '@/components/icons';
import { Group, Row, Sheet, useSheetColors } from '@/components/SettingsUI';
import { haptic, useNow } from '@/lib/hooks';
import { useSettings } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { MODES } from '@/lib/time';
import { wallpaper } from '@/lib/wallpaper';
import { widgetProps } from '@/lib/widgets';

/** Pick what the widget and wallpaper show, preview them, and how to add them. */
export default function WidgetSettings() {
  const c = usePalette();
  const k = useSheetColors();
  const now = useNow();
  const { widgetMode, birth, lifespan, set } = useSettings();
  const w = widgetProps(widgetMode, now, birth, lifespan);
  const android = Platform.OS === 'android';
  const canWallpaper = android && wallpaper.available();
  const [active, setActive] = useState(false);
  // Refresh when coming back from the system wallpaper screen.
  useFocusEffect(useCallback(() => setActive(wallpaper.active()), []));

  const time = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const day = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  // small dot previews
  const cols = w.total <= 24 ? 6 : w.total <= 31 ? 7 : 15;
  const shown = Math.min(w.total, cols * 6);
  const lit = Math.round((w.passed / w.total) * shown);
  const wallCols = w.total <= 24 ? 6 : w.total <= 31 ? 7 : w.total <= 366 ? 15 : 24;
  const wallShown = Math.min(w.total, wallCols * 26);
  const wallLit = Math.round(((w.passed + 1) / w.total) * wallShown);
  const wallDot = w.total <= 31 ? 10 : w.total <= 366 ? 5 : 3.4;

  return (
    <Sheet title="Widget & Wallpaper" back>
      {canWallpaper ? (
        <>
          <Text style={[s.label, { color: c.muted }]}>Lock Screen</Text>
          <View style={[s.wallRow, { backgroundColor: k.group }]}>
            <View style={s.wall}>
              <Text style={s.wallTime}>{time}</Text>
              <Text style={s.wallDate}>{day}</Text>
              <View style={[s.wallDots, { width: wallCols * (wallDot + wallDot * 0.6) }]}>
                {Array.from({ length: wallShown }, (_, i) => (
                  <View
                    key={i}
                    style={{ width: wallDot, height: wallDot, borderRadius: wallDot / 2, margin: wallDot * 0.3, backgroundColor: i < wallLit ? '#FFFFFF' : '#262628' }}
                  />
                ))}
              </View>
              <Text style={s.wallFoot}>
                {w.left} <Text style={s.wallPct}>· {w.pct}%</Text>
              </Text>
            </View>
            <View style={s.wallSide}>
              <Text style={[s.wallTitle, { color: c.ink }]}>Your time, on your Lock Screen</Text>
              <Text style={[s.wallBody, { color: c.muted }]}>Lived becomes your Lock Screen wallpaper and updates by itself every day.</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  haptic();
                  wallpaper.open();
                }}
                style={({ pressed }) => [s.wallButton, { backgroundColor: active ? 'transparent' : c.ink, borderColor: c.line }, active && s.wallButtonOn, pressed && { opacity: 0.8 }]}
              >
                {active ? <Check color={c.ink} size={16} /> : null}
                <Text style={[s.wallButtonText, { color: active ? c.ink : c.bg }]}>{active ? 'Lived is your wallpaper' : 'Set as wallpaper'}</Text>
              </Pressable>
            </View>
          </View>
        </>
      ) : null}

      {!android ? (
        <>
          <Text style={[s.label, { color: c.muted }]}>Lock Screen</Text>
          <View style={s.lock}>
            <Text style={s.lockLine}>
              {day}  {w.line}
            </Text>
            <Text style={s.lockTime}>{time}</Text>
          </View>
        </>
      ) : null}

      <Text style={[s.label, { color: c.muted }]}>Home Screen widget</Text>
      <View style={s.homeRow}>
        <View style={s.home}>
          <View style={s.homeHead}>
            <Text style={s.homePct}>{w.pct}%</Text>
            <Text style={s.homeLabel}>{w.label}</Text>
          </View>
          <View style={[s.dots, { width: cols * 9 }]}>
            {Array.from({ length: shown }, (_, i) => (
              <View key={i} style={[s.dot, { backgroundColor: i < lit ? '#FFFFFF' : '#2C2C30' }]} />
            ))}
          </View>
        </View>
        <View style={[s.home, s.homeSmall]}>
          <Text style={s.ringPct}>{w.pct}%</Text>
          <Text style={s.homeLabel}>{w.left}</Text>
        </View>
      </View>

      <Group label={canWallpaper ? 'Lock Screen and widget show' : 'Widget shows'}>
        {MODES.map((m, i) => (
          <Row key={m.value} first={i === 0} title={m.label} chevron={false} onPress={() => set({ widgetMode: m.value })} accessory={widgetMode === m.value ? <Check color={c.ink} /> : null} />
        ))}
      </Group>

      <Text style={[s.label, { color: c.muted }]}>How to add</Text>
      <View style={[s.steps, { backgroundColor: k.group }]}>
        {android ? (
          <>
            {canWallpaper ? (
              <>
                <Text style={[s.step, { color: c.ink }]}>
                  <Text style={font.semibold}>Lock Screen</Text>
                  <Text style={{ color: c.muted }}>{'\n'}Tap Set as wallpaper above, then choose Lock screen, or Home and lock screens. Lived stays up to date by itself.</Text>
                </Text>
                <View style={[s.stepLine, { backgroundColor: c.line }]} />
              </>
            ) : null}
            <Text style={[s.step, { color: c.ink }]}>
              <Text style={font.semibold}>Home Screen widget</Text>
              <Text style={{ color: c.muted }}>{'\n'}Touch and hold an empty spot on your Home Screen, tap Widgets, find Lived and drag it into place.</Text>
            </Text>
          </>
        ) : (
          <>
            <Text style={[s.step, { color: c.ink }]}>
              <Text style={font.semibold}>Lock Screen</Text>
              <Text style={{ color: c.muted }}>{'\n'}Touch and hold the Lock Screen, tap Customise, then add Lived above the clock.</Text>
            </Text>
            <View style={[s.stepLine, { backgroundColor: c.line }]} />
            <Text style={[s.step, { color: c.ink }]}>
              <Text style={font.semibold}>Home Screen</Text>
              <Text style={{ color: c.muted }}>{'\n'}Touch and hold the Home Screen, tap Edit › Add Widget, and choose Lived.</Text>
            </Text>
          </>
        )}
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, marginLeft: 18, marginBottom: 10, ...font.medium },
  wallRow: { flexDirection: 'row', gap: 18, borderRadius: 26, padding: 14, marginBottom: 32, alignItems: 'center' },
  wall: { width: 132, aspectRatio: 9 / 19.5, borderRadius: 22, backgroundColor: '#000', alignItems: 'center', paddingTop: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  wallTime: { color: '#FFFFFF', fontSize: 26, letterSpacing: -0.8, ...font.semibold },
  wallDate: { color: 'rgba(255,255,255,0.75)', fontSize: 9.5, marginTop: 1, ...font.medium },
  wallDots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', marginTop: 'auto' },
  wallFoot: { color: 'rgba(255,255,255,0.5)', fontSize: 8.5, marginTop: 8, marginBottom: 'auto', ...font.medium },
  wallPct: { color: '#FFFFFF', ...font.semibold },
  wallSide: { flex: 1, gap: 8 },
  wallTitle: { fontSize: 18, lineHeight: 23, ...font.semibold },
  wallBody: { fontSize: 14.5, lineHeight: 20, ...font.regular },
  wallButton: { marginTop: 8, height: 46, borderRadius: 23, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  wallButtonOn: { borderWidth: 1 },
  wallButtonText: { fontSize: 15, ...font.semibold },
  lock: { borderRadius: 24, backgroundColor: '#000', paddingVertical: 22, alignItems: 'center', marginBottom: 32, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.1)' },
  lockLine: { color: '#FFFFFF', fontSize: 15, opacity: 0.92, ...font.medium },
  lockTime: { color: '#FFFFFF', fontSize: 76, lineHeight: 84, letterSpacing: -2, ...font.semibold },
  homeRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  home: { flex: 1.6, borderRadius: 24, backgroundColor: '#000', padding: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.1)', justifyContent: 'space-between', minHeight: 150 },
  homeSmall: { flex: 1, justifyContent: 'flex-end' },
  homeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  homePct: { color: '#FFFFFF', fontSize: 17, ...font.semibold },
  homeLabel: { color: '#8E8E93', fontSize: 12, ...font.medium },
  ringPct: { color: '#FFFFFF', fontSize: 34, letterSpacing: -1, ...font.semibold },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  steps: { borderRadius: 26, padding: 20 },
  step: { fontSize: 15.5, lineHeight: 22, ...font.regular },
  stepLine: { height: StyleSheet.hairlineWidth, marginVertical: 16 },
});
