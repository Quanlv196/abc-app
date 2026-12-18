/**
 * One group of the shapes map ("Hình cơ bản"…): its name over a wrapping row of tiles.
 */
import { StyleSheet, View } from 'react-native';

import type { ShapeLevelGroup } from '@/content/shape-content-types';
import { spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import type { MapNodeStatus } from '@/features/learning-map/map-node-layout';
import type { LessonStars } from '@/features/progress/progress-types';

import { ShapeTile } from './shape-tile';

export interface ShapeLevelSectionProps {
  group: ShapeLevelGroup;
  statusOf: (id: string) => MapNodeStatus;
  starsOf: (id: string) => LessonStars | undefined;
  tileWidth: number;
  onOpen: (id: string) => void;
}

export function ShapeLevelSection({ group, statusOf, starsOf, tileWidth, onOpen }: ShapeLevelSectionProps) {
  return (
    <View style={styles.section}>
      <AppText variant="counter" accessibilityRole="header">
        {group.name}
      </AppText>
      <View style={styles.row}>
        {group.shapes.map((shape) => (
          <ShapeTile
            key={shape.id}
            shape={shape}
            status={statusOf(shape.id)}
            stars={starsOf(shape.id)}
            width={tileWidth}
            onPress={() => onOpen(shape.id)}
          />
        ))}
      </View>
    </View>
  );
}

/** Gap between tiles: the minimum between touch targets. */
export const SHAPE_TILE_GAP = spacing.md;

const styles = StyleSheet.create({
  section: { gap: spacing.md }, // star strips poke 10 px above the first row
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: SHAPE_TILE_GAP },
});
