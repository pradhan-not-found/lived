import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';
import { create } from 'zustand';
import { native } from './wallpaper';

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

/** Where an in-app install is: asking permission, downloading, handed to the installer, or failed. */
export type Phase = 'idle' | 'permission' | 'downloading' | 'installing' | 'error';

/** What the update sheet shows. */
export const useUpdate = create<{
  update: Update | null;
  visible: boolean;
  status: 'idle' | 'checking' | 'current' | 'available' | 'offline';
  phase: Phase;
  /** 0..1 while downloading */
  progress: number;
  error: string | null;
  /** the downloaded APK, kept so "Install" can be tapped again without downloading again */
  path: string | null;
}>(() => ({
  update: null,
  visible: false,
  status: 'idle',
  phase: 'idle',
  progress: 0,
  error: null,
  path: null,
}));

/** The exact APK of a version, not "latest", so what installs is what the sheet showed. */
const apkUrl = (version: string) => `https://github.com/pradhan-not-found/lived/releases/download/v${version}/lived-${version}.apk`;
const canInstallInApp = () => !!native && typeof native.downloadUpdate === 'function';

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
  const prev = useUpdate.getState();
  // Keep a download in progress, or a finished one, for the same version.
  const same = prev.update?.version === latest.version;
  useUpdate.setState({
    update: latest,
    status: 'available',
    visible: prev.visible || force || !snoozed,
    ...(same ? {} : { phase: 'idle' as Phase, progress: 0, error: null, path: null }),
  });
}

/** "Not now": stay quiet about this version for a few days. */
export async function snoozeUpdate() {
  const { update } = useUpdate.getState();
  useUpdate.setState({ visible: false });
  if (!update) return;
  const saved = await load();
  await save({ ...saved, snoozed: { version: update.version, until: Date.now() + SNOOZE } });
}

/**
 * "Update now": downloads the update inside the app, with progress, then opens Android's
 * installer. Android asks once for permission to let Lived install apps; when the person comes
 * back from that screen, resumeUpdate() carries on by itself.
 */
export async function installUpdate() {
  const { update, phase } = useUpdate.getState();
  if (!update || phase === 'downloading') return;

  // Older builds without the native updater: download in the browser instead.
  if (!canInstallInApp()) {
    useUpdate.setState({ visible: false });
    Linking.openURL(apkUrl(update.version)).catch(() => Linking.openURL(DOWNLOAD_URL));
    return;
  }

  if (!native!.canInstallUpdates()) {
    useUpdate.setState({ phase: 'permission', error: null });
    return;
  }

  let path = useUpdate.getState().path;
  if (!path) {
    useUpdate.setState({ phase: 'downloading', progress: 0, error: null });
    const sub = native!.addListener('onUpdateProgress', (e) => useUpdate.setState({ progress: e.progress }));
    try {
      path = await native!.downloadUpdate(apkUrl(update.version));
      useUpdate.setState({ path, progress: 1 });
    } catch (e) {
      useUpdate.setState({ phase: 'error', error: e instanceof Error ? e.message : 'The download did not finish.' });
      return;
    } finally {
      sub.remove();
    }
  }

  try {
    useUpdate.setState({ phase: 'installing' });
    await native!.installUpdate(path);
  } catch (e) {
    useUpdate.setState({ phase: 'error', error: e instanceof Error ? e.message : 'The installer did not open.', path: null });
  }
}

/** Opens Android's "Install unknown apps" screen for Lived. */
export function allowInstalls() {
  if (canInstallInApp()) native!.openInstallSettings();
}

/** Back from the permission screen: carry on if it was granted. */
export function resumeUpdate() {
  const { phase } = useUpdate.getState();
  if (phase === 'permission' && canInstallInApp() && native!.canInstallUpdates()) installUpdate();
}
