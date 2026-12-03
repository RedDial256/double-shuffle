import { beforeAll, describe, expect, it } from '@jest/globals';
// CanvasKit is the WebAssembly build of Skia that react-native-skia draws
// with on the web, so it parses path data the way the app does.
import CanvasKitInit, { type CanvasKit } from 'canvaskit-wasm';

import { ICON_GRID_SIZE, type IconName, iconPaths } from '../paths';

let canvasKit: CanvasKit;

beforeAll(async () => {
  canvasKit = await CanvasKitInit();
});

const iconNames = Object.keys(iconPaths) as IconName[];

describe('iconPaths', () => {
  it.each(iconNames)('%s parses and fits the 24 × 24 grid', (name) => {
    const pathData = iconPaths[name];
    expect(pathData.length).toBeGreaterThan(0);
    for (const data of pathData) {
      const path = canvasKit.Path.MakeFromSVGString(data);
      expect(path).not.toBeNull();
      const [left, top, right, bottom] = path!.computeTightBounds();
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(ICON_GRID_SIZE);
      expect(bottom).toBeLessThanOrEqual(ICON_GRID_SIZE);
      path!.delete();
    }
  });

  it('lands every point on a whole grid pixel, so icons stay sharp', () => {
    for (const name of iconNames) {
      for (const data of iconPaths[name]) {
        const numbers = data.match(/-?\d+(\.\d+)?/g) ?? [];
        expect(numbers.every((value) => Number.isInteger(Number(value)))).toBe(
          true
        );
      }
    }
  });
});
