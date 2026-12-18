/**
 * Everyday object with the shape (mockup 15: "Quả bóng", "Đồng hồ"). A tap says its sentence
 * ("Quả bóng có hình tròn."); the small speaker only shows that it talks.
 */
import { StyleSheet, View } from 'react-native';

import type { ShapeExample } from '@/content/shape-content-types';
import { AppIcon } from '@/design-system/components/app-icon';
import { ContentImage } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { sentenceCase } from '@/features/learning-item/item-labels';

export function ShapeExampleCard({ example, onPress }: { example: ShapeExample; onPress: () => void }) {
  return (
    <PressScalePressable onPress={onPress} silent accessibilityLabel={example.audio.text} style={styles.card}>
      <ContentImage path={example.image.png} size={104} />
      <AppText variant="body" align="center" numberOfLines={1}>
        {sentenceCase(example.word)}
      </AppText>
      <View style={styles.speaker}>
        <AppIcon name="sound" size={20} color={colors.textPrimary} />
      </View>
    </PressScalePressable>
  );
}

const SPEAKER = 40;

const styles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
  },
  speaker: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    width: SPEAKER,
    height: SPEAKER,
    borderRadius: SPEAKER / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gray300,
  },
});
