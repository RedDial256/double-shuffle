import { Canvas } from '@shopify/react-native-skia';

import { colors, iconSize } from '../../theme';

import { CanvasIcon } from './CanvasIcon';
import type { IconProps } from './iconProps';

/**
 * A pixel icon from `iconPaths`, drawn with Skia in its own small canvas so
 * it sits in a React Native layout beside text (D-38). It is decorative:
 * the control or text it belongs to carries the accessible name. The web
 * build draws it as SVG instead (`Icon.web.tsx`).
 */
export const Icon = ({
  name,
  size = 'md',
  color = colors.text.primary,
}: IconProps) => {
  const side = iconSize[size];
  return (
    <Canvas
      style={{ width: side, height: side }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <CanvasIcon name={name} x={0} y={0} size={side} color={color} />
    </Canvas>
  );
};
