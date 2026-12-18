/**
 * One shape on the shapes map (mockup 14): picture + name on a white card, 1–3 stars (best
 * result) once learned, an orange border on the one to learn next. Not locked: every tile opens.
 */
import { StyleSheet, View } from 'react-native';

import type { ShapeItem } from '@/content/shape-content-types';
import { ContentImage } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { StarRating } from '@/design-system/components/star-rating';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import type { MapNodeStatus } from '@/features/learning-map/map-node-layout';
import type { LessonStars } from '@/features/progress/progress-types';

const BORDER = 4;
const STAR = 20;

export interface ShapeTileProps {
  shape: ShapeItem;
  status: MapNodeStatus;
  /** Best stars once learned (`profile.lessons[id].bestStars`). */
  stars: LessonStars | undefined;
  width: number;
  onPress: () => void;
}

export function ShapeTile({ shape, status, stars, width, onPress }: ShapeTileProps) {
  const rated = status === 'learned' && stars !== undefined;
  const current = status === 'current';
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={rated ? `${shape.name}, ${stars} trên 3 sao` : shape.name}
      style={[styles.tile, { width }, current ? styles.current : null]}
    >
      <ContentImage path={shape.image.png} size={Math.min(88, width - spacing.lg)} />
      <AppText variant="body" align="center" numberOfLines={2}>
        {shape.name}
      </AppText>
      {rated ? (
        <View style={styles.stars}>
          <StarRating value={stars} size={STAR} />
        </View>
      ) : null}
    </PressScalePressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.card,
    borderWidth: BORDER,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  current: { borderColor: colors.orange },
  // Top-right like the old tick: centred it could touch the level title above the first row.
  stars: { position: 'absolute', top: -STAR / 2 - BORDER, right: spacing.xs },
});
