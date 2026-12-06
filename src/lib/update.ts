import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { create } from 'zustand';

/**
 * In-app updates for the Android APK. Lived checks GitHub's latest release, at most every few
 * hours, and offers the update when it is newer than the installed version.
 */
const LATEST = 'https://api.github.com/repos/pradhan-not-found/lived/releases/latest';
export const DOWNLOAD_URL = 'https://github.com/pradhan-not-found/lived/releases/latest/download/lived.apk';
const KEY = 'lived/update/v1';
const CHECK_EVERY = 6 * 3600e3;
const SNOOZE = 3 * 24 * 3600e3;

export type Update = { version: string; title: string; summary: string };
type Saved = { checkedAt?: number; latest?: Update | null; snoozed?: { version: string; until: number } };

/** The version Android reports for the installed app; the app config is the fallback. */
export const installedVersion = () => Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '0.0.0';

/** True when version a is newer than version b ("1.0.10" > "1.0.9"). */
export function isNewer(a: string, b: string) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d > 0;
  }
  return false;
}

/** Release notes are "## Headline" then a paragraph. */
function parseNotes(body: string) {
  const lines = body.split(/\r?\n/).map((l) => l.trim());
  const title = lines.find((l) => /^#{1,4}\s/.test(l))?.replace(/^#{1,4}\s+/, '') ?? '';
  const summary = lines.filter((l) => l && !/^#/.test(l) && !/\.apk|Full Changelog/i.test(l)).map((l) => l.replace(/^[-*]\s+/, '')).join(' ');
  return { title, summary };
}

const load = async (): Promise<Saved> => {
  try {
    return JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}') as Saved;
  } catch {
    return {};
  }
};
const save = (s: Saved) => AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});

/** What the update sheet shows. */
export const useUpdate = create<{ update: Update | null; visible: boolean; status: 'idle' | 'checking' | 'current' | 'available' | 'offline' }>(() => ({
  update: null,
  visible: false,
  status: 'idle',
}));

/**
 * Looks for a newer version. Quietly, it respects the check interval and "Not now";
 * when asked from Settings (force), it always checks and always shows the result.
 */
export async function checkForUpdate({ force = false } = {}) {
  if (Platform.OS !== 'android') return;
  const saved = await load();
  let latest = saved.latest ?? null;
  const due = force || !saved.checkedAt || Date.now() - saved.checkedAt > CHECK_EVERY;

  if (due) {
    if (force) useUpdate.setState({ status: 'checking' });
    try {
      const res = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(String(res.status));
      const r = (await res.json()) as { tag_name: string; body: string | null };
      const version = r.tag_name.replace(/^v/, '');
      latest = isNewer(version, installedVersion()) ? { version, ...parseNotes(r.body ?? '') } : null;
      await save({ ...saved, checkedAt: Date.now(), latest });
    } catch {
      if (force) useUpdate.setState({ status: 'offline' });
      return;
    }
  }

  if (!latest || !isNewer(latest.version, installedVersion())) {
    useUpdate.setState({ update: null, status: 'current' });
    return;
  }
  const snoozed = saved.snoozed?.version === latest.version && Date.now() < saved.snoozed.until;
  useUpdate.setState({ update: latest, status: 'available', visible: force || !snoozed });
}

/** "Not now": stay quiet about this version for a few days. */
export async function snoozeUpdate() {
  const { update } = useUpdate.getState();
  useUpdate.setState({ visible: false });
  if (!update) return;
  const saved = await load();
  await save({ ...saved, snoozed: { version: update.version, until: Date.now() + SNOOZE } });
}

/** "Update now": download the new APK; Android then offers to install it over this one. */
export function installUpdate() {
  useUpdate.setState({ visible: false });
  Linking.openURL(DOWNLOAD_URL).catch(() => {});
}
