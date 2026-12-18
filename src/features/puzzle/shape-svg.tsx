/**
 * One shape stretched to `width`×`height` px and turned `rotation` degrees around its centre:
 * a piece of "Ghép hình", filled, or the dashed outline of its slot. `unitPath` fills the
 * 100×100 box on both axes, so x scales by width/100 and y by height/100. The stroke keeps
 * its px width whatever the stretch, and a few px of margin keep it from being cut.
 */
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { getShape } from '@/content/content-loader';

const UNIT = 100;
/** Room for half a stroke outside the shape, px. */
const STROKE_ROOM = 4;

export interface ShapeOutline {
  color: string;
  width: number;
  dash?: number[];
}

export interface ShapeSvgProps {
  shapeId: string;
  width: number;
  height: number;
  rotation: number;
  fill: string;
  fillOpacity?: number;
  stroke?: ShapeOutline;
}

export function ShapeSvg({ shapeId, width, height, rotation, fill, fillOpacity = 1, stroke }: ShapeSvgProps) {
  const path = getShape(shapeId)?.geometry.unitPath;
  if (!path || width <= 0 || height <= 0) return null;
  // The margin in picture units differs per axis, since the shape is stretched.
  const roomX = (STROKE_ROOM * UNIT) / width;
  const roomY = (STROKE_ROOM * UNIT) / height;
  return (
    <View style={{ width, height, transform: [{ rotate: `${rotation}deg` }] }}>
      <Svg
        width={width + STROKE_ROOM * 2}
        height={height + STROKE_ROOM * 2}
        viewBox={`${-roomX} ${-roomY} ${UNIT + roomX * 2} ${UNIT + roomY * 2}`}
        preserveAspectRatio="none"
        style={{ position: 'absolute', left: -STROKE_ROOM, top: -STROKE_ROOM }}
      >
        <Path
          d={path}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke?.color ?? 'none'}
          strokeWidth={stroke?.width ?? 0}
          strokeDasharray={stroke?.dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </Svg>
    </View>
  );
}
