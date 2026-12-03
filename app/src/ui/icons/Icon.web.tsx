import { colors, iconSize } from '../../theme';

import type { IconProps } from './iconProps';
import { ICON_GRID_SIZE, iconPaths } from './paths';

/** Never shrinks in a row, and lets touches through to its button. */
const svgStyle = { flexShrink: 0, pointerEvents: 'none' } as const;

/**
 * The web build of `Icon`: the same paths as inline SVG. On the web every
 * Skia canvas holds a WebGL context and browsers keep only about sixteen, so
 * a screen full of icon canvases would lose some of them.
 */
export const Icon = ({
  name,
  size = 'md',
  color = colors.text.primary,
}: IconProps) => {
  const side = iconSize[size];
  return (
    <svg
      width={side}
      height={side}
      viewBox={`0 0 ${ICON_GRID_SIZE} ${ICON_GRID_SIZE}`}
      fill={color}
      aria-hidden
      // Keeps the pixels crisp when the browser scales the drawing.
      shapeRendering="crispEdges"
      style={svgStyle}>
      {iconPaths[name].map((pathData) => (
        <path key={pathData} d={pathData} />
      ))}
    </svg>
  );
};
