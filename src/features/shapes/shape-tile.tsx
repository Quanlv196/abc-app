/**
 * One shape on the shapes map (mockup 14): picture + name on a white card, a green tick once
 * learned, an orange border on the one to learn next. Not locked: every tile opens.
 */
import { StyleSheet, View } from 'react-native';

import type { ShapeItem } from '@/content/shape-content-types';
import { AppIcon } from '@/design-system/components/app-icon';
import { ContentImage } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import type { MapNodeStatus } from '@/features/learning-map/map-node-layout';

const BORDER = 4;
const TICK = 36;

export interface ShapeTileProps {
  shape: ShapeItem;
  status: MapNodeStatus;
  width: number;
  onPress: () => void;
}

export function ShapeTile({ shape, status, width, onPress }: ShapeTileProps) {
  const learned = status === 'learned';
  const current = status === 'current';
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={learned ? `${shape.name}, đã học` : shape.name}
      style={[styles.tile, { width }, current ? styles.current : null]}
    >
      <ContentImage path={shape.image.png} size={Math.min(88, width - spacing.lg)} />
      <AppText variant="body" align="center" numberOfLines={2}>
        {shape.name}
      </AppText>
      {learned ? (
        <View style={styles.tick}>
          <AppIcon name="check" size={24} color={colors.white} />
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
  tick: {
    position: 'absolute',
    top: -TICK / 4,
    right: -TICK / 4,
    width: TICK,
    height: TICK,
    borderRadius: TICK / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.green,
  },
});
