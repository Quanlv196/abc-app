/**
 * Three star slots for a learned item (letters/numbers/shapes maps): filled yellow up to the
 * best result, empty slots soft beige so the child sees which items can still earn stars.
 * Decorative only: the tile's accessibilityLabel says the count.
 */
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '../tokens';
import { AppIcon } from './app-icon';

const SLOTS = [1, 2, 3] as const;

export function StarRating({ value, size }: { value: 1 | 2 | 3; size: number }) {
  return (
    <View style={styles.row} aria-hidden>
      {SLOTS.map((n) => (
        <AppIcon key={n} name="star" size={size} color={n <= value ? colors.yellow : colors.lineSoft} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 1,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
});
