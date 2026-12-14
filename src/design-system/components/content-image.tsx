/**
 * Image from a content asset path ("assets/images/words/ao.png") via the asset registry.
 * Renders nothing for an unregistered path (logged), never crashes.
 */
import { Image, type ImageStyle } from 'expo-image';
import type { StyleProp } from 'react-native';

import { getAsset } from '@/content/asset-registry.generated';
import { diag } from '@/features/diagnostics/diag-log';

export interface ContentImageProps {
  path: string;
  size: number;
  style?: StyleProp<ImageStyle>;
  accessibilityLabel?: string;
}

export function ContentImage({ path, size, style, accessibilityLabel }: ContentImageProps) {
  const source = getAsset(path);
  if (source === undefined) {
    diag('image not registered', path);
    return null;
  }
  return (
    <Image
      source={source}
      style={[{ width: size, height: size }, style]}
      contentFit="contain"
      accessibilityLabel={accessibilityLabel}
      accessible={Boolean(accessibilityLabel)}
    />
  );
}

/** Feedback/mascot images by key (feedback.json `images`). */
export const MASCOT = {
  wave: 'assets/images/feedback/mascot-wave.png',
  happy: 'assets/images/feedback/mascot-happy.png',
  thinking: 'assets/images/feedback/mascot-thinking.png',
  encourage: 'assets/images/feedback/mascot-encourage.png',
} as const;
