/**
 * Screen 04 — Bản đồ chữ cái (Figma `6:128`): 29 letters, not locked, next one highlighted.
 */
import { getLetters } from '@/content/content-loader';
import { LearningMapScreen } from '@/features/learning-map/learning-map-screen';

const items = getLetters().map((l) => ({ id: l.id, label: l.char }));

export default function LettersMapScreen() {
  return (
    <LearningMapScreen
      title="Chữ cái"
      items={items}
      caption={(learned, current) =>
        current ? `${learned} chữ đã có sao · đang học chữ ${current}` : `Bé đã học xong cả ${learned} chữ!`
      }
      buttonLabel={(current) => `Học chữ ${current}`}
      hrefFor={(id) => ({ pathname: '/letters/[id]', params: { id } })}
    />
  );
}
