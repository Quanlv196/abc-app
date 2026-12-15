/** Native counterpart of `storage-persist-status.web.ts`: the system never clears app data. */
export function requestPersistentStorage(): Promise<boolean | null> {
  return Promise.resolve(null);
}
