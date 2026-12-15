/**
 * Screen 05 — Học một chữ (Figma `7:127`): upper+lower glyph, speaker, example picture +
 * word with the letter highlighted. On focus: "Đây là chữ" → letter sound → example word.
 * "Tô chữ" opens tracing (06).
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { getLetter, getLetters } from '@/content/content-loader';
import { AppButton } from '@/design-system/components/app-button';
import { ContentImage } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { preloadRefs, speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { HighlightedWord } from '@/features/learning-item/highlighted-word';
import { ItemGlyphCard } from '@/features/learning-item/item-glyph-card';
import { LETTERS_MAP_HREF } from '@/features/navigation/index-route-hrefs';
import { traceHref } from '@/features/navigation/learning-item-hrefs';

const INTRO = ['prompts.letter-is', 'item.audio', 'item.example.audio'];

export function generateStaticParams(): { id: string }[] {
  return getLetters().map((l) => ({ id: l.id }));
}

export default function LetterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const letter = getLetter(id ?? '');
  useScreenAudio(() => {
    if (!letter) return;
    preloadRefs(INTRO, { item: letter });
    void speakRefs(INTRO, { item: letter });
  });
  if (!letter) return <Redirect href={LETTERS_MAP_HREF} />;

  const speak = () => void speakRefs(['item.audio', 'item.example.audio'], { item: letter });
  const speakWord = () => void speakRefs(['item.example.audio'], { item: letter });

  return (
    <ScreenContainer footer={<AppButton label="Tô chữ" icon="pencil" swatch="green" onPress={() => router.push(traceHref(letter))} />}>
      <ScreenHeader title={`Chữ ${letter.char}`} />
      <ItemGlyphCard onSpeak={speak}>
        <AppText variant="letter" accessibilityLabel={`Chữ ${letter.char}`}>
          <AppText variant="letter" color={colors.orange}>
            {letter.upper}
          </AppText>
          <AppText variant="letter" color={colors.blue}>
            {letter.char}
          </AppText>
        </AppText>
      </ItemGlyphCard>
      <AppText variant="parentBody" color={colors.textMuted} align="center">
        Chạm loa để nghe lại
      </AppText>
      <PressScalePressable onPress={speakWord} silent accessibilityLabel={letter.example.word} style={styles.example}>
        <ContentImage path={letter.example.image.png} size={120} />
        <View style={styles.word}>
          <HighlightedWord word={letter.example.word} highlight={letter.example.highlight} />
        </View>
      </PressScalePressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  example: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  word: { flex: 1 },
});
