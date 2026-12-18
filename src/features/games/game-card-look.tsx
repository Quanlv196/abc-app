/**
 * How a game looks on an entry card (games hub, shapes map): subtitle, colour and picture.
 */
import type { ReactNode } from 'react';

import { getNumber, getPuzzles, getShape } from '@/content/content-loader';
import type { ListenChooseGame, PlayableGame } from '@/content/content-types';
import { ContentImage } from '@/design-system/components/content-image';
import { colors } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export interface GameCardLook {
  subtitle: string;
  accent: string;
  art: ReactNode;
}

const ART_SIZE = 88;

function picture(path: string | undefined): ReactNode {
  return path ? <ContentImage path={path} size={ART_SIZE} /> : null;
}

export function gameCardLook(game: PlayableGame): GameCardLook {
  switch (game.type) {
    case 'count_choose':
      return { subtitle: 'Đếm xem có bao nhiêu', accent: colors.green, art: picture(getNumber('number-3')?.countObject?.image.png) };
    case 'find_object':
      return { subtitle: 'Chạm đồ vật có hình đúng', accent: colors.orange, art: picture(getShape('shape-tam-giac')?.examples[0]?.image.png) };
    case 'build_picture':
      return { subtitle: 'Kéo hình ghép thành tranh', accent: colors.pink, art: picture(getPuzzles()[0]?.image.png) };
    case 'listen_choose':
      return listenChooseLook(game);
  }
}

function listenChooseLook(game: ListenChooseGame): GameCardLook {
  if (game.itemType === 'shape') {
    return { subtitle: 'Nghe rồi tìm hình đúng', accent: colors.pink, art: picture(getShape('shape-tron')?.image.png) };
  }
  const isLetter = game.itemType === 'letter';
  const accent = isLetter ? colors.orange : colors.blue;
  return {
    subtitle: isLetter ? 'Nghe rồi tìm chữ đúng' : 'Nghe rồi tìm số đúng',
    accent,
    art: (
      <AppText variant="hero" color={accent}>
        {isLetter ? 'Aa' : '123'}
      </AppText>
    ),
  };
}
