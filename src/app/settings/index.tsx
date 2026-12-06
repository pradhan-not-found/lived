import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Bubble, Cake, Contrast, Haptic, Header, Info, Person, WidgetIcon } from '@/components/icons';
import { Logo } from '@/components/Logo';
import { Group, Row, Segmented, Sheet, SwitchRow } from '@/components/SettingsUI';
import { LINKS } from '@/lib/links';
import { useSettings, type Appearance } from '@/lib/store';
import { font, usePalette } from '@/lib/theme';
import { ageOn, parseBirth } from '@/lib/time';

const APPEARANCE: { value: Appearance; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function Settings() {
  const c = usePalette();
  const { birth, lifespan, appearance, haptics, showHeader, set } = useSettings();
  const born = parseBirth(birth);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Sheet title="Settings">
      <Group>
        <Row first icon={Cake} title="My Age" value={born ? `${ageOn(born, new Date())} years` : 'Set'} onPress={() => router.push('/settings/age')} />
        <Row icon={Person} title="Lifespan" value={`${lifespan} years`} onPress={() => router.push('/settings/lifespan')} />
      </Group>

      <Group>
        <Row first icon={Contrast} title="Appearance" chevron={false} accessory={<Segmented options={APPEARANCE} value={appearance} onChange={(a) => set({ appearance: a })} />} />
        <SwitchRow icon={Haptic} title="Haptics" value={haptics} onChange={(v) => set({ haptics: v })} />
        <SwitchRow icon={Header} title="Show header" value={showHeader} onChange={(v) => set({ showHeader: v })} />
        <Row icon={WidgetIcon} title="Widget" onPress={() => router.push('/settings/widget')} />
      </Group>

      <Group>
        <Row first icon={Bubble} title="Give Feedback" chevron={false} onPress={() => Linking.openURL(LINKS.feedback)} />
        <Row icon={Info} title="About Lived" onPress={() => router.push('/settings/about')} />
      </Group>

      <View style={s.footer}>
        <Logo size={56} />
        <Text style={[s.name, { color: c.muted }]}>Lived</Text>
        <Text style={[s.version, { color: c.muted }]}>Version {version}</Text>
      </View>
    </Sheet>
  );
}

const s = StyleSheet.create({
  footer: { alignItems: 'center', marginTop: 16, gap: 4 },
  name: { fontSize: 17, marginTop: 10, ...font.semibold },
  version: { fontSize: 13, opacity: 0.8, ...font.regular },
});
