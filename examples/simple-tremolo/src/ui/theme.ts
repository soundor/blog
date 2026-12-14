import type { ThemeOverrides } from '@soundor/components/theme';

/**
 * Ember on soot: a warm, dark panel where the one bright thing is the
 * tremolo itself, glowing on the dial.
 */
export const colors = {
  background: '#14110f',
  surface: '#1e1a17',
  inset: '#0d0b0a',
  line: '#3a312b',
  text: '#f3e8da',
  secondary: '#bfae9b',
  muted: '#968776',
  /** The tremolo's color: the dial's petals, the knobs' fill. */
  ember: '#ff7a38',
  /** The glow at the heart of the dial, and the marker. */
  glow: '#ffc58f',
} as const;

/** Soundor Components' tokens, turned to the ember palette. */
export const theme: ThemeOverrides = {
  color: {
    background: colors.background,
    surface: colors.surface,
    surfaceElevated: '#2a2420',
    surfaceInset: colors.inset,
    text: colors.text,
    textSecondary: colors.secondary,
    textMuted: colors.muted,
    textInverse: colors.background,
    border: colors.line,
    borderStrong: '#5a4c41',
    divider: colors.line,
    accent: colors.ember,
    accentStrong: '#ff9a62',
    accentForeground: '#241208',
    focus: '#8fc8ff',
    selected: colors.ember,
    selectedForeground: '#241208',
    control: '#2b2521',
    controlRim: '#4a3f37',
    track: '#2f2823',
    trackFill: colors.ember,
    shadow: 'rgba(0, 0, 0, 0.5)',
  },
};
