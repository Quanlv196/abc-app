/**
 * Screen 15 — Học một hình (mockup `15-hoc-hinh-tron`): picture (tap: its name again),
 * description, sides/corners when counting them makes sense, 1–2 everyday objects (tap: their
 * sentence). On focus: "Đây là" → shape name → description. "Tô hình" opens tracing (06),
 * "Chơi nào" the game "Tìm đồ vật".
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getChoiceGames, getShape, getShapes } from '@/content/content-loader';
import type { ShapeItem } from '@/content/shape-content-types';
import { AppButton } from '@/design-system/components/app-button';
import { ContentImage } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { radius, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { preloadRefs, speakClips, speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { itemInSentence } from '@/features/learning-item/item-labels';
import { ItemGlyphCard } from '@/features/learning-item/item-glyph-card';
import { gameHref } from '@/features/navigation/game-hrefs';
import { SHAPES_MAP_HREF } from '@/features/navigation/index-route-hrefs';
import { traceHref } from '@/features/navigation/learning-item-hrefs';
import { ShapeExampleCard } from '@/features/shapes/shape-example-card';

const INTRO = ['prompts.shape-is', 'item.nameAudio', 'item.description.audio'];
const MAX_EXAMPLES = 2;
const BUTTON_MIN_WIDTH = 150;
const findObjectGame = getChoiceGames().find((g) => g.type === 'find_object');

export function generateStaticParams(): { id: string }[] {
  return getShapes().map((s) => ({ id: s.id }));
}

/** "4 cạnh", "4 góc" in the shape's own colour. */
function CountChips({ shape }: { shape: ShapeItem }) {
  const chip = [styles.chip, { borderColor: shape.color.stroke }];
  return (
    <View style={styles.chips}>
      {[`${shape.sides} cạnh`, `${shape.corners} góc`].map((text) => (
        <View key={text} style={chip}>
          <AppText variant="body" color={shape.color.stroke}>
            {text}
          </AppText>
        </View>
      ))}
    </View>
  );
}

export default function ShapeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const shape = getShape(id ?? '');
  useScreenAudio(() => {
    if (!shape) return;
    preloadRefs(INTRO, { item: shape });
    void speakRefs(INTRO, { item: shape });
  });
  if (!shape) return <Redirect href={SHAPES_MAP_HREF} />;

  const speakName = () => void speakRefs(['item.nameAudio'], { item: shape });
  const speakAll = () => void speakRefs(['item.nameAudio', 'item.description.audio'], { item: shape });

  return (
    <ScreenContainer
      footer={
        <View style={styles.actions}>
          <AppButton label="Tô hình" icon="pencil" swatch="green" minWidth={BUTTON_MIN_WIDTH} onPress={() => router.push(traceHref(shape))} />
          {findObjectGame ? (
            <AppButton label="Chơi nào" icon="play" minWidth={BUTTON_MIN_WIDTH} onPress={() => router.push(gameHref(findObjectGame))} />
          ) : null}
        </View>
      }
    >
      <ScreenHeader title={shape.name} />
      <ItemGlyphCard onSpeak={speakAll}>
        <PressScalePressable onPress={speakName} silent accessibilityLabel={shape.name}>
          <ContentImage path={shape.image.png} size={200} />
        </PressScalePressable>
      </ItemGlyphCard>
      <AppText variant="body" align="center">
        {shape.description.text}
      </AppText>
      {shape.countable ? <CountChips shape={shape} /> : null}
      <AppText variant="counter">{`Đồ vật có ${itemInSentence(shape)}`}</AppText>
      <View style={styles.examples}>
        {shape.examples.slice(0, MAX_EXAMPLES).map((example) => (
          <ShapeExampleCard key={example.id} example={example} onPress={() => void speakClips([example.audio])} />
        ))}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  chip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, borderWidth: 3, borderRadius: radius.pill },
  examples: { flexDirection: 'row', gap: spacing.md },
  // Side by side, one above the other on a screen narrower than ~364 px.
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md },
});
