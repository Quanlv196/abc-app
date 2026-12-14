/**
 * Numbers map (0–10) — same component as the letters map (04).
 */
import { getNumbers } from '@/content/content-loader';
import { LearningMapScreen } from '@/features/learning-map/learning-map-screen';

const items = getNumbers().map((n) => ({ id: n.id, label: n.digit }));

export default function NumbersMapScreen() {
  return (
    <LearningMapScreen
      title="Số"
      items={items}
      caption={(learned, current) =>
        current ? `${learned} số đã có sao · đang học số ${current}` : `Bé đã học xong cả ${learned} số!`
      }
      buttonLabel={(current) => `Học số ${current}`}
      hrefFor={(id) => ({ pathname: '/numbers/[id]', params: { id } })}
    />
  );
}
