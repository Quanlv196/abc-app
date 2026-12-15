/**
 * Ask the browser not to clear this app's data (progress!) when the device runs out of
 * space. Safari decides by itself, without a question to the user.
 */
import { diag } from '@/features/diagnostics/diag-log';

/** `null` = the browser does not know this feature. */
export async function requestPersistentStorage(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persist) return null;
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch (e) {
    diag('storage persist failed', e);
    return null;
  }
}
