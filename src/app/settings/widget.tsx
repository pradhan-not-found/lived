import { StyleSheet, Text, View } from 'react-native';
import { Check } from '@/components/icons';
import { Group, Row, Sheet } from '@/components/SettingsUI';
import { useNow } from '@/lib/hooks';
import { useSettings } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { MODES } from '@/lib/time';
import { widgetProps } from '@/lib/widgets';

/** Pick what the widgets show, see a preview, and how to add them. */
export default function WidgetSettings() {
  const c = usePalette();
  const now = useNow();
  const { widgetMode, birth, lifespan, set } = useSettings();
  const w = widgetProps(widgetMode, now, birth, lifespan);
  const time = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  const day = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' });

  // a small dot preview like the Home Screen widget
  const cols = w.total <= 31 ? 7 : 15;
  const shown = Math.min(w.total, cols * 6);
  const lit = Math.round((w.passed / w.total) * shown);

  return (
    <Sheet title="Widget" back>
      <Text style={[s.label, { color: c.muted }]}>Lock Screen</Text>
      <View style={s.lock}>
        <Text style={s.lockLine}>
          {day}  {w.line}
        </Text>
        <Text style={s.lockTime}>{time}</Text>
      </View>

      <Text style={[s.label, { color: c.muted }]}>Home Screen</Text>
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

      <Group label="Widget shows">
        {MODES.map((m, i) => (
          <Row key={m.value} first={i === 0} title={m.label} chevron={false} onPress={() => set({ widgetMode: m.value })} accessory={widgetMode === m.value ? <Check color={c.ink} /> : null} />
        ))}
      </Group>

      <Text style={[s.label, { color: c.muted }]}>How to add</Text>
      <View style={[s.steps, { backgroundColor: c.surfaceHigh, borderColor: c.line }]}>
        <Text style={[s.step, { color: c.ink }]}>
          <Text style={font.semibold}>Lock Screen</Text>
          <Text style={{ color: c.muted }}>{'\n'}Touch and hold the Lock Screen, tap Customise, then add Lived above the clock.</Text>
        </Text>
        <View style={[s.stepLine, { backgroundColor: c.line }]} />
        <Text style={[s.step, { color: c.ink }]}>
          <Text style={font.semibold}>Home Screen</Text>
          <Text style={{ color: c.muted }}>{'\n'}Touch and hold the Home Screen, tap Edit › Add Widget, and choose Lived.</Text>
        </Text>
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, marginLeft: 6, marginBottom: 8, ...font.medium },
  lock: { borderRadius: 24, backgroundColor: '#000', paddingVertical: 22, alignItems: 'center', marginBottom: 24, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.1)' },
  lockLine: { color: '#FFFFFF', fontSize: 15, opacity: 0.92, ...font.medium },
  lockTime: { color: '#FFFFFF', fontSize: 76, lineHeight: 84, letterSpacing: -2, ...font.semibold },
  homeRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  home: { flex: 1.6, borderRadius: 24, backgroundColor: '#000', padding: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.1)', justifyContent: 'space-between', minHeight: 150 },
  homeSmall: { flex: 1, justifyContent: 'flex-end' },
  homeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  homePct: { color: '#FFFFFF', fontSize: 17, ...font.semibold },
  homeLabel: { color: '#8E8E93', fontSize: 12, ...font.medium },
  ringPct: { color: '#FFFFFF', fontSize: 34, letterSpacing: -1, ...font.semibold },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  steps: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 18 },
  step: { fontSize: 15, lineHeight: 21, ...font.regular },
  stepLine: { height: StyleSheet.hairlineWidth, marginVertical: 14 },
});
