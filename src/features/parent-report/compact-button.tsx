/** Smaller pill button for the parent area, where several actions share one card. */
import { StyleSheet } from 'react-native';

import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, sizes, spacing, swatches, type SwatchName } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export interface CompactButtonProps {
  label: string;
  onPress: () => void;
  swatch?: SwatchName;
  accessibilityLabel?: string;
}

export function CompactButton({ label, onPress, swatch = 'white', accessibilityLabel = label }: CompactButtonProps) {
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[styles.button, { backgroundColor: swatches[swatch].fill }, swatch === 'white' && styles.outlined]}
    >
      <AppText variant="body" color={swatch === 'white' ? colors.textPrimary : colors.white}>
        {label}
      </AppText>
    </PressScalePressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: sizes.iconButtonSmall,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: { borderWidth: 2, borderColor: colors.lineSoft },
});
