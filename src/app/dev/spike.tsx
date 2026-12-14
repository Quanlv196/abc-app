/**
 * SPIKE ROUTE (delete end of P2; `build-web.mjs --prod` fails while dist/dev exists).
 * GO checks on the iPad PWA opened from the home-screen icon:
 *  - trace "c" smoothly, page must not scroll / zoom / bounce
 *  - audio items (a)–(e) in the probe panel, for expo-audio and Web Audio
 * Open with `?debug=1` to see the diag overlay (CSP violations, SW lifecycle...).
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { SpikeAudioProbePanel } from '@/dev-spike/spike-audio-probe-panel';
import { SpikeTraceCanvasHost } from '@/dev-spike/spike-trace-canvas-host';

const MAX_CANVAS = 420;

export default function SpikeScreen() {
  const { width } = useWindowDimensions();
  const canvasSize = Math.min(width - 32, MAX_CANVAS);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityRole="button">
          <Text style={styles.backText}>‹ Về</Text>
        </Pressable>
        <Text style={styles.title}>Spike PWA</Text>
      </View>
      <SpikeTraceCanvasHost size={canvasSize} />
      <SpikeAudioProbePanel />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', gap: 16, padding: 16, backgroundColor: '#FFF7E8' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, alignSelf: 'stretch' },
  back: { minHeight: 64, minWidth: 64, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#fff' },
  backText: { fontSize: 20, fontWeight: '700' },
  title: { fontSize: 24, fontWeight: '800', color: '#3B2A1A' },
});
