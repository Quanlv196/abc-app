/**
 * Placeholder for entries not built yet (games P3, stickers P4, parent area P5,
 * tracing P2): mascot + "Sắp có rồi!" + back.
 */
import { StyleSheet, View } from 'react-native';

import { AppButton } from '@/design-system/components/app-button';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { ScreenContainer } from '@/design-system/components/screen-container';
import { goBackOrHome } from '@/design-system/components/screen-header';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';

export default function ComingSoonScreen() {
  return (
    <ScreenContainer footer={<AppButton label="Quay lại" icon="back" onPress={goBackOrHome} />}>
      <View style={styles.center}>
        <ContentImage path={MASCOT.thinking} size={200} accessibilityLabel="Bạn linh vật đang suy nghĩ" />
        <AppText variant="title" align="center">
          Sắp có rồi!
        </AppText>
        <AppText variant="body" color={colors.textMuted} align="center">
          Phần này đang được làm, bé quay lại sau nhé.
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, paddingTop: spacing.xl },
});
