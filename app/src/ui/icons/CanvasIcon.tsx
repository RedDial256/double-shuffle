import { useMemo } from 'react';

import { Group, Path, Skia } from '@shopify/react-native-skia';

import { ICON_GRID_SIZE, type IconName, iconPaths } from './paths';

/**
 * An icon inside a Skia canvas, such as the board, or the small canvas of
 * `Icon`. `size` is in the canvas's own units; the icon's top left corner is
 * at (`x`, `y`).
 */
export const CanvasIcon = ({
  name,
  x,
  y,
  size,
  color,
}: {
  name: IconName;
  x: number;
  y: number;
  size: number;
  color: string;
}) => {
  const paths = useMemo(
    () =>
      iconPaths[name].flatMap((pathData) => {
        const path = Skia.Path.MakeFromSVGString(pathData);
        return path ? [path] : [];
      }),
    [name]
  );
  const scale = size / ICON_GRID_SIZE;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale }]}>
      {paths.map((path, pathIndex) => (
        <Path key={pathIndex} path={path} color={color} />
      ))}
    </Group>
  );
};
