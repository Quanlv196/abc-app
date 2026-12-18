# Code review: GH-1812 lower-case Tập viết tracing (uncommitted, main)

Score: **8.5/10**. No critical or blocking issues. Logic is correct and upper case, numbers and shapes render and score exactly as before. The open items are UX/QA risks at 0.6 scale, a weak test, and docs/plan not updated yet.

## Scope
- 17 src files (+207/-92) + new `src/features/tracing/skia/guide-lines.tsx` (56 lines). content/*.json used only to check the data shape.
- All touched files < 200 lines (largest `content-types.ts` 218: pre-existing and a types-only file; `trace-evaluator.ts` 199).

## Verified correct
- **Hand transform** (`hint-hand-animation.ts:56-58`): Skia applies translate then scale, so the tip maps to `x - tip*s + s*tip = x` for any s. The tip stays on the path. `handScale` is a closure value of `useDerivedValue` (no deps array), like `from`/`points`, so the worklet rebuilds when the round changes.
- **Arrow** (`glyph-paths.ts:146-166`): at k=1, `tipAt-head = 16-3.5 = 12.5` = old `neck`. Geometry is identical. At k=0.6: gap 4.2 > pulsing dot radius 2.7×1.18 = 3.19, so the arrow still clears the dot.
- **Start dot** (`start-dot-overlay.tsx:36`): `radius*glyphScale*scale`. The font follows `r`, which is fine.
- **Round switching**: `newEvaluator()` (used by nextRound and restart) calls `rulesFor(rounds[round])`, and `view().guides` comes from the same round. The session test checks c→C ('guidesLower'→'guides', rulesFor called with c, C).
- **Rules**: lower case normal 8, easy round(8×16/12) = 11. `guides`/null/undefined keep 12/16. Shapes still get `completeAt 0.95 + resumeOnLift`.
- **Web host**: `tracing-canvas-host.web.tsx` passes the whole `props` as `componentProps`, and native spreads them. The new `guides` prop reaches both, so no change was needed.
- **Regression at k=1**: PrintLines = old GuideLines (dashed top/mid/bottom 0.5 + solid base 0.7, guideLines color). Stroke, ink, arrow and hand widths are unchanged. Shapes get `guides:null`: no lines, tolerance 12/16.

## Major (QA before merge)
1. **Auto-continue now fires mid-stroke on h, k (and maybe m, n)**. `startRadius` (10) is not scaled, but lower-case strokes are ~0.4× the size. Measured on v1.5.0 data, distance from 85% of stroke 1 to the start of stroke 2: **h, k = 1.6**, m = 10.0 / 8.2, n = 10.0 (a/ă/â/g/q = 13.8, only their ends are 5.0). For h and k, stroke 2 auto-starts while the child is still finishing stroke 1. By design that can't fail (`strokeReset`) and upper-case R already behaves this way, so it is not a bug. But the phase-02 QA list only names a, g, q. **Add h, k, m, n to QA step 10.** If the hump flickers or resets, scale `startRadius` by `glyphScaleFor` for the auto-continue check only (`trace-evaluator.ts:105`).
2. **Start-dot number legibility on small phones**. A phone of about 375×667 gives a board of ~319 px, scale ~2.95, so r ≈ 8 px: a 16 px dot with an ~9 px digit (`start-dot-overlay.tsx:36,42`). On iPad it is ~14 px radius, which is fine. Check on the smallest device. If it is too small, floor the pixel radius (e.g. `Math.max(r, 10)`) or hide the digit below a threshold.

## Minor
3. `trace-rules-for-profile.test.ts:622-628` passes even if `toleranceLower` is missing: `undefined` toBe `undefined`, and `NaN` toBe `NaN` (Object.is). Assert the literal decided values (`8`, `11`), or `expect(toleranceLower).toBe(8)` in the integrity test. The all-glyphs test would still catch a missing value, but only indirectly.
4. `guide-lines.tsx:33`: `isMain` uses exact equality against `lines`. If a future content version puts base/mid off the 9-line grid, the bold lines silently disappear. Add an integrity assertion that `lines` contains `base` and `mid`.
5. `hint-hand-animation.ts:53`: the dot "tap" bob of 5 units is not scaled. Lower-case i/ơ dots bob ±5 under a 0.6× hand. Use `* glyphScale` for consistency.
6. `content-validator.ts:48,54-60`:
   - `numberErrors` does not validate `trace.guides`, although `traceRoundsFor` reads it for numbers.
   - The early return at line 42 (`example missing`) skips the guides check.
   - Harmless: render and scoring fall back to print lines and 12/16.
7. `content-types.ts:76`: `GlyphTrace.style?: string` is not read anywhere (YAGNI). Keep it only if it is meant as data-shape documentation.
8. Sonar S6759 (props should be read-only): the new inline prop types in `guide-lines.tsx:20,28,54` and `StartDotOverlayProps` are not `Readonly<>`. The existing code has the same pattern (e.g. `StrokeView`), so this is low priority. No cognitive-complexity or nesting issues in the changed lines: `toleranceFor` and `traceGuidesErrors` are 1-2 branches each.
9. `glyphScaleFor(guides)` is computed both in `TraceBoard` (for the overlay) and in the canvas. Acceptable, since the Skia subtree is lazy-loaded separately. Just noting it.

## Docs / plan (phase-02 todo still open)
- `docs/code-standards.md:109` and `docs/codebase-summary.md:199` still say 137 strokes; it is now 135.
- `docs/project-changelog.md:94` still mentions the `showGuides` prop.
- `docs/system-architecture.md` §13 (around line 416): tolerance rules need guidesLower / toleranceLower / glyphScale.
- `plan.md` status is `pending`, and every phase-01/02 checkbox is unchecked even though the code is done. Update them. The QA items (phone + iPad PWA) are still open.

## Recommended actions
1. QA h, k, m, n auto-continue and the start dot on the smallest phone (Major 1-2).
2. Strengthen the toleranceLower assertion and add the base/mid ∈ lines integrity check (3-4).
3. Scale the bob (5). Optionally add number guides validation (6).
4. Update the docs and the plan checkboxes.

## Unresolved questions
- Should `startRadius`/`dotRadius` stay unscaled for lower case on purpose (lenient for kids), including for auto-continue? Decide after QA.
