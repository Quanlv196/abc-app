/**
 * Profile avatar: coloured ring + the name's first letter (Baloo). Used on 02 and 03.
 */
import { View } from 'react-native';

import { colors } from '../tokens';
import { AppText } from '../typography';

export function ProfileAvatar({ name, color, size = 96 }: { name: string; color: string; size?: number }) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? '?';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: Math.max(4, size / 16),
        borderColor: color,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant="title" color={color} style={{ fontSize: size * 0.45, lineHeight: size * 0.62 }}>
        {initial}
      </AppText>
    </View>
  );
}
