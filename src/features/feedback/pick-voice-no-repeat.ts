/**
 * `random_no_repeat` voice picking (feedback.json rules.pickVoice): random choice that
 * never repeats the previous pick for the same set (unless the set has one voice).
 */
export function pickVoiceNoRepeat<T extends { id: string }>(
  voices: readonly T[],
  lastId: string | undefined,
  random: () => number = Math.random,
): T | undefined {
  if (voices.length === 0) return undefined;
  const pool = voices.length > 1 ? voices.filter((v) => v.id !== lastId) : voices;
  const index = Math.min(Math.floor(random() * pool.length), pool.length - 1);
  return pool[index];
}
