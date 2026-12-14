/**
 * Big "listen again" button (Figma: 96×96 blue circle, sound icon 48, solid shadow).
 * Silent press (no tap sfx) because the press itself starts the voice.
 */
import { colors, sizes, solidShadow } from '../tokens';

import { AppIcon } from './app-icon';
import { PressScalePressable } from './press-scale-pressable';

export function SpeakerButton({ onPress, size = sizes.speaker }: { onPress: () => void; size?: number }) {
  return (
    <PressScalePressable
      onPress={onPress}
      silent
      accessibilityLabel="Nghe lại"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.blue,
        boxShadow: solidShadow(6, colors.blueShadow),
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center',
      }}
    >
      <AppIcon name="sound" size={size / 2} color={colors.white} />
    </PressScalePressable>
  );
}
