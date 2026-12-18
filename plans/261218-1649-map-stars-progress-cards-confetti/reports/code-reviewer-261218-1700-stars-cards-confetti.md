# Code review: map stars, progress cards, falling confetti

Scope: 10 modified files + 4 new files (star-rating, falling-confetti, falling-confetti-pieces, its test), confetti-burst deleted. The tsc, lint and jest results the caller reported were not rerun.

## Verdict: no blocking issues

## Checks (all OK)
- **Map star strip** (`learning-map.tsx:96`): the 50×16 strip sits at bottom −9 px. ROW_GAP = 16 + 8 = 24, so there is 15 px of space. The width (50) is less than the tile (64). `gridColumns` still uses the column gap only, which is correct. The last row hangs 9 px below the grid, and the column gap (16) absorbs it.
- **Shape star strip** (`shape-tile.tsx:64`): the 68×22 strip spans −10 to +12 px from the tile's top edge (Yoga offsets are measured inside the border). Clearance to the level title is section gap 12 − 10 = 2 px. Between wrapped rows it is 16 − 10 = 6 px. The narrowest tile is 128 px on a 320 px phone with 2 columns, so the strip fits. Nothing overlaps, but the space under the title is only 2 px (see L2).
- **Learned items with no stars**: this cannot happen. Both screens build `learnedIds` from `Object.keys(lessons)`, so a learned node always has `bestStars`. The `stars !== undefined` guard is only defensive. No tick or star is lost compared with before.
- **Stat cards** (`progress-overview.tsx:75`): they sit directly in the content column (screen − 48, max 600). At 320 px: 272 ≥ 2·128 + 12, and 3 cards need 408, so the layout is 2+1. At 430 px: 382, also 2+1. On iPad: 600, so 3 per row. The math holds. `numberOfLines={1}` leaves about 92 px, which fits "Hình dạng".
- **Reanimated worklet** (`falling-confetti.tsx:29-39`): the closure captures the `piece` object (numbers and strings only), plus `width`, `height` and the module constant `EDGE`. All of these can be serialized. The Babel plugin builds the dependency list from the closure, so an iPad rotation updates the style. The `deg` string rotate works on native and on web. At p=0 the opacity is 0, so the first web paint has no flash of pieces at the top-left corner.
- **Touch passthrough**: `pointerEvents: 'none'` in the style works on RN 0.88 and on RNW (it compiles to `pointer-events:none !important`, which the pieces inherit). It matches the existing `passThrough` pattern. No component in the app sets `elevation` or `zIndex`, so the overlay order also holds on Android.
- **Timer cleanup**: `clearTimeout` runs on unmount. The child effects start the animations before the parent timer starts, so the timer ends at about the same moment as the animation, when every piece's opacity is already 0. When Reduce Motion is on, the timer still runs and then calls `setDone`, which does nothing (harmless).
- **Lesson complete**: the `overlay` element type and position stay stable, so re-renders do not restart the shower. `returned` only flips on refocus, which unmounts the shower. Going to the gift screen within 4.4 s leaves the first shower running under the new screen, which is invisible and harmless.
- **a11y**: the overlay and `StarRating` are hidden from screen readers. The tile labels give the count ("A, 2 trên 3 sao").

## Low
- **L1** `falling-confetti.tsx:71`, `star-rating.tsx:144`: `accessibilityElementsHidden` and `importantForAccessibility` only work on iOS and Android. On the web PWA they do nothing. This causes no harm today, because the pieces are empty Views and the star icons sit inside a Pressable with an `aria-label`. If a screen-reader-clean DOM on web matters, add `aria-hidden`.
- **L2** `shape-tile.tsx:64`: the stars clear the level title by only 2 px. If the title variant gets a larger line height, they will touch. Fix: `section: { gap: spacing.md }` in `shape-level-section.tsx:48`, or move the stars to `top: -STAR / 2`.
- **L3** The JS timer and the UI-thread animation can drift apart when the JS thread lags on native. Pieces still falling would then disappear abruptly. Optional fix: add about 150 ms to `confettiTotalMs(pieces)` at `falling-confetti.tsx:65`.
- **L4** `assets/images/feedback/confetti-burst.png` is still listed in `asset-registry.generated.ts:238` and in `content-types.ts:104`. It is dead weight in the native bundle. Phase-03 step 8 already defers this to a follow-up.

## Plan
The TODO checkboxes in all 3 phase files are still `[ ]`, but the code matches every item except the manual device tests (phase-02 and phase-03). These boxes need to be ticked. The reviewer did not edit any files.

## Unresolved questions
- Manual checks on iPad PWA, phone and with Reduce Motion on (phase-03 TODO) are not done yet.
