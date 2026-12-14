/**
 * Round icon button (Figma "Icon button": 64×64 white, radius 32, shadow 4 #F1E4CF).
 */
import { colors, radius, sizes, solidShadow } from '../tokens';

import { AppIcon, type IconName } from './app-icon';
import { PressScalePressable } from './press-scale-pressable';

export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
}

export function IconButton({ icon, onPress, accessibilityLabel, size = sizes.iconButton }: IconButtonProps) {
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={{
        width: size,
        height: size,
        borderRadius: size >= sizes.iconButton ? radius.iconButton : size / 2,
        backgroundColor: colors.surface,
        boxShadow: solidShadow(4, colors.lineSoft),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppIcon name={icon} size={size >= sizes.iconButton ? 32 : 26} />
    </PressScalePressable>
  );
}
