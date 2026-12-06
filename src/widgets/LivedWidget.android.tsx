import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { WidgetProps } from '@/lib/widgets';

/**
 * Android Home Screen widget: percentage, label and the dot grid as rows of "●".
 * Same pure-layout rules as the iOS widget.
 */
const LivedWidget = (props: WidgetProps, _environment: WidgetEnvironment) => {
  'widget';
  const cols = props.total <= 31 ? 7 : 15;
  const size = props.total <= 31 ? 16 : 7;
  const rows = Math.ceil(props.total / cols);
  const lines = [];
  for (let r = 0; r < rows; r++) {
    const start = r * cols;
    const count = Math.min(cols, props.total - start);
    const lit = Math.max(0, Math.min(count, props.passed - start));
    lines.push(
      <Row key={`r${r}`}>
        <Text color="#FFFFFF" style={{ fontSize: size, letterSpacing: size * 0.12 }}>
          {'●'.repeat(lit)}
        </Text>
        <Text color="#2C2C30" style={{ fontSize: size, letterSpacing: size * 0.12 }}>
          {'●'.repeat(count - lit)}
        </Text>
      </Row>,
    );
  }
  return (
    <Column modifiers={[fillMaxSize(), background('#000000'), paddingAll(14)]}>
      <Row>
        <Text color="#FFFFFF" style={{ fontSize: 18, fontWeight: '600' }}>{`${props.pct}%  `}</Text>
        <Text color="#8E8E93" style={{ fontSize: 13, fontWeight: '500' }}>
          {props.left}
        </Text>
      </Row>
      <Column modifiers={[paddingAll(2)]}>{lines}</Column>
    </Column>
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
