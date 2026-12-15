/**
 * Screen 10 — Cổng phụ huynh (Figma `8:243`): add two 2-digit numbers to get in. Wrong: the
 * question wobbles and changes; every 3rd time the pad pauses for a moment. SAFE POINT for
 * service-worker updates (a reload here only asks again).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { ScreenContainer } from '@/design-system/components/screen-container';
import { ScreenHeader } from '@/design-system/components/screen-header';
import { colors, spacing } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { useScreenAudio } from '@/features/audio/use-screen-audio';
import { AnswerInputPad } from '@/features/parent-gate/answer-input-pad';
import { ExtendTimePanel } from '@/features/parent-gate/extend-time-panel';
import { cooldownSecondsLeft, OPEN_GATE, registerFail } from '@/features/parent-gate/gate-cooldown';
import { checkAnswer, createMathChallenge } from '@/features/parent-gate/math-challenge-generator';
import { parseNext } from '@/features/parent-gate/parent-gate-next';
import { grantParentSession, useParentSession } from '@/features/parent-gate/parent-session-store';
import { savePendingProgress } from '@/features/progress/progress-recovery-actions';
import { useProgressStore } from '@/features/progress/progress-store';
import { applyUpdateIfSafe } from '@/features/pwa/sw-update-manager';
import { useNow } from '@/lib/use-now';

const WOBBLE_PX = 8;
const WOBBLE_STEP_MS = 80;

export default function ParentGateScreen() {
  const params = useLocalSearchParams();
  const next = parseNext(params.next) ?? 'report';
  const gate = useProgressStore((s) => s.parentGate);
  const { now, refresh } = useNow(1000);
  const sessionUntil = useParentSession((s) => s.until);
  const extending = next === 'extend' && now < sessionUntil; // asks again when left open
  const [challenge, setChallenge] = useState(() => createMathChallenge());
  const [answer, setAnswer] = useState('');
  const shift = useSharedValue(0);
  const wobbleStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));
  useScreenAudio(); // silence the child screen

  useEffect(() => {
    void savePendingProgress().then((saved) => saved && applyUpdateIfSafe());
  }, []);

  const wait = cooldownSecondsLeft(gate, now);
  const setGate = (parentGate: typeof gate) => useProgressStore.getState().update((root) => ({ ...root, parentGate }));

  const submit = () => {
    if (answer === '') return;
    setAnswer('');
    setChallenge(createMathChallenge()); // also when right: a watching child could repeat it
    if (checkAnswer(challenge, answer)) {
      setGate(OPEN_GATE);
      grantParentSession();
      if (next !== 'extend') router.replace({ pathname: '/parent/report', params: next === 'manage' ? { view: 'manage' } : {} });
      return;
    }
    setGate(registerFail(gate, Date.now()));
    refresh(); // the countdown starts from this moment, not from the last tick
    const step = (x: number) => withTiming(x, { duration: WOBBLE_STEP_MS });
    shift.set(withSequence(step(-WOBBLE_PX), step(WOBBLE_PX), step(-WOBBLE_PX / 2), step(0)));
  };

  return (
    <ScreenContainer>
      <ScreenHeader title="Dành cho bố mẹ" right={null} />
      {extending ? (
        <ExtendTimePanel />
      ) : (
        <View style={styles.center}>
          <AppText variant="parentBody" align="center">
            Trả lời phép tính để vào khu phụ huynh
          </AppText>
          <Animated.View style={wobbleStyle}>
            <AppText variant="hero" align="center">{`${challenge.a} + ${challenge.b} = ?`}</AppText>
          </Animated.View>
          <AnswerInputPad value={answer} onChange={setAnswer} onSubmit={submit} disabled={wait > 0} />
          <AppText variant="parentBody" color={colors.textMuted} align="center">
            {wait > 0 ? `Mình nghỉ tay một chút, thử lại sau ${wait} giây nhé.` : ' '}
          </AppText>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', gap: spacing.md } });
