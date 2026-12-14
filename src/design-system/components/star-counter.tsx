/**
 * Star counter pill (Figma "Star counter": white pill, star 28, Baloo 24, shadow 4).
 * Shows the active profile's total stars.
 */
import { StyleSheet, View } from 'react-native';

import { useActiveProfile } from '@/features/progress/progress-store';

import { colors, radius, solidShadow } from '../tokens';
import { AppText } from '../typography';

import { AppIcon } from './app-icon';

export function StarCounter({ stars }: { stars?: number }) {
  const profile = useActiveProfile();
  const value = stars ?? profile?.totalStars ?? 0;
  return (
    <View style={styles.pill} accessibilityLabel={`${value} ngôi sao`}>
      <AppIcon name="star" size={28} color={colors.yellow} />
      <AppText variant="counter">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
});
