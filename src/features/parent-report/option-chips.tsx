/** One choice out of a few, in a row (time limit, trace difficulty). */
import { StyleSheet, View } from 'react-native';

import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, sizes, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export interface OptionChipsProps<T> {
  options: readonly { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
  /** Read before each option, e.g. "Giới hạn mỗi ngày". */
  name: string;
}

export function OptionChips<T extends string | number | null>({ options, selected, onSelect, name }: OptionChipsProps<T>) {
  return (
    <View style={styles.row}>
      {options.map(({ value, label }) => {
        const isSelected = value === selected;
        return (
          <PressScalePressable
            key={label}
            onPress={() => onSelect(value)}
            accessibilityLabel={`${name}: ${label}${isSelected ? ', đang chọn' : ''}`}
            style={[styles.chip, isSelected && styles.selected]}
          >
            <AppText variant="body" color={isSelected ? colors.white : colors.textPrimary}>
              {label}
            </AppText>
          </PressScalePressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  chip: {
    flex: 1,
    minHeight: sizes.iconButtonSmall,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.badge,
    backgroundColor: colors.bgCream,
  },
  selected: { backgroundColor: colors.blue },
});
