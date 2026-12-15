/**
 * Pink "new" dot on the top right corner of its parent (album cells, home card).
 */
import { StyleSheet, View } from 'react-native';

import { colors } from '../tokens';

export function NewDot() {
  return <View style={styles.dot} />;
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 4,
    borderColor: colors.white,
    backgroundColor: colors.pink,
  },
});
