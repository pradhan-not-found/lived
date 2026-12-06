import { useEffect, useMemo, useRef, useState } from 'react';
import { type GestureResponderEvent, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import type { Mode } from '@/lib/time';

const ACircle = Animated.createAnimatedComponent(Circle);

/** Fixed columns read best for the small views; big views fill the space. */
const FIXED_COLS: Partial<Record<Mode, number>> = { day: 6, month: 7 };
const MAX_PITCH: Record<Mode, number> = { day: 62, month: 54, year: 40, life: 40 };

/** Pick the column count that gives the largest dots for this box. */
function layout(total: number, w: number, h: number, mode: Mode) {
  let best = { cols: 1, rows: total, pitch: 0 };
  const fixed = FIXED_COLS[mode];
  const range = fixed ? [fixed] : Array.from({ length: Math.min(total, 80) }, (_, i) => i + 1);
  for (const cols of range) {
    const rows = Math.ceil(total / cols);
    const pitch = Math.min(w / cols, h / rows, MAX_PITCH[mode]);
    if (pitch > best.pitch + 0.01) best = { cols, rows, pitch };
  }
  return best;
}

const circle = (cx: number, cy: number, r: number) =>
  `M${(cx - r).toFixed(2)} ${cy.toFixed(2)}a${r} ${r} 0 1 0 ${(2 * r).toFixed(2)} 0a${r} ${r} 0 1 0 ${(-2 * r).toFixed(2)} 0`;

export function DotGrid({
  mode,
  total,
  passed,
  ink,
  rest,
  onScrub,
}: {
  mode: Mode;
  total: number;
  passed: number;
  ink: string;
  rest: string;
  /** index of the dot under the finger, or null when released */
  onScrub?: (index: number | null) => void;
}) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState<number | null>(null);

  const g = useMemo(() => {
    if (!box.w || !box.h) return null;
    const { cols, rows, pitch } = layout(total, box.w, box.h, mode);
    const r = pitch * (mode === 'day' || mode === 'month' ? 0.33 : 0.31);
    const gridW = cols * pitch;
    const gridH = rows * pitch;
    // small views sit in the middle; dense views start at the top, like a page
    const ox = (box.w - gridW) / 2;
    const oy = mode === 'day' || mode === 'month' ? (box.h - gridH) / 2 : 0;
    const pos = (i: number) => ({ x: ox + (i % cols) * pitch + pitch / 2, y: oy + Math.floor(i / cols) * pitch + pitch / 2 });
    let done = '';
    let left = '';
    for (let i = 0; i < total; i++) {
      if (i === passed) continue; // the live dot is drawn separately
      const p = pos(i);
      if (i < passed) done += circle(p.x, p.y, r);
      else left += circle(p.x, p.y, r);
    }
    return { cols, rows, pitch, r, ox, oy, pos, done, left };
  }, [box, total, passed, mode]);

  // The live dot breathes between half and full strength.
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.3, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [pulse]);
  const liveProps = useAnimatedProps(() => ({ opacity: pulse.value }));

  // Scrubbing: map the finger to a dot index.
  const lastRef = useRef<number | null>(null);
  const report = (x: number, y: number) => {
    if (!g) return;
    const c = Math.floor((x - g.ox) / g.pitch);
    const r = Math.floor((y - g.oy) / g.pitch);
    const i = r * g.cols + c;
    const next = c >= 0 && c < g.cols && r >= 0 && i >= 0 && i < total ? i : null;
    if (next !== lastRef.current) {
      lastRef.current = next;
      setActive(next);
      onScrub?.(next);
    }
  };
  const end = () => {
    lastRef.current = null;
    setActive(null);
    onScrub?.(null);
  };
  const touch = {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponder: () => true,
    onResponderTerminationRequest: () => false,
    onResponderGrant: (e: GestureResponderEvent) => report(e.nativeEvent.locationX, e.nativeEvent.locationY),
    onResponderMove: (e: GestureResponderEvent) => report(e.nativeEvent.locationX, e.nativeEvent.locationY),
    onResponderRelease: end,
    onResponderTerminate: end,
  };

  const live = g && passed < total ? g.pos(passed) : null;
  const hit = g && active != null ? g.pos(active) : null;

  return (
    <View style={StyleSheet.absoluteFill} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} {...touch}>
      {g ? (
        <Svg width={box.w} height={box.h} pointerEvents="none">
          <Path d={g.left} fill={rest} />
          <Path d={g.done} fill={ink} />
          {live ? (
            <>
              {/* Today: a solid dot with a soft glow that breathes. */}
              <Defs>
                <RadialGradient id="dg-glow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={ink} stopOpacity={0.55} />
                  <Stop offset="0.45" stopColor={ink} stopOpacity={0.22} />
                  <Stop offset="1" stopColor={ink} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <ACircle cx={live.x} cy={live.y} r={g.r * 2.6} fill="url(#dg-glow)" animatedProps={liveProps} />
              <Circle cx={live.x} cy={live.y} r={g.r} fill={ink} />
            </>
          ) : null}
          {hit ? <Circle cx={hit.x} cy={hit.y} r={g.r + Math.max(2, g.pitch * 0.12)} fill="none" stroke={ink} strokeWidth={Math.max(1.5, g.pitch * 0.06)} /> : null}
        </Svg>
      ) : null}
    </View>
  );
}
