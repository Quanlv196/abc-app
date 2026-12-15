/**
 * Primary pill button (Figma "Button": 280×72, radius 36, Baloo 28 white, solid shadow 6).
 */
import { StyleSheet, View } from 'react-native';

import { colors, radius, sizes, solidShadow, swatches, type SwatchName } from '../tokens';
import { AppText } from '../typography';

import { AppIcon, type IconName } from './app-icon';
import { PressScalePressable } from './press-scale-pressable';

export interface AppButtonProps {
  label: string;
  onPress: () => void;
  swatch?: SwatchName;
  icon?: IconName;
  silent?: boolean;
  /** Narrower than the default 280 when sharing a row with an icon button. */
  minWidth?: number;
}

export function AppButton({ label, onPress, swatch = 'orange', icon, silent, minWidth = sizes.button.width }: AppButtonProps) {
  const { fill, shadow } = swatches[swatch];
  const textColor = swatch === 'white' || swatch === 'yellow' ? colors.textPrimary : colors.white;
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={label}
      silent={silent}
      style={[styles.button, { minWidth, backgroundColor: fill, boxShadow: solidShadow(6, shadow) }]}
    >
      <View style={styles.row}>
        {icon ? <AppIcon name={icon} size={28} color={textColor} /> : null}
        <AppText variant="button" color={textColor} numberOfLines={1}>
          {label}
        </AppText>
      </View>
    </PressScalePressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: sizes.button.height,
    borderRadius: radius.button,
    paddingHorizontal: 36,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
