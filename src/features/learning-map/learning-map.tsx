/**
 * Learning map grid (screen 04 letters, and the numbers map). Tiles follow Figma
 * "Letter tile" states (Current orange / Learned white + 1–3 stars / New white), enlarged
 * to 64px with 16px gaps for the child touch-target rule. Learned tiles show the best
 * result as 3 star slots under the tile, so the items to practise again stand out.
 * Not locked: every tile opens.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { StarRating } from '@/design-system/components/star-rating';
import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import type { LessonStars } from '@/features/progress/progress-types';

import { gridColumns, type MapNode } from './map-node-layout';

const TILE = sizes.touchMin;
const GAP = spacing.md;
/** Extra room between rows: the star strip hangs below each learned tile. */
const ROW_GAP = GAP + spacing.xs;
const STAR = 14;

function MapTile({ node, stars, onPress }: { node: MapNode; stars: LessonStars | undefined; onPress: () => void }) {
  const current = node.status === 'current';
  const rated = node.status === 'learned' && stars !== undefined;
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={rated ? `${node.label}, ${stars} trên 3 sao` : node.label}
      style={[
        styles.tile,
        {
          backgroundColor: current ? colors.orange : colors.surface,
          boxShadow: solidShadow(5, current ? colors.orangeShadow : colors.lineSoft),
        },
      ]}
    >
      <AppText variant="tile" color={current ? colors.white : colors.textPrimary}>
        {node.label}
      </AppText>
      {rated ? (
        <View style={styles.stars}>
          <StarRating value={stars} size={STAR} />
        </View>
      ) : null}
    </PressScalePressable>
  );
}

export interface LearningMapProps {
  nodes: readonly MapNode[];
  /** Best stars of a learned item (`profile.lessons[id].bestStars`). */
  starsOf: (id: string) => LessonStars | undefined;
  onOpen: (id: string) => void;
}

export function LearningMap({ nodes, starsOf, onOpen }: LearningMapProps) {
  const [width, setWidth] = useState(0);
  const columns = gridColumns(width, TILE, GAP);
  const gridWidth = columns * TILE + (columns - 1) * GAP;
  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <View style={[styles.grid, { width: gridWidth }]}>
          {nodes.map((node) => (
            <MapTile key={node.id} node={node} stars={starsOf(node.id)} onPress={() => onOpen(node.id)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: ROW_GAP },
  tile: { width: TILE, height: TILE, borderRadius: radius.letterTile, alignItems: 'center', justifyContent: 'center' },
  stars: { position: 'absolute', bottom: -STAR / 2 - 2, left: 0, right: 0, alignItems: 'center' },
});
