/**
 * Counting grid for screen 07: N copies of the number's `countObject` picture. Each tap
 * on a not-yet-counted object counts the next number aloud ("một", "hai"…) and shows a
 * badge. `countObject === null` (number 0) renders the empty "nothing to count" plate.
 */
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { getNumbers } from '@/content/content-loader';
import type { CountObject } from '@/content/content-types';
import { ContentImage, MASCOT } from '@/design-system/components/content-image';
import { PressScalePressable } from '@/design-system/components/press-scale-pressable';
import { colors, radius, solidShadow, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { speakRefs } from '@/features/audio/speak-content-refs';

const OBJECT_SIZE = 76;

function speakCount(n: number): void {
  const item = getNumbers().find((x) => x.value === n);
  if (item) void speakRefs(['item.audio'], { item });
}

export function CountingObjectsGrid({ count, object }: { count: number; object: CountObject | null }) {
  // order[i] = the number said when object i was tapped (0 = not counted yet)
  const [order, setOrder] = useState<number[]>(() => Array(count).fill(0));
  const counted = useRef(0); // source of truth for the next number (fast double taps)
  const countedIndexes = useRef(new Set<number>());

  if (!object || count === 0) {
    return (
      <View style={[styles.card, styles.empty]}>
        <ContentImage path={MASCOT.thinking} size={96} />
        <View style={styles.plate} />
        <AppText variant="body" color={colors.textMuted} align="center">
          Không có gì để đếm cả!
        </AppText>
      </View>
    );
  }

  const tap = (i: number) => {
    if (countedIndexes.current.has(i)) {
      if (order[i]) speakCount(order[i]!); // re-say this object's number
      return;
    }
    countedIndexes.current.add(i);
    const next = ++counted.current;
    setOrder((prev) => prev.map((v, j) => (j === i ? next : v)));
    speakCount(next);
  };

  return (
    <View style={[styles.card, styles.grid]}>
      {order.map((n, i) => (
        <PressScalePressable key={i} onPress={() => tap(i)} silent accessibilityLabel={`${object.label} ${i + 1}`} style={styles.cell}>
          <ContentImage path={object.image.png} size={OBJECT_SIZE} style={n ? undefined : styles.uncounted} />
          {n ? (
            <View style={styles.badge}>
              <AppText variant="counter" color={colors.white}>
                {n}
              </AppText>
            </View>
          ) : null}
        </PressScalePressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    boxShadow: solidShadow(6, colors.lineSoft),
    padding: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.md },
  cell: { width: OBJECT_SIZE, height: OBJECT_SIZE },
  uncounted: { opacity: 0.85 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 32,
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 6,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { alignItems: 'center', gap: spacing.sm },
  plate: { width: 160, height: 40, borderRadius: 80, backgroundColor: colors.lineSoft },
});
