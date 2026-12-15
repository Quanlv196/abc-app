/**
 * Header row (screens 04–07, 12, backup): back button + title + star counter, or `right`.
 * Back falls back to the home screen when there is no history (deep link / reload).
 */
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { AppText } from '../typography';

import { IconButton } from './icon-button';
import { StarCounter } from './star-counter';

export function goBackOrHome(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}

/** Phones: the 36 px title does not fit between the back button and `right`. */
const NARROW_SCREEN = 480;

export function ScreenHeader({ title, right = <StarCounter /> }: { title: string; right?: ReactNode }) {
  const { width } = useWindowDimensions();
  return (
    <View style={styles.row}>
      <IconButton icon="back" onPress={goBackOrHome} accessibilityLabel="Quay lại" />
      <AppText variant={width < NARROW_SCREEN ? 'button' : 'title'} style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flex: 1 },
});
