import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme';
import { formatCents } from '../domain/currency';
import type { UiLocale } from '../i18n';

interface Props {
  /** Chronologically ordered points. */
  points: { date: string; value: number }[];
  /** 'cents' formats Y labels as currency; 'index' as plain numbers. */
  mode?: 'cents' | 'index';
  height?: number;
  locale?: UiLocale;
}

/**
 * Minimal dependency-free SVG line chart. Handles 1..n points, draws a
 * baseline grid, start/end labels, and dots on observations.
 */
export function PriceChart({ points, mode = 'cents', height = 160, locale = 'fr' }: Props) {
  const [width, setWidth] = React.useState(0);

  const pad = { top: 18, right: 12, bottom: 22, left: 12 };

  const body = () => {
    if (width === 0 || points.length === 0) return null;
    const values = points.map((p) => p.value);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const span = max - min;
    min -= span * 0.15;
    max += span * 0.15;

    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;
    const x = (i: number) =>
      pad.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = (v: number) => pad.top + innerH - ((v - min) / (max - min)) * innerH;

    const d = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`)
      .join(' ');

    const fmt = (v: number) =>
      mode === 'cents' ? formatCents(Math.round(v), locale) : v.toFixed(0);

    const first = points[0];
    const last = points[points.length - 1];
    const gridYs = [pad.top, pad.top + innerH / 2, pad.top + innerH];

    return (
      <Svg width={width} height={height}>
        {gridYs.map((gy, i) => (
          <Line
            key={i}
            x1={pad.left}
            x2={width - pad.right}
            y1={gy}
            y2={gy}
            stroke={colors.chartGrid}
            strokeWidth={1}
          />
        ))}
        <Path d={d} stroke={colors.chartLine} strokeWidth={2.5} fill="none" />
        {points.map((p, i) => (
          <Circle key={i} cx={x(i)} cy={y(p.value)} r={3.5} fill={colors.chartLine} />
        ))}
        <SvgText x={pad.left} y={12} fontSize={11} fill={colors.textMuted}>
          {fmt(first.value)} · {first.date.slice(0, 10)}
        </SvgText>
        <SvgText
          x={width - pad.right}
          y={12}
          fontSize={11}
          fill={colors.text}
          textAnchor="end"
          fontWeight="bold"
        >
          {fmt(last.value)} · {last.date.slice(0, 10)}
        </SvgText>
      </Svg>
    );
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}>
      {body()}
    </View>
  );
}
