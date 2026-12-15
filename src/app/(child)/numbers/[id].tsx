/**
 * Screen 07 — Học một số (Figma `7:179`): digit + word, speaker, counting grid of the
 * number's objects. On focus: "Đây là số" → number word → "Mình cùng đếm nào!" (skipped
 * for 0, which shows the empty plate). "Tô số" opens tracing (06).
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { getNumber, getNumbers } from '@/content/content-loader';
import { AppButton } from '@/design-system/components/app-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { colors } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { preloadRefs, speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { CountingObjectsGrid } from '@/features/learning-item/counting-objects-grid';
import { ItemGlyphCard } from '@/features/learning-item/item-glyph-card';
import { NUMBERS_MAP_HREF } from '@/features/navigation/index-route-hrefs';
import { traceHref } from '@/features/navigation/learning-item-hrefs';

export function generateStaticParams(): { id: string }[] {
  return getNumbers().map((n) => ({ id: n.id }));
}

export default function NumberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getNumber(id ?? '');
  const intro = item?.countObject ? ['prompts.number-is', 'item.audio', 'prompts.count-together'] : ['prompts.number-is', 'item.audio'];
  useScreenAudio(() => {
    if (!item) return;
    preloadRefs(intro, { item });
    void speakRefs(intro, { item });
  });
  if (!item) return <Redirect href={NUMBERS_MAP_HREF} />;

  const hint = item.countObject
    ? `Chạm từng ${item.countObject.label} để đếm`
    : 'Số không nghĩa là không có gì cả';

  return (
    <ScreenContainer footer={<AppButton label="Tô số" icon="pencil" swatch="green" onPress={() => router.push(traceHref(item))} />}>
      <ScreenHeader title={`Số ${item.digit}`} />
      <ItemGlyphCard onSpeak={() => void speakRefs(['item.audio'], { item })}>
        <AppText variant="letter" color={colors.blue} accessibilityLabel={`Số ${item.word}`}>
          {item.digit}
        </AppText>
        <AppText variant="title" align="center">
          {item.word}
        </AppText>
      </ItemGlyphCard>
      <AppText variant="parentBody" color={colors.textMuted} align="center">
        {hint}
      </AppText>
      <CountingObjectsGrid key={item.id} count={item.value} object={item.countObject} />
    </ScreenContainer>
  );
}
