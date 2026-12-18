/**
 * Design tokens from Figma Design System `0:1` (snapshot: docs/design-system/figma-snapshots/0-1-design-system.md).
 * Shadows are SOLID (blur 0, Y offset) — the app's "pressable clay" look.
 */
export const colors = {
  orange: '#FF8A3D',
  orangeShadow: '#E0691B',
  blue: '#4DA3FF',
  blueShadow: '#2B7FD9',
  green: '#5CC46E',
  greenShadow: '#3E9E50',
  pink: '#FF7AA8',
  pinkShadow: '#E0517F',
  yellow: '#FFD447',
  yellowShadow: '#E5B520',
  bgCream: '#FFF8EC',
  surface: '#FFFFFF',
  textPrimary: '#3B2F4A',
  textMuted: '#8A7F96',
  lineSoft: '#F1E4CF', // also the shadow of white surfaces
  gray300: '#E6E1EA',
  dashedOutline: '#B8AEC6', // empty place of a puzzle piece (mockup 17)
  puzzleLightPiece: '#C3B1E1', // a white puzzle piece, so it shows on the white board
  guideMainLine: '#F2B8CC', // base + mid line of the lower case squared paper (preview-strokes.png)
  welcomeTop: '#FFE08A',
  welcomeBottom: '#FFF6DC',
  white: '#FFFFFF',
} as const;

/** Solid colour + its darker solid shadow, for buttons/tiles. */
export const swatches = {
  orange: { fill: colors.orange, shadow: colors.orangeShadow },
  blue: { fill: colors.blue, shadow: colors.blueShadow },
  green: { fill: colors.green, shadow: colors.greenShadow },
  pink: { fill: colors.pink, shadow: colors.pinkShadow },
  yellow: { fill: colors.yellow, shadow: colors.yellowShadow },
  white: { fill: colors.surface, shadow: colors.lineSoft },
} as const;
export type SwatchName = keyof typeof swatches;

export const fonts = {
  display: 'Baloo2_800ExtraBold',
  bodyBold: 'Nunito_700Bold',
  body: 'Nunito_400Regular',
} as const;

export const typeScale = {
  letter: { fontFamily: fonts.display, fontSize: 160, lineHeight: 200 },
  hero: { fontFamily: fonts.display, fontSize: 52, lineHeight: 72 },
  title: { fontFamily: fonts.display, fontSize: 36, lineHeight: 54 },
  button: { fontFamily: fonts.display, fontSize: 28, lineHeight: 40 },
  tile: { fontFamily: fonts.display, fontSize: 34, lineHeight: 44 },
  counter: { fontFamily: fonts.display, fontSize: 24, lineHeight: 32 },
  body: { fontFamily: fonts.bodyBold, fontSize: 18, lineHeight: 25 },
  parentBody: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  caption: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
} as const;
export type TypeVariant = keyof typeof typeScale;

export const radius = {
  button: 36,
  iconButton: 32,
  card: 28,
  decoTile: 22,
  letterTile: 20,
  badge: 16,
  pill: 999,
} as const;

/** Solid shadow as CSS-like boxShadow (RN 0.76+ / web). */
export const solidShadow = (offsetY: number, color: string) => `0px ${offsetY}px 0px ${color}`;

export const spacing = {
  xs: 8,
  sm: 12,
  md: 16, // minimum gap between touch targets
  lg: 24, // screen side margin
  xl: 32,
} as const;

export const sizes = {
  contentMaxWidth: 600,
  touchMin: 64,
  button: { width: 280, height: 72 },
  iconButton: 64,
  iconButtonSmall: 48,
  icon: 32,
  letterTile: 62,
  speaker: 96,
} as const;
