import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/**
 * The Lived mark: a glassy black tile with a 3×3 grid of days. Six are lived
 * (white), three are still ahead (dim).
 */
const N = 3;
const PITCH = 22;
const START = 50 - PITCH;
const LIVED = 6;

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="lv-tile" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2C2C31" />
          <Stop offset="1" stopColor="#09090B" />
        </LinearGradient>
        <LinearGradient id="lv-sheen" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.14} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.02} />
          <Stop offset="0.52" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={100} height={100} rx={23} fill="url(#lv-tile)" />
      <Rect width={100} height={100} rx={23} fill="url(#lv-sheen)" />
      {Array.from({ length: N * N }, (_, i) => (
        <Circle
          key={i}
          cx={START + (i % N) * PITCH}
          cy={START + Math.floor(i / N) * PITCH}
          r={7}
          fill="#FFFFFF"
          opacity={i < LIVED ? 1 : 0.2}
        />
      ))}
      <Rect x={0.6} y={0.6} width={98.8} height={98.8} rx={22.4} fill="none" stroke="#FFFFFF" strokeOpacity={0.14} strokeWidth={1.2} />
    </Svg>
  );
}
