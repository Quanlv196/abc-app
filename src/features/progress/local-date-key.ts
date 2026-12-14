/**
 * Local calendar date key "YYYY-MM-DD" (device timezone, NOT UTC) — used for streaks
 * and per-day usage time. A child learning at 06:30 in UTC+7 must count as "today".
 */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
