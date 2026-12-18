/**
 * Screen 14 — Hình dạng (mockup `14-be-hoc-hinh`): the 12 shapes in their 3 levels, none
 * locked, a tick on the learned ones and the next one to learn outlined. On focus: "Mình
 * cùng học các hình nhé!". The shortcuts to the shape games come with those games.
 */
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getShape, getShapeLevels, getShapes } from '@/content/content-loader';
import { AppButton } from '@/design-system/components/app-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { spacing } from '@/design-system/tokens';
import { speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { itemInSentence } from '@/features/learning-item/item-labels';
import { buildMapNodes, findCurrentNode } from '@/features/learning-map/map-node-layout';
import { itemHref } from '@/features/navigation/learning-item-hrefs';
import { useActiveProfile } from '@/features/progress/progress-store';
import { SHAPE_TILE_GAP, ShapeLevelSection } from '@/features/shapes/shape-level-section';

const items = getShapes().map((s) => ({ id: s.id, label: s.name }));
/** 4 tiles a row when each gets at least this wide (iPad, landscape phone), else 2. */
const MIN_WIDE_TILE = 120;

function tileWidth(rowWidth: number): number {
  const columns = rowWidth >= MIN_WIDE_TILE * 4 + SHAPE_TILE_GAP * 3 ? 4 : 2;
  return Math.floor((rowWidth - SHAPE_TILE_GAP * (columns - 1)) / columns);
}

export default function ShapesMapScreen() {
  const profile = useActiveProfile();
  const lessons = profile?.lessons;
  const [rowWidth, setRowWidth] = useState(0);
  useScreenAudio(() => void speakRefs(['prompts.shapes-intro']));

  const nodes = useMemo(() => buildMapNodes(items, new Set(Object.keys(lessons ?? {}))), [lessons]);
  const statusOf = (id: string) => nodes.find((n) => n.id === id)?.status ?? 'new';
  const current = getShape(findCurrentNode(nodes)?.id ?? '');
  const open = (id: string) => {
    const shape = getShape(id);
    if (shape) router.push(itemHref(shape));
  };

  return (
    <ScreenContainer
      footer={current ? <AppButton label={`Học ${itemInSentence(current)}`} icon="play" onPress={() => open(current.id)} /> : undefined}
    >
      <ScreenHeader title="Hình dạng" />
      <View style={styles.sections} onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}>
        {rowWidth > 0
          ? getShapeLevels().map((group) => (
              <ShapeLevelSection key={group.level} group={group} statusOf={statusOf} tileWidth={tileWidth(rowWidth)} onOpen={open} />
            ))
          : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  sections: { width: '100%', gap: spacing.lg },
});
