/**
 * Hand a text to the user: clipboard on web, else the system share sheet (native, or a
 * browser that refuses the clipboard). Call it directly inside a press handler.
 */
import { Share } from 'react-native';

import { diag } from '@/features/diagnostics/diag-log';

export async function copyOrShareText(text: string): Promise<'copied' | 'shared' | 'failed'> {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch (e) {
      diag('clipboard refused', e);
    }
  }
  try {
    const result = await Share.share({ message: text });
    return result?.action === Share.dismissedAction ? 'failed' : 'shared';
  } catch (e) {
    diag('share failed', e);
    return 'failed';
  }
}
