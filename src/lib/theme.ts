import { useColorScheme } from 'react-native';
import { useSettings } from './store';

export type Palette = {
  scheme: 'light' | 'dark';
  bg: string;
  /** passed dots and primary text */
  ink: string;
  /** remaining dots */
  rest: string;
  muted: string;
  /** floating controls and cards */
  surface: string;
  surfaceHigh: string;
  line: string;
};

const dark: Palette = {
  scheme: 'dark',
  bg: '#000000',
  ink: '#FFFFFF',
  rest: '#1E1E21',
  muted: '#8E8E93',
  surface: '#141416',
  surfaceHigh: '#1C1C1F',
  line: 'rgba(255,255,255,0.08)',
};

const light: Palette = {
  scheme: 'light',
  bg: '#FFFFFF',
  ink: '#0A0A0B',
  rest: '#E9E9EC',
  muted: '#8A8A90',
  surface: '#F4F4F6',
  surfaceHigh: '#FFFFFF',
  line: 'rgba(0,0,0,0.07)',
};

export function usePalette(): Palette {
  const system = useColorScheme();
  const appearance = useSettings((s) => s.appearance);
  const scheme = appearance === 'system' ? (system === 'light' ? 'light' : 'dark') : appearance;
  return scheme === 'light' ? light : dark;
}

/** System font everywhere (SF Pro on iOS, Roboto on Android), as the reference uses. */
export const font = {
  regular: { fontWeight: '400' as const },
  medium: { fontWeight: '500' as const },
  semibold: { fontWeight: '600' as const },
};
