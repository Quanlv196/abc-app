/**
 * Header row used by screens 04/05/07: back button + title + star counter.
 * Back falls back to the home screen when there is no history (deep link / reload).
 */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../typography';

import { IconButton } from './icon-button';
import { StarCounter } from './star-counter';

export function goBackOrHome(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}

export function ScreenHeader({ title }: { title: string }) {
  return (
    <View style={styles.row}>
      <IconButton icon="back" onPress={goBackOrHome} accessibilityLabel="Quay lại" />
      <AppText variant="title" style={styles.title} numberOfLines={1}>
        {title}
      </AppText>
      <StarCounter />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  title: { flex: 1 },
});
