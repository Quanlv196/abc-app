/**
 * SPIKE ONLY. Audio GO items (a)–(e), each runnable with either backend:
 *  (a) autoplay on route mount after router.push   — runs automatically, both backends
 *  (b) play from setTimeout(6000)                  — no gesture at play time
 *  (c) chain of 3 clips                            — letter-is → c → tap
 *  (d) sfx + voice overlapping                      — c, then tap 200ms later
 *  (e) background → resume → play                   — auto on `visibilitychange` visible
 * Results also go to the diag log (`?debug=1`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { diag } from '@/features/diagnostics/diag-log';

import { getWebAudioState, playSpikeClip, preloadSpikeClips, type SpikeBackendName } from './spike-audio-backends';

type Results = Record<string, string>;
const BACKENDS: SpikeBackendName[] = ['expo', 'webaudio'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function SpikeAudioProbePanel() {
  const [backend, setBackend] = useState<SpikeBackendName>('expo');
  const [results, setResults] = useState<Results>({});
  const [ctxState, setCtxState] = useState(getWebAudioState());
  const backendRef = useRef(backend);
  useEffect(() => {
    backendRef.current = backend;
  }, [backend]);

  const run = useCallback(async (item: string, which: SpikeBackendName, steps: () => Promise<unknown>) => {
    const key = `${item}·${which}`;
    const started = Date.now();
    setResults((r) => ({ ...r, [key]: '…' }));
    try {
      await steps();
      const msg = `OK ${Date.now() - started}ms`;
      setResults((r) => ({ ...r, [key]: msg }));
      diag('audio', key, msg);
    } catch (error) {
      const msg = `FAIL ${error instanceof Error ? error.message : String(error)}`;
      setResults((r) => ({ ...r, [key]: msg }));
      diag('audio', key, msg);
    } finally {
      setCtxState(getWebAudioState());
    }
  }, []);

  // (a) autoplay on mount, then (e) replay whenever the app returns to foreground.
  useEffect(() => {
    preloadSpikeClips();
    (async () => {
      for (const which of BACKENDS) await run('a mount', which, () => playSpikeClip(which, 'c'));
    })();
    if (typeof document === 'undefined') return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const which = backendRef.current;
      run('e resume', which, () => playSpikeClip(which, 'tap'));
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [run]);

  const actions: [string, () => Promise<unknown>][] = [
    ['b timeout 6s', async () => { await wait(6000); await playSpikeClip(backend, 'c'); }],
    ['c chain 3', async () => {
      await playSpikeClip(backend, 'letterIs');
      await playSpikeClip(backend, 'c');
      await playSpikeClip(backend, 'tap');
    }],
    ['d overlap', () => Promise.all([playSpikeClip(backend, 'c'), wait(200).then(() => playSpikeClip(backend, 'tap'))])],
    ['e play now', () => playSpikeClip(backend, 'tap')],
  ];

  return (
    <View style={styles.panel}>
      <View style={styles.row}>
        {BACKENDS.map((b) => (
          <Pressable key={b} onPress={() => setBackend(b)} style={[styles.chip, b === backend && styles.chipOn]}>
            <Text style={styles.chipText}>{b}</Text>
          </Pressable>
        ))}
        <Text style={styles.meta}>AudioContext: {ctxState}</Text>
      </View>
      <View style={styles.row}>
        {actions.map(([label, steps]) => (
          <Pressable key={label} style={styles.action} onPress={() => run(label, backend, steps)}>
            <Text style={styles.actionText}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {Object.entries(results).map(([key, value]) => (
        <Text key={key} style={[styles.result, value.startsWith('FAIL') && styles.fail]}>
          {key}: {value}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8, padding: 12, backgroundColor: '#fff', borderRadius: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', borderRadius: 999, backgroundColor: '#eee' },
  chipOn: { backgroundColor: '#7cc6ff' },
  chipText: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 12, color: '#666' },
  action: { paddingHorizontal: 16, minHeight: 56, justifyContent: 'center', borderRadius: 16, backgroundColor: '#FFD66B' },
  actionText: { fontSize: 16, fontWeight: '700' },
  result: { fontSize: 13, color: '#1b5e20' },
  fail: { color: '#b71c1c' },
});
