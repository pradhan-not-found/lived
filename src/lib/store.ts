import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Display, Mode } from './time';

export type Appearance = 'system' | 'light' | 'dark';

type Settings = {
  mode: Mode;
  display: Display;
  /** YYYY-MM-DD, or null until set */
  birth: string | null;
  lifespan: number;
  appearance: Appearance;
  haptics: boolean;
  showHeader: boolean;
  /** what the widgets show */
  widgetMode: Mode;
};

type Store = Settings & { set: (patch: Partial<Settings>) => void };

export const useSettings = create<Store>()(
  persist(
    (set) => ({
      mode: 'year',
      display: 'percent',
      birth: null,
      lifespan: 80,
      appearance: 'system',
      haptics: true,
      showHeader: true,
      widgetMode: 'year',
      set: (patch) => set(patch),
    }),
    {
      name: 'lived/settings/v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ set: _s, ...rest }) => rest,
    },
  ),
);
