/**
 * Games hub (no Figma screen: reuses the home entry cards): one card per game.
 */
import { router } from 'expo-router';

import { getPlayableGames } from '@/content/content-loader';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { gameCardLook } from '@/features/games/game-card-look';
import { HomeEntryCard } from '@/features/home/home-entry-card';
import { gameHref } from '@/features/navigation/game-hrefs';

export default function GamesHubScreen() {
  useScreenAudio();
  return (
    <ScreenContainer>
      <ScreenHeader title="Trò chơi" />
      {getPlayableGames().map((game) => (
        <HomeEntryCard key={game.id} title={game.title} {...gameCardLook(game)} onPress={() => router.push(gameHref(game))} />
      ))}
    </ScreenContainer>
  );
}
