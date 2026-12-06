import { router } from 'expo-router';
import { type ComponentRef, type ReactNode, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '@/lib/hooks';
import { font, usePalette } from '@/lib/theme';
import { Back, Check, Chevron, Close, UpDown } from './icons';

/** Colours for the settings sheet, a step lighter than the main screen, as in iOS Settings. */
export function useSheetColors() {
  const c = usePalette();
  return c.scheme === 'dark'
    ? { backdrop: '#000000', sheet: '#1A1A1C', group: '#262628', button: '#2C2C2F', menu: '#2C2C2F' }
    : { backdrop: '#DADADF', sheet: '#F2F2F6', group: '#FFFFFF', button: '#FFFFFF', menu: '#FFFFFF' };
}

/**
 * A settings sheet: round close/back button, centred title, scrolling body.
 * On Android the screen is full height, so it is drawn as a rounded sheet that starts
 * below the status bar on every phone; on iOS the system sheet already does this.
 */
export function Sheet({ title, children, back }: { title: string; children: ReactNode; back?: boolean }) {
  const c = usePalette();
  const k = useSheetColors();
  const insets = useSafeAreaInsets();
  const android = Platform.OS === 'android';
  return (
    <View style={[s.fill, { backgroundColor: android ? k.backdrop : k.sheet, paddingTop: android ? insets.top + 8 : 0 }]}>
      <View style={[s.sheet, { backgroundColor: k.sheet }, android && s.sheetRounded]}>
        <View style={s.head}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={back ? 'Back' : 'Close'}
            hitSlop={8}
            onPress={() => (haptic(), router.back())}
            style={({ pressed }) => [s.round, { backgroundColor: k.button, borderColor: c.line }, pressed && { opacity: 0.7 }]}
          >
            {back ? <Back color={c.ink} size={22} /> : <Close color={c.ink} size={22} />}
          </Pressable>
          <Text style={[s.title, { color: c.ink }]} numberOfLines={1}>
            {title}
          </Text>
          <View style={s.roundSpace} />
        </View>
        <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 36 }]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

export function Group({ children, label }: { children: ReactNode; label?: string }) {
  const c = usePalette();
  const k = useSheetColors();
  return (
    <View style={s.groupWrap}>
      {label ? <Text style={[s.groupLabel, { color: c.muted }]}>{label}</Text> : null}
      <View style={[s.group, { backgroundColor: k.group }]}>{children}</View>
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
};

export function Row({ icon: Icon, title, value, onPress, first, chevron = !!onPress, accessory }: RowProps) {
  const c = usePalette();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${title}, ${value}` : title}
      onPress={() => (haptic(), onPress?.())}
      style={({ pressed }) => [s.row, pressed && onPress && { backgroundColor: c.line }]}
    >
      {Icon ? (
        <View style={s.icon}>
          <Icon color={c.ink} size={26} />
        </View>
      ) : null}
      <View style={[s.rowInner, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.scheme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)' }]}>
        <Text style={[s.rowTitle, { color: c.ink }]} numberOfLines={1}>
          {title}
        </Text>
        <View style={s.rowRight}>
          {value ? (
            <Text style={[s.rowValue, { color: c.muted }]} numberOfLines={1}>
              {value}
            </Text>
          ) : null}
          {accessory}
          {chevron ? <Chevron color={c.muted} size={17} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

/**
 * A row that shows its current choice ("Dark ⌃⌄") and opens a small menu of choices
 * right next to it.
 */
export function PickerRow<T extends string | boolean>({
  options,
  value,
  onChange,
  ...row
}: Omit<RowProps, 'onPress' | 'accessory' | 'value' | 'chevron'> & { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const c = usePalette();
  const k = useSheetColors();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { height: H, width: W } = useWindowDimensions();
  const [at, setAt] = useState<{ top: number; right: number; up: boolean } | null>(null);
  const label = options.find((o) => o.value === value)?.label ?? '';

  const open = () => {
    ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      const menuH = options.length * 50 + 16;
      const up = y + h + menuH + 24 > H;
      setAt({ top: up ? y - menuH + 6 : y + h - 6, right: Math.max(12, W - (x + w) + 12), up });
    });
  };

  return (
    <View ref={ref} collapsable={false}>
      <Row {...row} value={label} chevron={false} accessory={<UpDown color={c.muted} size={17} />} onPress={open} />
      <Modal visible={!!at} transparent animationType="none" statusBarTranslucent onRequestClose={() => setAt(null)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setAt(null)} accessibilityLabel="Close menu" />
        {at ? (
          <Animated.View
            entering={ZoomIn.duration(170)}
            exiting={FadeOut.duration(120)}
            style={[s.menu, { top: at.top, right: at.right, backgroundColor: k.menu, borderColor: c.line, transformOrigin: at.up ? 'bottom right' : 'top right' }]}
          >
            {options.map((o) => (
              <Pressable
                key={String(o.value)}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: o.value === value }}
                onPress={() => {
                  haptic();
                  onChange(o.value);
                  setAt(null);
                }}
                style={({ pressed }) => [s.menuRow, pressed && { backgroundColor: c.line }]}
              >
                <View style={s.menuCheck}>{o.value === value ? <Check color={c.ink} size={17} /> : null}</View>
                <Text style={[s.menuText, { color: c.ink }]}>{o.label}</Text>
              </Pressable>
            ))}
          </Animated.View>
        ) : null}
      </Modal>
    </View>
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
  const k = useSheetColors();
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
            style={[s.segItem, on && { backgroundColor: k.group, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }]}
          >
            <Text style={[s.segText, { color: on ? c.ink : c.muted }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  sheet: { flex: 1, overflow: 'hidden' },
  sheetRounded: { borderTopLeftRadius: 30, borderTopRightRadius: 30 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 14 },
  round: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  roundSpace: { width: 52 },
  title: { flex: 1, textAlign: 'center', fontSize: 19, ...font.semibold },
  body: { paddingHorizontal: 18, paddingTop: 24, width: '100%', maxWidth: 600, alignSelf: 'center' },
  groupWrap: { marginBottom: 32 },
  groupLabel: { fontSize: 14, marginLeft: 18, marginBottom: 10, ...font.medium },
  group: { borderRadius: 26, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18 },
  icon: { width: 34, marginRight: 16, alignItems: 'center' },
  rowInner: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingRight: 18 },
  rowTitle: { flexShrink: 1, fontSize: 19, ...font.regular },
  rowRight: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowValue: { fontSize: 19, ...font.regular },
  menu: {
    position: 'absolute',
    minWidth: 200,
    borderRadius: 20,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  menuRow: { height: 50, flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingRight: 22, borderRadius: 12, marginHorizontal: 6 },
  menuCheck: { width: 32, alignItems: 'center' },
  menuText: { fontSize: 18, ...font.regular },
  seg: { flexDirection: 'row', borderRadius: 10, padding: 2 },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  segText: { fontSize: 14, ...font.medium },
});
