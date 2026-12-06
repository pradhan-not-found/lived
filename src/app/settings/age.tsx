import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Check, UpDown } from '@/components/icons';
import { Sheet } from '@/components/SettingsUI';
import { haptic } from '@/lib/hooks';
import { useSettings } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { ageOn, daysInMonth, MONTH_NAMES } from '@/lib/time';

type Field = 'month' | 'day' | 'year';

/** Birthday picker: three dropdowns (month, day, year) and a live summary. */
export default function Age() {
  const c = usePalette();
  const { birth, lifespan, set } = useSettings();
  const now = new Date();
  // Nothing is filled in until you choose it: no made-up birthday.
  const saved = birth ? birth.split('-').map(Number) : null;
  const [year, setYear] = useState<number | null>(saved ? saved[0] : null);
  const [month, setMonth] = useState<number | null>(saved ? saved[1] - 1 : null);
  const [day, setDay] = useState<number | null>(saved ? saved[2] : null);
  const [open, setOpen] = useState<Field | null>(null);

  const maxDay = daysInMonth(year ?? 2000, month ?? 0);
  const safeDay = day == null ? null : Math.min(day, maxDay);
  const pick = (f: Field, v: number) => {
    haptic();
    const next = { y: year, m: month, d: safeDay, [f[0]]: v } as { y: number | null; m: number | null; d: number | null };
    if (f === 'year') setYear(v);
    if (f === 'month') setMonth(v);
    if (f === 'day') setDay(v);
    // Saved only once month, day and year are all chosen.
    if (next.y != null && next.m != null && next.d != null) {
      const dd = Math.min(next.d, daysInMonth(next.y, next.m));
      set({ birth: `${next.y}-${String(next.m + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}` });
    }
    setOpen(null);
  };

  const complete = year != null && month != null && safeDay != null;
  const age = complete ? ageOn(new Date(year, month, safeDay), now) : 0;
  const left = Math.max(0, lifespan - age);
  const years = Array.from({ length: now.getFullYear() - 1919 }, (_, i) => now.getFullYear() - i);

  const options: Record<Field, { value: number; label: string }[]> = {
    month: MONTH_NAMES.map((label, value) => ({ value, label })),
    day: Array.from({ length: maxDay }, (_, i) => ({ value: i + 1, label: String(i + 1) })),
    year: years.map((v) => ({ value: v, label: String(v) })),
  };
  const current: Record<Field, number | null> = { month, day: safeDay, year };
  const placeholder: Record<Field, string> = { month: 'Month', day: 'Day', year: 'Year' };

  return (
    <Sheet title="My Age" back>
      <View style={[s.summary, { backgroundColor: c.surfaceHigh, borderColor: c.line }]}>
        {complete ? (
          <>
            <Text style={[s.summaryBig, { color: c.ink }]}>{age} years old</Text>
            <Text style={[s.summarySub, { color: c.muted }]}>
              {left} {left === 1 ? 'year' : 'years'} left of a {lifespan}-year lifespan
            </Text>
          </>
        ) : (
          <>
            <Text style={[s.summaryBig, { color: c.ink }]}>Your birthday</Text>
            <Text style={[s.summarySub, { color: c.muted }]}>Choose the month, day and year you were born.</Text>
          </>
        )}
      </View>

      <Text style={[s.label, { color: c.muted }]}>Birthday</Text>
      <View style={s.fields}>
        {(['month', 'day', 'year'] as Field[]).map((f) => (
          <Pressable
            key={f}
            accessibilityRole="button"
            accessibilityLabel={`Birth ${f}`}
            onPress={() => (haptic(), setOpen(open === f ? null : f))}
            style={[s.field, f === 'month' && { flex: 1.6 }, { backgroundColor: c.surfaceHigh, borderColor: open === f ? c.ink : c.line }]}
          >
            <Text style={[s.fieldText, { color: current[f] == null ? c.muted : c.ink }]} numberOfLines={1}>
              {options[f].find((o) => o.value === current[f])?.label ?? placeholder[f]}
            </Text>
            <UpDown color={c.muted} size={14} />
          </Pressable>
        ))}
      </View>

      {open ? (
        <Animated.View entering={FadeIn.duration(150)} layout={LinearTransition} style={[s.list, { backgroundColor: c.surfaceHigh, borderColor: c.line }]}>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 320 }} contentContainerStyle={{ paddingVertical: 6 }}>
            {options[open].map((o) => {
              const on = o.value === current[open];
              return (
                <Pressable key={o.value} onPress={() => pick(open, o.value)} style={({ pressed }) => [s.option, pressed && { backgroundColor: c.line }]}>
                  <View style={{ width: 28 }}>{on ? <Check color={c.ink} size={16} /> : null}</View>
                  <Text style={[s.optionText, { color: c.ink }, on && font.semibold]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>
      ) : null}

      <Text style={[s.note, { color: c.muted }]}>Used only on this device to draw your Life view. Nothing leaves your phone.</Text>
    </Sheet>
  );
}

const s = StyleSheet.create({
  summary: { borderRadius: 22, padding: 22, borderWidth: StyleSheet.hairlineWidth, marginBottom: 28 },
  summaryBig: { fontSize: 30, letterSpacing: -0.6, ...font.semibold },
  summarySub: { fontSize: 15, marginTop: 4, ...font.regular },
  label: { fontSize: 13, marginLeft: 6, marginBottom: 8, ...font.medium },
  fields: { flexDirection: 'row', gap: 10 },
  field: { flex: 1, height: 52, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  fieldText: { fontSize: 17, flexShrink: 1, ...font.medium },
  list: { marginTop: 10, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  option: { height: 46, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  optionText: { fontSize: 17, ...font.regular },
  note: { fontSize: 13, lineHeight: 18, marginTop: 20, marginHorizontal: 6, ...font.regular },
});
