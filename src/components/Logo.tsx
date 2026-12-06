import Svg, { Circle, Defs, Ellipse, G, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

/** The Lived mark: a white tile with three glossy dots in citron, stone and sky. */
const DOTS = [
  ['#B5AA17', '#E9DF4F'],
  ['#6E6B63', '#A29F96'],
  ['#2C8BC9', '#5DB5EC'],
] as const;

export function Logo({ size = 64 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        {DOTS.map(([dark, light], i) => (
          <LinearGradient key={i} id={`lv-d${i}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={dark} />
            <Stop offset="1" stopColor={light} />
          </LinearGradient>
        ))}
        <RadialGradient id="lv-gloss" cx="0.5" cy="0.28" r="0.5">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0.5} y={0.5} width={99} height={99} rx={26} fill="#FFFFFF" stroke="#0B0B0F" strokeOpacity={0.07} />
      {DOTS.map((_, i) => (
        <G key={i}>
          <Circle cx={24 + i * 26} cy={51.5} r={10} fill="#0B0B0F" opacity={0.07} />
          <Circle cx={24 + i * 26} cy={50} r={10} fill={`url(#lv-d${i})`} />
          <Circle cx={24 + i * 26} cy={50} r={9.4} fill="none" stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={0.9} />
          <Ellipse cx={24 + i * 26} cy={45.5} rx={6} ry={3.6} fill="url(#lv-gloss)" />
        </G>
      ))}
    </Svg>
  );
}
