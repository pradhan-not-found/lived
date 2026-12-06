import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { Mode } from './time';

/** Where the wallpaper is applied and what it last drew. */
export type WallpaperStatus = {
  supported: boolean;
  /** Lived is the Home Screen wallpaper. */
  home: boolean;
  /** Lived is the Lock Screen wallpaper (its own, or mirrored from the Home Screen). */
  lock: boolean;
  /** Android 14+: the Lock Screen can have its own live wallpaper. */
  separateLock: boolean;
  /** ms since epoch the app last told the wallpaper what to show; 0 if never. */
  configuredAt: number;
  /** wallpaper engines running now (Home, Lock, picker preview). */
  engines: number;
  /** The last real (not preview) frame drawn since the app's process started. */
  lastFrame: { at: number; width: number; height: number; mode: Mode; preview: boolean } | null;
};

/** Lived's Android live wallpaper (modules/lived-wallpaper). Absent on iOS, web and Expo Go. */
type Native = {
  configure(mode: string, birth: string | null, lifespan: number): void;
  isSupported(): boolean;
  isActive(): boolean;
  status?(): WallpaperStatus;
  open(): boolean;
};

const native = Platform.OS === 'android' ? requireOptionalNativeModule<Native>('LivedWallpaper') : null;

const safely = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

const NONE: WallpaperStatus = { supported: false, home: false, lock: false, separateLock: false, configuredAt: 0, engines: 0, lastFrame: null };

export const wallpaper = {
  /** True when this phone can use Lived as a live wallpaper. */
  available: () => !!native && safely(() => native.isSupported(), false),
  /** True when Lived is the wallpaper on the Home Screen or the Lock Screen. */
  active: () => !!native && safely(() => native.isActive(), false),
  /** Exactly where Lived is applied, and what it last drew. */
  status: (): WallpaperStatus => {
    if (!native) return NONE;
    if (!native.status) {
      // An older native build: only the Home Screen can be checked.
      const home = safely(() => native.isActive(), false);
      return { ...NONE, supported: safely(() => native.isSupported(), false), home, lock: home };
    }
    return safely(() => native.status!(), NONE);
  },
  /** Tells the wallpaper what to show. Running wallpapers redraw at once. */
  configure: (mode: Mode, birth: string | null, lifespan: number) => {
    if (native) safely(() => native.configure(mode, birth, lifespan), undefined);
  },
  /** Opens Android's wallpaper preview with Lived selected. */
  open: () => !!native && safely(() => native.open(), false),
};
