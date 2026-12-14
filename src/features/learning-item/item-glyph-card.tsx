/**
 * Big glyph card shared by 05 (letter "Cc") and 07 (digit + word), with the speaker
 * button overlapping its bottom edge (Figma: card 342×300, speaker 96 at the edge).
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SpeakerButton } from '@/design-system/components/speaker-button';
import { colors, radius, sizes, solidShadow, spacing } from '@/design-system/tokens';

export function ItemGlyphCard({ children, onSpeak }: { children: ReactNode; onSpeak: () => void }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.card}>{children}</View>
      <View style={styles.speaker}>
        <SpeakerButton onPress={onSpeak} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingBottom: sizes.speaker / 2 },
  card: {
    minHeight: 280,
    paddingBottom: sizes.speaker / 2,
    paddingTop: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  speaker: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' },
});
