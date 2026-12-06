import { Gauge, HStack, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, kerning, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from '@/lib/widgets';

/**
 * Home Screen and Lock Screen widget.
 *  - accessoryInline:      "78% of the year passed" above the clock
 *  - accessoryRectangular: percentage, label and "26 days left"
 *  - accessoryCircular:    a gauge with the percentage
 *  - systemSmall/Medium/Large: the dot grid, drawn as rows of "●"
 * The layout must be pure: no hooks, no outside values (expo-widgets rule).
 */
const LivedWidget = (props: WidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const family = environment.widgetFamily;

  if (family === 'accessoryInline') {
    return <Text>{props.line}</Text>;
  }

  if (family === 'accessoryCircular') {
    return (
      <Gauge value={props.pct} min={0} max={100} currentValueLabel={<Text>{`${props.pct}`}</Text>}>
        <Text>{props.label}</Text>
      </Gauge>
    );
  }

  if (family === 'accessoryRectangular') {
    return (
      <VStack alignment="leading" spacing={2}>
        <Text modifiers={[font({ size: 22, weight: 'semibold' })]}>{`${props.pct}%`}</Text>
        <Text modifiers={[font({ size: 13, weight: 'medium' })]}>{`${props.label} · ${props.left}`}</Text>
      </VStack>
    );
  }

  // Home Screen: a dot grid. Columns and dot size follow the widget size.
  const large = family === 'systemLarge' || family === 'systemExtraLarge';
  const medium = family === 'systemMedium';
  const cols = props.total <= 31 ? 7 : large ? 24 : medium ? 30 : 15;
  const size = props.total <= 31 ? (large ? 22 : 14) : large ? 9 : medium ? 7 : 6;
  const rows = Math.ceil(props.total / cols);
  const lines = [];
  for (let r = 0; r < rows; r++) {
    const start = r * cols;
    const count = Math.min(cols, props.total - start);
    const lit = Math.max(0, Math.min(count, props.passed - start));
    lines.push(
      <HStack key={`r${r}`} spacing={0}>
        <Text modifiers={[font({ size }), kerning(size * 0.12), foregroundStyle('#FFFFFF')]}>{'●'.repeat(lit)}</Text>
        <Text modifiers={[font({ size }), kerning(size * 0.12), foregroundStyle('#2C2C30')]}>{'●'.repeat(count - lit)}</Text>
        <Spacer />
      </HStack>,
    );
  }

  return (
    <VStack alignment="leading" spacing={0} modifiers={[containerBackground('#000000', 'widget'), padding({ all: 2 })]}>
      <HStack>
        <Text modifiers={[font({ size: large ? 22 : 15, weight: 'semibold' }), foregroundStyle('#FFFFFF')]}>{`${props.pct}%`}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle('#8E8E93')]}>{props.label}</Text>
      </HStack>
      <Spacer />
      <VStack alignment="leading" spacing={size * 0.18}>
        {lines}
      </VStack>
    </VStack>
  );
};

export default createWidget<WidgetProps>('LivedWidget', LivedWidget, {
  pct: 0,
  left: '',
  line: '',
  label: 'Year',
  total: 365,
  passed: 0,
});
