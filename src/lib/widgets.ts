import { Platform } from 'react-native';
import { parseBirth, progress, summaryLine, type Mode } from './time';
import { wallpaper } from './wallpaper';

/**
 * Pushes a timeline to the Home Screen and Lock Screen widgets, so they stay
 * right for the next day without the app being opened. Native only.
 */
export type WidgetProps = {
  /** whole percent passed */
  pct: number;
  /** "26 days left" */
  left: string;
  /** "78% of the year passed" */
  line: string;
  /** "Year", "Month", … */
  label: string;
  total: number;
  passed: number;
};

const LABEL: Record<Mode, string> = { life: 'Life', year: 'Year', month: 'Month', day: 'Day' };

export function widgetProps(mode: Mode, at: Date, birth: string | null, lifespan: number): WidgetProps {
  const p = progress(mode, at, parseBirth(birth), lifespan);
  return {
    pct: Math.floor(p.fraction * 100),
    left: `${p.left} ${p.leftUnit} left`,
    line: summaryLine(mode, p),
    label: LABEL[mode],
    total: p.total,
    passed: p.passed,
  };
}

export async function syncWidgets(mode: Mode, birth: string | null, lifespan: number) {
  if (Platform.OS === 'web') return;
  // The Android live wallpaper shows the same view as the widget.
  wallpaper.configure(mode, birth, lifespan);
  try {
    const { default: widget } = await import('@/widgets/LivedWidget');
    const now = new Date();
    if (Platform.OS === 'ios') {
      // Day view changes hourly; the others change at midnight.
      const step = mode === 'day' ? 3600e3 : 0;
      const entries = Array.from({ length: mode === 'day' ? 48 : 14 }, (_, i) => {
        const date =
          step > 0
            ? new Date(Math.floor(now.getTime() / step) * step + i * step)
            : new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        return { date: i === 0 ? now : date, props: widgetProps(mode, date, birth, lifespan) };
      });
      widget.updateTimeline(entries);
    } else {
      widget.updateSnapshot(widgetProps(mode, now, birth, lifespan));
    }
  } catch {
    // Widgets need a development build; Expo Go and web skip this quietly.
  }
}
