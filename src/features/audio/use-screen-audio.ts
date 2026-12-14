/**
 * Screen audio lifecycle. When the screen gains focus it CLAIMS the audio (stops whatever
 * played before) and runs `onFocus`; on blur/unmount it releases — stopping audio only if
 * no newer screen has claimed since. Needed because on push the new screen focuses BEFORE
 * the old one blurs; a plain blur→stopAll would kill the new screen's intro.
 */
import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';

import { audioPlayer } from './audio-player-service';

export function useScreenAudio(onFocus?: () => void): void {
  const focused = useIsFocused();
  const runOnFocus = useEffectEvent(() => onFocus?.());

  useEffect(() => {
    if (!focused) return;
    const owner = audioPlayer.claim();
    runOnFocus();
    return () => audioPlayer.releaseIfOwner(owner);
  }, [focused]);
}
