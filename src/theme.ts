/**
 * Design tokens. Single accent color, generous whitespace, system fonts —
 * deliberately quiet so prices and trends carry the visual weight.
 */
export const colors = {
  background: '#F7F6F3',
  surface: '#FFFFFF',
  border: '#E5E2DB',
  text: '#1C1B18',
  textMuted: '#6F6B61',
  accent: '#1E6B4F', // deep green — savings, freshness
  accentSoft: '#E3F0EA',
  danger: '#B3372F',
  dangerSoft: '#F7E5E3',
  warning: '#9A6B00',
  chartLine: '#1E6B4F',
  chartGrid: '#E5E2DB',
  up: '#B3372F', // prices going up = bad = red
  down: '#1E6B4F', // prices going down = good = green
} as const;

export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
} as const;

export const radii = {
  s: 8,
  m: 12,
  l: 16,
} as const;

export const type = {
  title: { fontSize: 28, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 18, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 16, color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
  big: { fontSize: 34, fontWeight: '700' as const, color: colors.text },
} as const;
