// DEV: requires `adb reverse tcp:8001 tcp:8001` once before launching the app
export const API_BASE_URL = __DEV__
  ? 'http://localhost:8001/api/v1'
  : 'https://api.guitarar.app/api/v1';

export const COLORS = {
  // Surfaces
  bg:           '#100E11',
  surface:      '#1A1718',
  surfaceCard:  '#211D1D',
  surfaceDeep:  '#0A0809',
  stroke:       '#2A2526',

  // Brand palette
  cream:      '#F2E6C2',
  gold:       '#F2B263',
  blood:      '#731425',
  bloodDeep:  '#490206',
  slate:      '#2D4459',

  // Text
  text:       '#F2E6C2',
  textMuted:  '#C0B5B3',
  textDim:    '#8C8884',
  textGhost:  '#706B68',

  // On-color
  onGold:   '#100E11',
  onBlood:  '#FFFFFF',

  // Utility
  success: '#9BD49B',
  error:   '#E05252',

  // Legacy aliases (keep for untouched screens)
  accent:     '#F2B263',
  accentDim:  '#F2E6C2',
  border:     '#2A2526',
  icon:       '#8C8884',
} as const;

export const RADII = {
  sm:   12,
  md:   16,
  lg:   20,
  card: 28,
  pill: 999,
} as const;

export const FONTS = {
  sans: 'System',
  mono: 'Courier New',
} as const;

// Guitar string names low to high
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'] as const;
