import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { Mode } from './time';

/** Lived's Android live wallpaper (modules/lived-wallpaper). Absent on iOS, web and Expo Go. */
type Native = {
  configure(mode: string, birth: string | null, lifespan: number): void;
  isSupported(): boolean;
  isActive(): boolean;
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

export const wallpaper = {
  /** True when this phone can use Lived as a live wallpaper. */
  available: () => !!native && safely(() => native.isSupported(), false),
  /** True when Lived is the current wallpaper. */
  active: () => !!native && safely(() => native.isActive(), false),
  /** Tells the wallpaper what to show. It picks this up the next time it is drawn. */
  configure: (mode: Mode, birth: string | null, lifespan: number) => {
    if (native) safely(() => native.configure(mode, birth, lifespan), undefined);
  },
  /** Opens Android's wallpaper preview with Lived selected. */
  open: () => !!native && safely(() => native.open(), false),
};
