/**
 * "Kiểm tra cập nhật": ask the server for a new version now, instead of waiting for the app to
 * find it by itself. Found: download it, then the parent decides when the app reopens.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/design-system/tokens';
import { AppText } from '@/design-system/typography';
import { savePendingProgress } from '@/features/progress/progress-recovery-actions';
import { applyUpdateIfSafe, checkForUpdate, hasWaitingUpdate } from '@/features/pwa/sw-update-manager';

import { CompactButton } from './compact-button';

type UpdateState = 'idle' | 'checking' | 'downloading' | 'latest' | 'ready' | 'failed' | 'unsaved' | 'applying';

const MESSAGES: Record<UpdateState, string | null> = {
  idle: null,
  checking: 'Đang kiểm tra…',
  downloading: 'Có bản mới, đang tải về. Giữ mạng và để app mở nhé…',
  latest: 'App đang là bản mới nhất ✓',
  ready: 'Bản mới đã tải xong. App sẽ mở lại từ đầu, tiến độ của bé giữ nguyên.',
  failed: 'Chưa kiểm tra hoặc chưa tải xong được. Xem lại mạng rồi thử lại.',
  unsaved: 'Tiến độ mới chưa ghi được vào máy nên app chưa cập nhật. Hãy sao lưu trước, rồi dọn bớt bộ nhớ.',
  applying: 'Đang cập nhật, app sẽ tự mở lại. Có thể mất khoảng nửa phút…',
};

/** Taking over never needs this long: give the parent the button back. */
const APPLY_TIMEOUT_MS = 45_000;

export function AppUpdateRow() {
  const [state, setState] = useState<UpdateState>(() => (hasWaitingUpdate() ? 'ready' : 'idle'));
  const busy = state === 'checking' || state === 'downloading' || state === 'applying';
  const canApply = state === 'ready' || state === 'unsaved';

  const check = async () => {
    setState('checking');
    setState(await checkForUpdate(() => setState('downloading')));
  };
  const apply = async () => {
    setState('applying');
    if (!(await savePendingProgress())) return setState('unsaved');
    applyUpdateIfSafe();
    setTimeout(() => setState((now) => (now !== 'applying' ? now : hasWaitingUpdate() ? 'ready' : 'idle')), APPLY_TIMEOUT_MS);
  };

  const message = MESSAGES[state];
  return (
    <>
      {message ? (
        <AppText
          variant="parentBody"
          color={state === 'failed' || state === 'unsaved' ? colors.pinkShadow : colors.textPrimary}
          accessibilityLiveRegion="polite"
        >
          {message}
        </AppText>
      ) : null}
      {busy ? null : (
        <View style={styles.row}>
          {canApply ? (
            <CompactButton label="Cập nhật ngay" swatch="blue" onPress={() => void apply()} />
          ) : (
            <CompactButton label="Kiểm tra cập nhật" onPress={() => void check()} />
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row' } });
