import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Sheet } from '@/components/SettingsUI';
import { haptic } from '@/lib/hooks';
import { useSettings } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { ageOn, parseBirth } from '@/lib/time';

const PRESETS = [70, 80, 90, 100, 110];
const MIN = 30;
const MAX = 130;

/** Lifespan: a stepper with presets and a live "years left" line. */
export default function Lifespan() {
  const c = usePalette();
  const { lifespan, birth, set } = useSettings();
  const born = parseBirth(birth);
  const age = born ? ageOn(born, new Date()) : null;
  const change = (v: number) => {
    const next = Math.max(MIN, Math.min(MAX, v));
    if (next !== lifespan) haptic();
    set({ lifespan: next });
  };

  return (
    <Sheet title="Lifespan" back>
      <View style={[s.card, { backgroundColor: c.surfaceHigh, borderColor: c.line }]}>
        <View style={s.stepper}>
          <Step label="−" onPress={() => change(lifespan - 1)} c={c} a11y="One year less" />
          <View style={{ alignItems: 'center' }}>
            <Text style={[s.value, { color: c.ink }]}>{lifespan}</Text>
            <Text style={[s.unit, { color: c.muted }]}>years</Text>
          </View>
          <Step label="+" onPress={() => change(lifespan + 1)} c={c} a11y="One year more" />
        </View>
        <Text style={[s.left, { color: c.muted }]}>
          {age != null ? `${Math.max(0, lifespan - age)} years left at age ${age}` : 'Set your birthday to see the years left'}
        </Text>
      </View>

      <View style={s.presets}>
        {PRESETS.map((p) => {
          const on = p === lifespan;
          return (
            <Pressable
              key={p}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => change(p)}
              style={[s.chip, { backgroundColor: on ? c.ink : c.surfaceHigh, borderColor: on ? c.ink : c.line }]}
            >
              <Text style={[s.chipText, { color: on ? c.bg : c.ink }]}>{p}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[s.note, { color: c.muted }]}>Life is drawn as one dot per month of this lifespan.</Text>
    </Sheet>
  );
}

function Step({ label, onPress, c, a11y }: { label: string; onPress: () => void; c: ReturnType<typeof usePalette>; a11y: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={onPress}
      style={({ pressed }) => [s.step, { backgroundColor: c.surface, borderColor: c.line }, pressed && { opacity: 0.6 }]}
    >
      <Text style={[s.stepText, { color: c.ink }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, padding: 22, borderWidth: StyleSheet.hairlineWidth },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  step: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  stepText: { fontSize: 26, lineHeight: 30, ...font.regular },
  value: { fontSize: 64, letterSpacing: -2.5, lineHeight: 70, fontVariant: ['tabular-nums'], ...font.semibold },
  unit: { fontSize: 15, ...font.medium },
  left: { textAlign: 'center', fontSize: 15, marginTop: 18, ...font.regular },
  presets: { flexDirection: 'row', gap: 8, marginTop: 18, flexWrap: 'wrap' },
  chip: { flexGrow: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, minWidth: 56 },
  chipText: { fontSize: 16, ...font.semibold },
  note: { fontSize: 13, marginTop: 18, marginHorizontal: 6, ...font.regular },
});
