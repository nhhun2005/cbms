import { describe, expect, it } from 'vitest';
import { inverseHomography } from './perspective.geometry';
import { Point } from '../selection.geometry';

const square: Point[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

function expectMapping(corners: Point[], image: Point, source: Point): void {
  const [a, b, c, d, e, f, g, h, i] = inverseHomography(corners)!;
  const w = g * image.x + h * image.y + i;
  expect(w).toBeGreaterThan(0);
  expect((a * image.x + b * image.y + c) / w).toBeCloseTo(source.x, 9);
  expect((d * image.x + e * image.y + f) / w).toBeCloseTo(source.y, 9);
}

describe('inverseHomography', () => {
  it('maps a rectangular image selection', () => {
    const rectangle = square.map(({ x, y }) => ({ x: 0.2 + 0.6 * x, y: 0.1 + 0.75 * y }));
    expectMapping(rectangle, { x: 0.35, y: 0.475 }, { x: 0.25, y: 0.5 });
  });

  it('maps the corners and interior of a projectively distorted selection', () => {
    // Independent forward map with varying homogeneous scale.
    const project = ({ x, y }: Point): Point => ({
      x: (0.7 * x + 0.15 * y + 0.1) / (1 + 0.4 * x + 0.2 * y),
      y: (0.05 * x + 0.7 * y + 0.1) / (1 + 0.4 * x + 0.2 * y),
    });
    const corners = square.map(project);
    for (const point of [...square, { x: 0.5, y: 0.5 }, { x: 0.25, y: 0.7 }]) {
      expectMapping(corners, project(point), point);
    }
  });

  it('rejects incomplete, reversed and degenerate selections', () => {
    expect(inverseHomography(square.slice(0, 3))).toBeNull();
    expect(inverseHomography([...square].reverse())).toBeNull();
    expect(inverseHomography(square.map(({ x, y }) => ({ x, y: y * 1e-9 })))).toBeNull();
  });
});
