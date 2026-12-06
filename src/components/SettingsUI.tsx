import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/lib/hooks';
import { font, usePalette } from '@/lib/theme';
import { Back, Chevron, Close } from './icons';

/** A settings sheet: round close/back button, centred title, scrolling body. */
export function Sheet({ title, children, back }: { title: string; children: ReactNode; back?: boolean }) {
  const c = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.sheet, { backgroundColor: c.scheme === 'dark' ? '#0E0E10' : '#F2F2F5' }]}>
      <View style={s.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={back ? 'Back' : 'Close'}
          hitSlop={8}
          onPress={() => (haptic(), router.back())}
          style={({ pressed }) => [s.round, { backgroundColor: c.surfaceHigh, borderColor: c.line }, pressed && { opacity: 0.7 }]}
        >
          {back ? <Back color={c.ink} /> : <Close color={c.ink} />}
        </Pressable>
        <Text style={[s.title, { color: c.ink }]}>{title}</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </View>
  );
}

export function Group({ children, label }: { children: ReactNode; label?: string }) {
  const c = usePalette();
  return (
    <View style={{ marginBottom: 24 }}>
      {label ? <Text style={[s.groupLabel, { color: c.muted }]}>{label}</Text> : null}
      <View style={[s.group, { backgroundColor: c.surfaceHigh, borderColor: c.line }]}>{children}</View>
    </View>
  );
}

type RowProps = {
  icon?: (p: { color: string; size?: number }) => ReactNode;
  title: string;
  value?: string;
  onPress?: () => void;
  first?: boolean;
  chevron?: boolean;
  accessory?: ReactNode;
  external?: boolean;
};

export function Row({ icon: Icon, title, value, onPress, first, chevron = !!onPress, accessory }: RowProps) {
  const c = usePalette();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={() => (haptic(), onPress?.())}
      style={({ pressed }) => [s.row, pressed && onPress && { backgroundColor: c.line }]}
    >
      {Icon ? (
        <View style={s.icon}>
          <Icon color={c.ink} />
        </View>
      ) : null}
      <View style={[s.rowInner, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.line }]}>
        <Text style={[s.rowTitle, { color: c.ink }]}>{title}</Text>
        <View style={s.rowRight}>
          {value ? <Text style={[s.rowValue, { color: c.muted }]}>{value}</Text> : null}
          {accessory}
          {chevron ? <Chevron color={c.muted} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function SwitchRow({ value, onChange, ...row }: Omit<RowProps, 'onPress' | 'accessory' | 'value'> & { value: boolean; onChange: (v: boolean) => void }) {
  const c = usePalette();
  return (
    <Row
      {...row}
      chevron={false}
      accessory={
        <Switch
          value={value}
          onValueChange={(v) => (haptic(), onChange(v))}
          trackColor={{ true: c.ink, false: c.rest }}
          thumbColor={value ? c.bg : '#FFFFFF'}
          ios_backgroundColor={c.rest}
          {...({ activeThumbColor: c.bg, activeTrackColor: c.ink } as object)}
        />
      }
    />
  );
}

/** A row of choices shown as a compact segmented control. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const c = usePalette();
  return (
    <View style={[s.seg, { backgroundColor: c.rest }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => (haptic(), onChange(o.value))}
            style={[s.segItem, on && { backgroundColor: c.surfaceHigh, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }]}
          >
            <Text style={[s.segText, { color: on ? c.ink : c.muted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 10 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 17, ...font.semibold },
  body: { paddingHorizontal: 18, paddingTop: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  groupLabel: { fontSize: 13, marginLeft: 16, marginBottom: 8, ...font.medium },
  group: { borderRadius: 22, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16 },
  icon: { width: 30, marginRight: 12, alignItems: 'center' },
  rowInner: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16 },
  rowTitle: { fontSize: 17, ...font.regular },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowValue: { fontSize: 17, ...font.regular },
  seg: { flexDirection: 'row', borderRadius: 10, padding: 2 },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  segText: { fontSize: 14, ...font.medium },
});
