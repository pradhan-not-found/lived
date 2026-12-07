import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check } from '@/components/icons';
import { Group, Row, Sheet, useSheetColors } from '@/components/SettingsUI';
import { haptic, useNow } from '@/lib/hooks';
import { useSettings } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { MODES, type Mode } from '@/lib/time';
import { wallpaper, type WallpaperStatus } from '@/lib/wallpaper';
import { TOP_CLEAR, wallpaperLayout } from '@/lib/wallpaperLayout';
import { widgetProps, type WidgetProps } from '@/lib/widgets';

/** Pick what the widget and wallpaper show, preview them, and how to add them. */
export default function WidgetSettings() {
  const c = usePalette();
  const k = useSheetColors();
  const now = useNow();
  const { widgetMode, birth, lifespan, set } = useSettings();
  const w = widgetProps(widgetMode, now, birth, lifespan);
  const android = Platform.OS === 'android';
  const canWallpaper = android && wallpaper.available();
  const [status, setStatus] = useState<WallpaperStatus>(() => wallpaper.status());
  const refresh = useCallback(() => setStatus(wallpaper.status()), []);
  // Refresh on focus, and when coming back from the system wallpaper screen, which
  // leaves this screen focused the whole time.
  useFocusEffect(refresh);
  useEffect(() => {
    if (!canWallpaper) return;
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, [canWallpaper, refresh]);
  // Lived claims only the screens it can verify; see modules/lived-wallpaper/.../Still.kt.
  const anySet = status.home || status.lock;
  const setWallpaper = () => {
    haptic();
    if (!wallpaper.set()) setStatus({ ...wallpaper.status(), error: 'No wallpaper app on this phone could take the image.' });
  };
  const wallBody = anySet
    ? `${status.lock && status.home ? 'On your Lock Screen and Home Screen' : status.lock ? 'On your Lock Screen' : 'On your Home Screen'}. ${updatedLine(status)}`
    : 'Opens your phone’s own wallpaper screen. Choose Lock screen, Home screen or both.';

  // Without a birthday the wallpaper shows the year, as it can't show a life.
  const wallMode: Mode = widgetMode === 'life' && !birth ? 'year' : widgetMode;
  const wp = widgetProps(wallMode, now, birth, lifespan);

  const time = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const day = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  // small dot previews
  const cols = w.total <= 24 ? 6 : w.total <= 31 ? 7 : 15;
  const shown = Math.min(w.total, cols * 6);
  const lit = Math.round((w.passed / w.total) * shown);

  return (
    <Sheet title="Widget & Wallpaper" back>
      {canWallpaper ? (
        <>
          <Text style={[s.label, { color: c.muted }]}>Lock Screen</Text>
          <View style={[s.wallRow, { backgroundColor: k.group }]}>
            <WallpaperPreview mode={wallMode} props={wp} time={time} day={day} />
            <View style={s.wallSide}>
              <Text style={[s.wallTitle, { color: c.ink }]}>Your dots as your wallpaper</Text>
              <Text style={[s.wallBody, { color: c.muted }]}>{wallBody}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Opens your phone’s wallpaper screen with today’s dots"
                onPress={setWallpaper}
                style={({ pressed }) => [s.wallButton, { backgroundColor: c.ink }, pressed && { opacity: 0.8 }]}
              >
                <Text style={[s.wallButtonText, { color: c.bg }]}>{anySet ? 'Set again' : 'Set wallpaper'}</Text>
              </Pressable>
              <View style={s.wallWhere}>
                <Where on={status.lock} label="Lock Screen" color={c.ink} muted={c.muted} />
                <Where on={status.home} label="Home Screen" color={c.ink} muted={c.muted} />
              </View>
            </View>
          </View>
          {status.error ? <Text style={[s.wallNote, { color: c.ink }]}>{status.error}</Text> : null}
          {status.keepsOwnLockScreen ? (
            <Text style={[s.wallNote, { color: c.muted }]}>
              {'Xiaomi phones look after their own Lock Screen. If it doesn’t show the dots, tap Set wallpaper and choose Lock screen; to refresh it, set it again.'}
            </Text>
          ) : null}
          <View style={[s.wallControls, { backgroundColor: k.group }]}>
            {anySet ? (
              <View style={s.controlRow}>
                <View style={s.controlText}>
                  <Text style={[s.controlTitle, { color: c.ink }]}>Update every day</Text>
                  <Text style={[s.controlSub, { color: c.muted }]}>Redraws at midnight{widgetMode === 'day' ? ', and every hour in Day view' : ''}.</Text>
                </View>
                <Switch
                  value={status.autoUpdate}
                  onValueChange={(v) => {
                    haptic();
                    wallpaper.setAutoUpdate(v);
                    refresh();
                  }}
                  trackColor={{ true: c.ink, false: c.rest }}
                  thumbColor={status.autoUpdate ? c.bg : '#FFFFFF'}
                />
              </View>
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => (haptic(), wallpaper.openSettings())} style={({ pressed }) => [s.controlRow, anySet && s.controlBorder, anySet && { borderTopColor: c.line }, pressed && { opacity: 0.6 }]}>
              <View style={s.controlText}>
                <Text style={[s.controlTitle, { color: c.ink }]}>Change or remove</Text>
                <Text style={[s.controlSub, { color: c.muted }]}>In your phone’s wallpaper settings, any time.</Text>
              </View>
            </Pressable>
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
                  <Text style={font.semibold}>Wallpaper</Text>
                  <Text style={{ color: c.muted }}>{'\n'}Tap Set wallpaper above and choose Lock screen, or Home and lock screens. Lived keeps it up to date.</Text>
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

const WALL_W = 132;
const WALL_H = (WALL_W * 19.5) / 9;

/** A true miniature of the live wallpaper: same layout maths as the native painter. */
function WallpaperPreview({ mode, props, time, day }: { mode: Mode; props: WidgetProps; time: string; day: string }) {
  const l = wallpaperLayout(mode, props.total, WALL_W, WALL_H, false);
  return (
    <View style={s.wall} accessible accessibilityLabel={`Wallpaper preview: ${props.left}, ${props.pct}%`}>
      <Svg width={WALL_W} height={WALL_H} style={StyleSheet.absoluteFill}>
        {Array.from({ length: props.total }, (_, i) => (
          <Circle
            key={i}
            cx={l.originX + (i % l.cols) * l.pitch + l.pitch / 2}
            cy={l.originY + Math.floor(i / l.cols) * l.pitch + l.pitch / 2}
            r={l.radius}
            fill={i <= props.passed ? '#FFFFFF' : '#262628'}
          />
        ))}
      </Svg>
      {/* Where Android draws its clock: the wallpaper keeps this band clear. */}
      <View style={[s.wallClock, { height: WALL_H * TOP_CLEAR }]}>
        <Text style={s.wallTime}>{time}</Text>
        <Text style={s.wallDate}>{day}</Text>
      </View>
      <Text style={[s.wallFoot, { top: l.captionY - l.textSize, fontSize: l.textSize, lineHeight: l.textSize * 1.25 }]}>
        {props.left} <Text style={s.wallPct}>· {props.pct}%</Text>
      </Text>
    </View>
  );
}

/** "Updated today at 00:01 · next at midnight" */
function updatedLine(st: WallpaperStatus) {
  if (!st.appliedAt) return st.autoUpdate ? 'It updates by itself.' : '';
  const t = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const applied = new Date(st.appliedAt);
  const today = new Date().toDateString() === applied.toDateString();
  const when = today ? `today at ${t(st.appliedAt)}` : applied.toLocaleDateString([], { day: 'numeric', month: 'short' });
  const next = st.autoUpdate && st.nextAt ? (new Date(st.nextAt).getHours() === 0 ? 'next at midnight' : `next at ${t(st.nextAt)}`) : '';
  return `Updated ${when}${next ? ` · ${next}` : ''}.`;
}

function Where({ on, label, color, muted }: { on: boolean; label: string; color: string; muted: string }) {
  return (
    <View style={s.whereRow}>
      <View style={[s.whereDot, { backgroundColor: on ? color : 'transparent', borderColor: on ? color : muted }]} />
      <Text style={[s.whereText, { color: on ? color : muted }]}>
        {label}
        {on ? '' : ' · not set'}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, marginLeft: 18, marginBottom: 10, ...font.medium },
  wallRow: { flexDirection: 'row', gap: 18, borderRadius: 26, padding: 14, marginBottom: 32, alignItems: 'center' },
  wall: { width: WALL_W, height: WALL_H, borderRadius: 22, backgroundColor: '#000', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  wallClock: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', paddingTop: 6 },
  wallTime: { color: '#FFFFFF', fontSize: 26, letterSpacing: -0.8, ...font.semibold },
  wallDate: { color: 'rgba(255,255,255,0.75)', fontSize: 9.5, marginTop: 1, ...font.medium },
  wallFoot: { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.5)', ...font.medium },
  wallPct: { color: '#FFFFFF', ...font.semibold },
  wallSide: { flex: 1, gap: 8 },
  wallTitle: { fontSize: 18, lineHeight: 23, ...font.semibold },
  wallBody: { fontSize: 14.5, lineHeight: 20, ...font.regular },
  wallButton: { marginTop: 8, height: 46, borderRadius: 23, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  wallButtonOn: { borderWidth: 1 },
  wallButtonText: { fontSize: 15, ...font.semibold },
  wallWhere: { gap: 6, marginTop: 6 },
  wallNote: { fontSize: 13.5, lineHeight: 19, marginTop: -18, marginBottom: 24, marginHorizontal: 18, ...font.regular },
  wallControls: { borderRadius: 26, marginTop: -12, marginBottom: 32 },
  controlRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, minHeight: 64, paddingVertical: 10 },
  controlBorder: { borderTopWidth: StyleSheet.hairlineWidth },
  controlText: { flex: 1 },
  controlTitle: { fontSize: 17, ...font.regular },
  controlSub: { fontSize: 13, marginTop: 2, ...font.regular },
  whereRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  whereDot: { width: 7, height: 7, borderRadius: 3.5, borderWidth: 1 },
  whereText: { fontSize: 13, ...font.medium },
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
