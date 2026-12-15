/**
 * Icon set from Figma (`docs/design-system/figma-snapshots/assets/icon-*.svg`), 24×24 grid.
 * Rendered with react-native-svg; colour is applied to fill or stroke per icon.
 */
import Svg, { Path } from 'react-native-svg';

import { colors } from '../tokens';

type IconPath = { d: string; mode: 'fill' | 'stroke'; width?: number };

const ICONS = {
  back: [{ d: 'M15 18L9 12L15 6', mode: 'stroke', width: 3 }],
  home: [{ d: 'M3 10.5L12 3L21 10.5V21H15V15H9V21H3V10.5Z', mode: 'fill' }],
  sound: [
    { d: 'M11 5L6 9H2V15H6L11 19V5Z', mode: 'fill' },
    {
      d: 'M15.5 8.5C16.4161 9.43464 16.9293 10.6912 16.9293 12C16.9293 13.3088 16.4161 14.5654 15.5 15.5M19 5C20.8323 6.86929 21.8586 9.38247 21.8586 12C21.8586 14.6175 20.8323 17.1307 19 19',
      mode: 'stroke',
      width: 2.5,
    },
  ],
  star: [{ d: 'M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z', mode: 'fill' }],
  lock: [
    { d: 'M17 11H7C5.9 11 5 11.9 5 13V19C5 20.1 5.9 21 7 21H17C18.1 21 19 20.1 19 19V13C19 11.9 18.1 11 17 11Z', mode: 'fill' },
    { d: 'M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7V11', mode: 'stroke', width: 2.5 },
  ],
  parent: [
    { d: 'M4 21V14M4 10V3M12 21V12M12 8V3M20 21V16M20 12V3M1 14H7M9 8H15M17 16H23', mode: 'stroke', width: 2.5 },
  ],
  pencil: [{ d: 'M4 20L8 19L19 8L16 5L5 16L4 20Z', mode: 'fill' }],
  plus: [{ d: 'M12 5V19M5 12H19', mode: 'stroke', width: 3 }],
  refresh: [
    {
      d: 'M3 12C2.9849 10.197 3.5117 8.43103 4.51213 6.93097C5.51256 5.43091 6.94049 4.26593 8.61085 3.58701C10.2812 2.90809 12.117 2.74653 13.8802 3.12329C15.6435 3.50004 17.253 4.39772 18.5 5.7L21 8M16 8H21V3M21 12C21.0151 13.803 20.4883 15.569 19.4879 17.069C18.4874 18.5691 17.0595 19.7341 15.3892 20.413C13.7188 21.0919 11.883 21.2535 10.1198 20.8767C8.35649 20.5 6.74704 19.6023 5.5 18.3L3 16M8 16H3V21',
      mode: 'stroke',
      width: 2.5,
    },
  ],
  play: [{ d: 'M8 5V19L19 12L8 5Z', mode: 'fill' }],
  check: [{ d: 'M5 13L9 17L19 7', mode: 'stroke', width: 3.5 }],
} satisfies Record<string, IconPath[]>;

export type IconName = keyof typeof ICONS;

export function AppIcon({ name, size = 32, color = colors.textPrimary }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {(ICONS[name] as IconPath[]).map((p, i) =>
        p.mode === 'fill' ? (
          <Path key={i} d={p.d} fill={color} />
        ) : (
          <Path key={i} d={p.d} stroke={color} strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
    </Svg>
  );
}
