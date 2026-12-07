import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { Mode } from './time';

/**
 * Lived's wallpaper on Android (modules/lived-wallpaper). Lived hands today's dots to the
 * phone's own "Set wallpaper" screen; it reports only the screens it can verify and keeps
 * those up to date. Absent on iOS, web and Expo Go.
 */
export type WallpaperStatus = {
  supported: boolean;
  /** Verified: Lived is the Home Screen wallpaper. */
  home: boolean;
  /** Verified: Lived is the Lock Screen wallpaper. */
  lock: boolean;
  /** Lived redraws the screens it owns at midnight (hourly in Day view). */
  autoUpdate: boolean;
  /** ms since epoch of the last time Lived set or redrew it; 0 if never. */
  appliedAt: number;
  /** ms since epoch of the next redraw; 0 if none is scheduled. */
  nextAt: number;
  /** Why the last attempt failed, if it did. */
  error: string | null;
  /** Xiaomi / Redmi / POCO: the phone manages its own Lock Screen wallpaper. */
  keepsOwnLockScreen: boolean;
};

type Native = {
  configure(mode: string, birth: string | null, lifespan: number): void;
  status(): WallpaperStatus;
  setWallpaper(): boolean;
  refreshWallpaper(): Promise<boolean>;
  setAutoUpdate(on: boolean): void;
  forgetWallpaper(): void;
  openWallpaperSettings(): boolean;
  // updates
  canInstallUpdates(): boolean;
  openInstallSettings(): void;
  downloadUpdate(url: string): Promise<string>;
  installUpdate(path: string): Promise<void>;
  addListener(event: 'onUpdateProgress', listener: (e: { progress: number }) => void): { remove(): void };
};

export const native = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('LivedWallpaper') : null;

const safely = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

const NONE: WallpaperStatus = {
  supported: false,
  home: false,
  lock: false,
  autoUpdate: true,
  appliedAt: 0,
  nextAt: 0,
  error: null,
  keepsOwnLockScreen: false,
};

/** An older native build (1.0.5 and before) has none of the new functions. */
const ready = () => !!native && typeof native.setWallpaper === 'function';

export const wallpaper = {
  available: () => ready() && safely(() => native!.status().supported, false),
  status: (): WallpaperStatus => (ready() ? safely(() => ({ ...NONE, ...native!.status() }), NONE) : NONE),
  /** Tells the wallpaper what to show; screens Lived owns are redrawn at once. */
  configure: (mode: Mode, birth: string | null, lifespan: number) => {
    if (native) safely(() => native.configure(mode, birth, lifespan), undefined);
  },
  /** Opens the phone's own "Set wallpaper" screen with today's dots. */
  set: () => ready() && safely(() => native!.setWallpaper(), false),
  refresh: async () => (ready() ? native!.refreshWallpaper().catch(() => false) : false),
  setAutoUpdate: (on: boolean) => ready() && safely(() => native!.setAutoUpdate(on), undefined),
  forget: () => ready() && safely(() => native!.forgetWallpaper(), undefined),
  /** The phone's own wallpaper settings, to change or remove it. */
  openSettings: () => ready() && safely(() => native!.openWallpaperSettings(), false),
};
