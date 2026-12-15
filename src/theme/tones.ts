/**
 * Semantic tones for status chips (and, later, chart series). A small fixed set, so colour stays meaningful:
 * neutral = inactive or closed without success, blue = in progress, indigo = active engagement, teal = positive
 * but undecided, green = success, amber = needs attention, red = negative outcome.
 *
 * Foreground colours meet WCAG AA (4.5:1) on their tinted background in both schemes. Chips always show a text
 * label as well, so colour is never the only signal.
 */
export type Tone = 'neutral' | 'blue' | 'indigo' | 'teal' | 'green' | 'amber' | 'red';

interface ToneColors {
  fg: string;
  bg: string;
  dot: string;
}

export const toneColors: Record<Tone, { light: ToneColors; dark: ToneColors }> = {
  neutral: {
    light: { fg: '#374151', bg: '#F3F4F6', dot: '#9CA3AF' },
    dark: { fg: '#D1D5DB', bg: 'rgba(156, 163, 175, 0.16)', dot: '#9CA3AF' },
  },
  blue: {
    light: { fg: '#1D4ED8', bg: '#EFF6FF', dot: '#3B82F6' },
    dark: { fg: '#93C5FD', bg: 'rgba(59, 130, 246, 0.16)', dot: '#60A5FA' },
  },
  indigo: {
    light: { fg: '#4338CA', bg: '#EEF2FF', dot: '#6366F1' },
    dark: { fg: '#A5B4FC', bg: 'rgba(99, 102, 241, 0.18)', dot: '#818CF8' },
  },
  teal: {
    light: { fg: '#0F766E', bg: '#F0FDFA', dot: '#14B8A6' },
    dark: { fg: '#5EEAD4', bg: 'rgba(20, 184, 166, 0.16)', dot: '#2DD4BF' },
  },
  green: {
    light: { fg: '#15803D', bg: '#F0FDF4', dot: '#22C55E' },
    dark: { fg: '#86EFAC', bg: 'rgba(34, 197, 94, 0.16)', dot: '#4ADE80' },
  },
  amber: {
    light: { fg: '#B45309', bg: '#FFFBEB', dot: '#F59E0B' },
    dark: { fg: '#FCD34D', bg: 'rgba(245, 158, 11, 0.16)', dot: '#FBBF24' },
  },
  red: {
    light: { fg: '#B91C1C', bg: '#FEF2F2', dot: '#EF4444' },
    dark: { fg: '#FCA5A5', bg: 'rgba(239, 68, 68, 0.16)', dot: '#F87171' },
  },
};
