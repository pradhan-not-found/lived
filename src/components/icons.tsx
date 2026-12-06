import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** Small line icons drawn to match SF Symbols' weight. */
type P = { size?: number; color: string };

export const More = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={5} cy={12} r={2} fill={color} />
    <Circle cx={12} cy={12} r={2} fill={color} />
    <Circle cx={19} cy={12} r={2} fill={color} />
  </Svg>
);

export const UpDown = ({ size = 16, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M7 9.5 12 4.5l5 5M7 14.5l5 5 5-5" />
  </Svg>
);

export const Check = ({ size = 18, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M4.5 12.5 9.5 17.5 19.5 6.5" />
  </Svg>
);

export const Close = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
    <Path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

export const Chevron = ({ size = 16, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M9 5l7 7-7 7" />
  </Svg>
);

export const Back = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M15 5l-7 7 7 7" />
  </Svg>
);

export const Share = ({ size = 20, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3.5v11M8 7.5l4-4 4 4" />
    <Path d="M7 10.5H6a2 2 0 0 0-2 2V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.5a2 2 0 0 0-2-2h-1" />
  </Svg>
);

export const Cake = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 3.2c.9 1 1 1.8.5 2.4-.5.6-1.5.4-1.6-.5 0-.6.4-1.2 1.1-1.9zM12 6.5V9" />
    <Rect x={5} y={9} width={14} height={4.5} rx={1.5} />
    <Path d="M3.5 20.5h17M4.5 20.5v-5.2c0-1 .8-1.8 1.8-1.8h11.4c1 0 1.8.8 1.8 1.8v5.2" />
  </Svg>
);

export const Person = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={4.5} r={1.8} />
    <Path d="M5 8.5c2.3.8 4.6 1.2 7 1.2s4.7-.4 7-1.2M12 9.7v4.3M12 14l-3 7M12 14l3 7" />
  </Svg>
);

export const Contrast = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={8.5} fill="none" stroke={color} strokeWidth={1.8} />
    <Path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill={color} />
  </Svg>
);

export const Haptic = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    <Rect x={8} y={3.5} width={8} height={17} rx={2} />
    <Path d="M5 8.5c-1 1-1 6 0 7M2.6 7c-1.6 2-1.6 8 0 10M19 8.5c1 1 1 6 0 7M21.4 7c1.6 2 1.6 8 0 10" />
  </Svg>
);

export const WidgetIcon = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round">
    <Rect x={4} y={4} width={16} height={16} rx={4} />
    <Rect x={7.5} y={7.5} width={5} height={5} rx={1.4} fill={color} stroke="none" />
    <Path d="M7.5 16h9" strokeLinecap="round" />
  </Svg>
);

export const Header = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <Path d="M5 6h9M5 10h6" />
    <Circle cx={7} cy={16} r={1.3} fill={color} stroke="none" />
    <Circle cx={12} cy={16} r={1.3} fill={color} stroke="none" />
    <Circle cx={17} cy={16} r={1.3} fill={color} stroke="none" />
  </Svg>
);

export const Bubble = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round">
    <Path d="M5 4.5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-4.5 3.5V17.5H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z" />
  </Svg>
);

export const Info = ({ size = 22, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <Circle cx={12} cy={12} r={8.5} />
    <Path d="M12 11v5.5" />
    <Circle cx={12} cy={7.8} r={1.1} fill={color} stroke="none" />
  </Svg>
);

export const ArrowOut = ({ size = 16, color }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M8 16 16 8M9 8h7v7" />
  </Svg>
);
