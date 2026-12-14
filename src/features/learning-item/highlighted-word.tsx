/**
 * Example word with the target letter coloured. `highlight` indexes code points of the
 * NFC-normalised word (content rule), so split with Array.from(normalize('NFC')).
 */
import { colors, type TypeVariant } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export function splitHighlighted(word: string, highlight: readonly number[]): { text: string; marked: boolean }[] {
  const marks = new Set(highlight);
  return Array.from(word.normalize('NFC')).map((ch, i) => ({ text: ch, marked: marks.has(i) }));
}

export function HighlightedWord({
  word,
  highlight,
  variant = 'title',
}: {
  word: string;
  highlight: readonly number[];
  variant?: TypeVariant;
}) {
  return (
    <AppText variant={variant} accessibilityLabel={word}>
      {splitHighlighted(word, highlight).map((part, i) => (
        <AppText key={i} variant={variant} color={part.marked ? colors.orange : colors.textPrimary}>
          {part.text}
        </AppText>
      ))}
    </AppText>
  );
}
