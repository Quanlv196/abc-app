/**
 * Learning map grid (screen 04 letters, and the numbers map). Tiles follow Figma
 * "Letter tile" states (Current orange / Learned white + star / New white), enlarged
 * to 64px with 16px gaps for the child touch-target rule. Not locked: every tile opens.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppIcon } from '@/design-system/components/app-icon';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

import { gridColumns, type MapNode } from './map-node-layout';

const TILE = sizes.touchMin;
const GAP = spacing.md;

function MapTile({ node, onPress }: { node: MapNode; onPress: () => void }) {
  const current = node.status === 'current';
  return (
    <PressScalePressable
      onPress={onPress}
      accessibilityLabel={node.label}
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
      {node.status === 'learned' ? (
        <View style={styles.star}>
          <AppIcon name="star" size={18} color={colors.yellow} />
        </View>
      ) : null}
    </PressScalePressable>
  );
}

export function LearningMap({ nodes, onOpen }: { nodes: readonly MapNode[]; onOpen: (id: string) => void }) {
  const [width, setWidth] = useState(0);
  const columns = gridColumns(width, TILE, GAP);
  const gridWidth = columns * TILE + (columns - 1) * GAP;
  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <View style={[styles.grid, { width: gridWidth }]}>
          {nodes.map((node) => (
            <MapTile key={node.id} node={node} onPress={() => onOpen(node.id)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { width: TILE, height: TILE, borderRadius: radius.letterTile, alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute', top: 2, right: 2 },
});
