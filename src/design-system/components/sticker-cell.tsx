/**
 * One sticker of the album (screen 12). Owned: picture + name, bounces and calls `onPress`
 * (the screen says its name), pink dot while new. Locked: grey silhouette, "Chưa mở", only
 * a tap sound.
 */
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { colors, radius, solidShadow } from '../tokens';
import { AppText } from '../typography';

import { ContentImage } from './content-image';
import { NewDot } from './new-dot';
import { PressScalePressable } from './press-scale-pressable';

export interface StickerCellProps {
  name: string;
  /** Path of the picture to show (the silhouette when locked). */
  image: string;
  state: 'locked' | 'new' | 'seen';
  onPress: () => void;
}

export function StickerCell({ name, image, state, onPress }: StickerCellProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const locked = state === 'locked';

  const press = () => {
    scale.set(withSequence(withTiming(1.12, { duration: 140 }), withSpring(1, { damping: 7 })));
    onPress();
  };

  return (
    <Animated.View style={animatedStyle}>
      <PressScalePressable
        onPress={locked ? undefined : press}
        silent={!locked}
        accessibilityLabel={locked ? 'Sticker chưa mở' : state === 'new' ? `${name}, mới` : name}
        style={[styles.cell, locked && styles.locked]}
      >
        <ContentImage path={image} size={76} />
        <AppText variant="caption" align="center" numberOfLines={2} color={locked ? colors.textMuted : colors.textPrimary}>
          {locked ? 'Chưa mở' : name}
        </AppText>
        {state === 'new' ? <NewDot /> : null}
      </PressScalePressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: {
    width: 98, // 3 per row from 375 px, 5 in the 600 px column (Figma: 102 at 390 px)
    height: 138,
    paddingTop: 10,
    paddingHorizontal: 6,
    gap: 4,
    alignItems: 'center',
    borderRadius: radius.decoTile,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(4, colors.lineSoft),
  },
  locked: { opacity: 0.75 },
});
