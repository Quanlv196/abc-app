/**
 * Writing lines behind a glyph, in trace-box units (tracing.json):
 * - `guides` (upper case, numbers): dashed top/mid/bottom + solid base, as in a print book.
 * - `guidesLower` (lower case, Tập viết lớp 1): the 9 lines of squared paper, thin and dashed,
 *   with base and mid solid and bolder (pink, as in the content's preview-strokes.png).
 * Skia subtree: only load through `tracing-canvas-host`.
 */
import { DashPathEffect, Line, vec } from '@shopify/react-native-skia';

import { getTracing } from '@/content/content-loader';
import type { GuideSetKey } from '@/content/content-types';
import { colors } from '@/design-system/tokens';

import { TRACE_BOX } from '../trace-types';

const { guides, guidesLower, style } = getTracing();
const PRINT_DASHED = [guides.top, guides.mid, guides.bottom];
const WIDTH = { minor: 0.4, dashed: 0.5, main: 0.7 };

function DashedLine({ y, width }: { y: number; width: number }) {
  return (
    <Line p1={vec(0, y)} p2={vec(TRACE_BOX, y)} color={style.guideLines.color} strokeWidth={width}>
      <DashPathEffect intervals={style.guideLines.dash} />
    </Line>
  );
}

function SolidLine({ y, color }: { y: number; color: string }) {
  return <Line p1={vec(0, y)} p2={vec(TRACE_BOX, y)} color={color} strokeWidth={WIDTH.main} />;
}

function LowerCaseLines() {
  const isMain = (y: number) => y === guidesLower.base || y === guidesLower.mid;
  return (
    <>
      {guidesLower.lines.map((y) =>
        isMain(y) ? <SolidLine key={y} y={y} color={colors.guideMainLine} /> : <DashedLine key={y} y={y} width={WIDTH.minor} />,
      )}
    </>
  );
}

function PrintLines() {
  return (
    <>
      {PRINT_DASHED.map((y) => (
        <DashedLine key={y} y={y} width={WIDTH.dashed} />
      ))}
      <SolidLine y={guides.base} color={style.guideLines.color} />
    </>
  );
}

export function GuideLines({ set }: { set: GuideSetKey }) {
  return set === 'guidesLower' ? <LowerCaseLines /> : <PrintLines />;
}
