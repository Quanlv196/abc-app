/**
 * Debug overlay — renders only when the URL has `?debug=1` (checked after mount so
 * static HTML never contains it). Shows BUILD_ID, Cache Storage keys, storage
 * estimate/persistence and the diag ring buffer.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useIsClient } from '@/lib/use-is-client';

import { clearDiag, getDiagLines, isDebugEnabled, subscribeDiag } from './diag-log';

const BUILD_ID = process.env.EXPO_PUBLIC_BUILD_ID ?? 'dev';
const NO_LINES: readonly string[] = [];
const subscribeLines = (onChange: () => void) => subscribeDiag(() => onChange());

async function readWebEnvironment(): Promise<string> {
  const parts: string[] = [];
  try {
    if (typeof caches !== 'undefined') parts.push(`caches: ${(await caches.keys()).join(', ') || '(none)'}`);
    if (navigator.storage?.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      parts.push(`storage: ${(usage / 1e6).toFixed(1)}MB / ${(quota / 1e6).toFixed(0)}MB`);
    }
    if (navigator.storage?.persisted) parts.push(`persisted: ${await navigator.storage.persisted()}`);
    parts.push(`standalone: ${window.matchMedia('(display-mode: standalone)').matches}`);
    parts.push(`sw controller: ${Boolean(navigator.serviceWorker?.controller)}`);
  } catch (error) {
    parts.push(`env read failed: ${String(error)}`);
  }
  return parts.join('\n');
}

export function DiagOverlay() {
  const enabled = useIsClient() && isDebugEnabled();
  const [open, setOpen] = useState(false); // starts as a small badge so it never covers the UI
  const lines = useSyncExternalStore(subscribeLines, getDiagLines, () => NO_LINES);
  const [env, setEnv] = useState('');

  const refreshEnv = () => {
    readWebEnvironment().then(setEnv, () => setEnv('env read failed'));
  };

  useEffect(() => {
    if (!enabled) return;
    readWebEnvironment().then(setEnv, () => setEnv('env read failed'));
  }, [enabled]);

  if (!enabled) return null;
  if (!open) {
    return (
      <Pressable style={styles.badge} onPress={() => setOpen(true)} accessibilityLabel="Open diagnostics">
        <Text style={styles.badgeText}>DBG</Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.panel, styles.boxNone]}>
      <View style={styles.toolbar}>
        <Text style={styles.title}>BUILD {BUILD_ID}</Text>
        <Pressable onPress={refreshEnv}><Text style={styles.btn}>refresh</Text></Pressable>
        <Pressable onPress={clearDiag}><Text style={styles.btn}>clear</Text></Pressable>
        <Pressable onPress={() => setOpen(false)}><Text style={styles.btn}>hide</Text></Pressable>
      </View>
      <Text style={styles.env}>{env}</Text>
      <ScrollView style={styles.scroll}>
        {[...lines].reverse().map((line, i) => (
          <Text key={`${i}-${line}`} style={styles.line}>{line}</Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  boxNone: { pointerEvents: 'box-none' },
  badge: { position: 'absolute', right: 8, bottom: 8, backgroundColor: '#000a', borderRadius: 8, padding: 8 },
  badgeText: { color: '#0f0', fontWeight: '700' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '35%', backgroundColor: '#000d', padding: 8 },
  toolbar: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  title: { color: '#0f0', fontWeight: '700', flex: 1 },
  btn: { color: '#fff', textDecorationLine: 'underline', padding: 4 },
  env: { color: '#9cf', fontSize: 11, marginVertical: 4 },
  scroll: { flex: 1 },
  line: { color: '#eee', fontSize: 11, fontFamily: 'monospace' },
});
