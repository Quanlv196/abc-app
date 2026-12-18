/**
 * Screen 06 — Tô chữ / Tô số / Tô hình (Figma `7:155`): trace the glyph twice (letter: lower
 * → upper, number: ×2, shape: once), then the lesson-complete screen (09).
 */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { getLearningItem, getLetters, getNumbers, getShapes, getTracing } from '@/content/content-loader';
import type { LearningItem } from '@/content/content-types';
import { AppButton } from '@/design-system/components/app-button';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { IconButton } from '@/design-system/components/icon-button';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { goBackOrHome, ScreenHeader } from '@/design-system/components/screen-header';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { preloadRefs, speakRefs } from '@/features/audio/speak-content-refs';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { savePendingProgress } from '@/features/progress/progress-recovery-actions';
import { useActiveProfile } from '@/features/progress/progress-store';
import type { ProfileProgress } from '@/features/progress/progress-types';
import { TraceBoard } from '@/features/tracing/trace-board';
import { useTraceLesson } from '@/features/tracing/use-trace-lesson';

export function generateStaticParams(): { id: string }[] {
  return [...getLetters(), ...getNumbers(), ...getShapes()].map((i) => ({ id: i.id }));
}

/** CanvasKit failed to load (e.g. never cached, offline): a way out instead of a blank app. */
export function ErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  // Skia keeps the rejected CanvasKit promise, so on the web only a fresh page can retry.
  const tryAgain = async () => {
    if (Platform.OS !== 'web') await retry();
    else if (await savePendingProgress()) window.location.reload();
  };
  return (
    <ScreenContainer footer={<AppButton label="Thử lại" icon="refresh" onPress={() => void tryAgain()} />}>
      <IconButton icon="back" onPress={goBackOrHome} accessibilityLabel="Quay lại" />
      <View style={styles.center}>
        <ContentImage path={MASCOT.thinking} size={200} accessibilityLabel="Bạn linh vật đang suy nghĩ" />
        <AppText variant="body" align="center">
          Chưa mở được bảng tô, mình thử lại nhé!
        </AppText>
      </View>
    </ScreenContainer>
  );
}

export default function TraceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useActiveProfile();
  const item = getLearningItem(id ?? '');
  if (!item || !profile) return <Redirect href="/home" />;
  return <TraceLesson key={item.id} item={item} difficulty={profile.traceDifficulty} />;
}

const KIND: Record<LearningItem['type'], string> = { letter: 'chữ', number: 'số', shape: 'hình' };

/** tracing.json has no shape prompt: theirs is a whole sentence of its own. */
function promptFor(item: LearningItem): string[] {
  return [item.type === 'shape' ? 'prompts.trace-shape' : getTracing().prompts[item.type], 'item.audio'];
}

function TraceLesson({ item, difficulty }: { item: LearningItem; difficulty: ProfileProgress['traceDifficulty'] }) {
  const prompt = promptFor(item);
  const speakPrompt = () => void speakRefs(prompt, { item });
  useScreenAudio(() => {
    preloadRefs([...prompt, 'sfx.star', 'sfx.trace-done', 'sfx.wrong-soft'], { item });
    speakPrompt();
  });

  const { view, input, restart } = useTraceLesson({
    item,
    difficulty,
    onComplete: (stars) => router.replace({ pathname: '/lesson-complete', params: { id: item.id, stars } }),
  });
  const kind = KIND[item.type];
  const isShape = item.type === 'shape';

  return (
    <ScreenContainer
      footer={
        <View style={styles.actions}>
          <IconButton icon="refresh" onPress={restart} accessibilityLabel="Tô lại từ đầu" />
          <AppButton label="Nghe lại" icon="sound" swatch="blue" minWidth={240} silent onPress={speakPrompt} />
        </View>
      }
    >
      <ScreenHeader title={`Tô ${kind} ${view.label}`} />
      <TraceBoard view={view} input={input} showGuides={!isShape} />
      <AppText variant="parentBody" color={colors.textMuted} align="center">
        {isShape ? 'Kéo ngón tay từ chấm xanh theo viền hình' : `Kéo ngón tay từ chấm xanh theo nét ${kind}`}
      </AppText>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  center: { alignItems: 'center', gap: spacing.md, paddingTop: spacing.xl },
});
