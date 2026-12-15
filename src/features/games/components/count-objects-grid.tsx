/**
 * The pictures to count in "Đếm và chọn": at most 2 rows of 5, sized to fit the column.
 * Not tappable: the child counts with the eyes (or a finger) and answers on the cards.
 */
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { CountObject } from '@/content/content-types';
import { ContentImage } from '@/design-system/components/content-image';
import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';

const PER_ROW = 5;
const MAX_SIZE = 84;

export function CountObjectsGrid({ count, object }: { count: number; object: CountObject }) {
  const { width } = useWindowDimensions();
  const inner = Math.min(width - 2 * spacing.lg, sizes.contentMaxWidth) - 2 * spacing.md;
  const size = Math.min(MAX_SIZE, Math.floor((inner - (PER_ROW - 1) * spacing.xs) / PER_ROW));
  const rows = count > PER_ROW ? [PER_ROW, count - PER_ROW] : [count];
  return (
    <View style={styles.card} accessible accessibilityLabel={`Hình để đếm: ${object.label}`}>
      {rows.map((n, row) => (
        <View key={row} style={styles.row}>
          {Array.from({ length: n }, (_, i) => (
            <ContentImage key={i} path={object.image.png} size={size} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 200,
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
});
