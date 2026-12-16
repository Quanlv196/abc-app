/**
 * Games hub (no Figma screen: reuses the home entry cards): one card per game.
 */
import { router } from 'expo-router';

import { getChoiceGames, getNumber, getShape } from '@/content/content-loader';
import type { ChoiceGame } from '@/content/content-types';
import { ContentImage } from '@/design-system/components/content-image';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { colors } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { HomeEntryCard } from '@/features/home/home-entry-card';
import { gameHref } from '@/features/navigation/game-hrefs';

function lookOf(game: ChoiceGame) {
  if (game.type === 'count_choose') {
    const apple = getNumber('number-3')?.countObject?.image.png;
    return { subtitle: 'Đếm xem có bao nhiêu', accent: colors.green, art: apple ? <ContentImage path={apple} size={88} /> : null };
  }
  if (game.itemType === 'shape') {
    const circle = getShape('shape-tron')?.image.png;
    return { subtitle: 'Nghe rồi tìm hình đúng', accent: colors.pink, art: circle ? <ContentImage path={circle} size={88} /> : null };
  }
  const isLetter = game.itemType === 'letter';
  const accent = isLetter ? colors.orange : colors.blue;
  return {
    subtitle: isLetter ? 'Nghe rồi tìm chữ đúng' : 'Nghe rồi tìm số đúng',
    accent,
    art: <AppText variant="hero" color={accent}>{isLetter ? 'Aa' : '123'}</AppText>,
  };
}

export default function GamesHubScreen() {
  useScreenAudio();
  return (
    <ScreenContainer>
      <ScreenHeader title="Trò chơi" />
      {getChoiceGames().map((game) => (
        <HomeEntryCard key={game.id} title={game.title} {...lookOf(game)} onPress={() => router.push(gameHref(game))} />
      ))}
    </ScreenContainer>
  );
}
