import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Bubble, Cake, Contrast, Haptic, Header, Info, Person, WidgetIcon } from '@/components/icons';
import { Logo } from '@/components/Logo';
import { Group, PickerRow, Row, Sheet } from '@/components/SettingsUI';
import { LINKS } from '@/lib/links';
import { useSettings, type Appearance } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { ageOn, parseBirth } from '@/lib/time';

const APPEARANCE: { value: Appearance; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];
const ON_OFF = [
  { value: true, label: 'On' },
  { value: false, label: 'Off' },
];
const SHOWN = [
  { value: true, label: 'Shown' },
  { value: false, label: 'Hidden' },
];

export default function Settings() {
  const c = usePalette();
  const { birth, lifespan, appearance, haptics, showHeader, set } = useSettings();
  const born = parseBirth(birth);
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '1.0.0';
  const build = Application.nativeBuildVersion ?? Constants.expoConfig?.android?.versionCode;

  return (
    <Sheet title="Settings">
      <Group>
        <Row first icon={Cake} title="My Age" value={born ? `${ageOn(born, new Date())} years` : 'Add'} onPress={() => router.push('/settings/age')} />
        <Row icon={Person} title="Lifespan" value={`${lifespan} years`} onPress={() => router.push('/settings/lifespan')} />
      </Group>

      <Group>
        <PickerRow first icon={Contrast} title="Appearance" options={APPEARANCE} value={appearance} onChange={(a) => set({ appearance: a })} />
        <PickerRow icon={Haptic} title="Haptics" options={ON_OFF} value={haptics} onChange={(v) => set({ haptics: v })} />
        <PickerRow icon={Header} title="Header" options={SHOWN} value={showHeader} onChange={(v) => set({ showHeader: v })} />
        <Row icon={WidgetIcon} title="Widget & Wallpaper" onPress={() => router.push('/settings/widget')} />
      </Group>

      <Group>
        <Row first icon={Bubble} title="Give Feedback" chevron={false} onPress={() => Linking.openURL(LINKS.feedback)} />
        <Row icon={Info} title="About Lived" onPress={() => router.push('/settings/about')} />
      </Group>

      <View style={s.footer}>
        <Logo size={76} />
        <Text style={[s.name, { color: c.muted }]}>Lived</Text>
        <Text style={[s.version, { color: c.muted }]}>
          Version {version}
          {build ? ` (${build})` : ''}
        </Text>
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  footer: { alignItems: 'center', marginTop: 24, gap: 2 },
  name: { fontSize: 19, marginTop: 14, ...font.semibold },
  version: { fontSize: 15, opacity: 0.85, ...font.regular },
});
