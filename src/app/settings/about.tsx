import Constants from 'expo-constants';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ArrowOut } from '@/components/icons';
import { Logo } from '@/components/Logo';
import { Group, Row, Sheet } from '@/components/SettingsUI';
import { LINKS } from '@/lib/links';
import { font, usePalette } from '@/lib/theme';

export default function About() {
  const c = usePalette();
  const open = (url: string) => Linking.openURL(url);
  const out = <ArrowOut color={c.muted} />;
  return (
    <Sheet title="About Lived" back>
      <View style={s.hero}>
        <Logo size={84} />
        <Text style={[s.name, { color: c.ink }]}>Lived</Text>
        <Text style={[s.line, { color: c.muted }]}>Every dot is a day you lived. Your day, month, year and life, in dots.</Text>
      </View>

      <Group label="Follow">
        <Row first title="X" chevron={false} accessory={out} onPress={() => open(LINKS.x)} />
        <Row title="Instagram" chevron={false} accessory={out} onPress={() => open(LINKS.instagram)} />
        <Row title="Website" chevron={false} accessory={out} onPress={() => open(LINKS.website)} />
      </Group>

      <Group label="Legal">
        <Row first title="Terms of Service" chevron={false} accessory={out} onPress={() => open(LINKS.terms)} />
        <Row title="Privacy Policy" chevron={false} accessory={out} onPress={() => open(LINKS.privacy)} />
      </Group>

      <Group label="More">
        <Row first title={`Apps by ${LINKS.developer}`} chevron={false} accessory={out} onPress={() => open(LINKS.moreApps)} />
      </Group>

      <Text style={[s.version, { color: c.muted }]}>Version {Constants.expoConfig?.version ?? '1.0.0'}</Text>
    </Sheet>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: 12, marginBottom: 20 },
  name: { fontSize: 26, letterSpacing: -0.5, marginTop: 14, ...font.semibold },
  line: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: 6, maxWidth: 300, ...font.regular },
  version: { textAlign: 'center', fontSize: 13, ...font.regular },
});
