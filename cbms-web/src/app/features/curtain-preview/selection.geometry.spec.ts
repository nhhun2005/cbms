import { describe, expect, it } from 'vitest';
import {
  containedImageBounds,
  imageFileError,
  normalizedPoint,
  validQuadrilateral,
  validCurtainRegion,
} from './selection.geometry';

describe('room image geometry', () => {
  it('excludes letterbox bars and maps the original image consistently after resizing', () => {
    const wide = containedImageBounds({ left: 10, top: 20, width: 800, height: 600 }, 1600, 800);
    expect(wide).toEqual({ left: 10, top: 120, width: 800, height: 400 });
    expect(normalizedPoint(10, 30, wide)).toBeNull();
    expect(normalizedPoint(210, 220, wide)).toEqual({ x: 0.25, y: 0.25 });
    const small = containedImageBounds({ left: 0, top: 0, width: 400, height: 400 }, 1600, 800);
    expect(normalizedPoint(100, 150, small)).toEqual({ x: 0.25, y: 0.25 });
  });
  it('supports portrait images and clamps dragged handles to visible edges', () => {
    const bounds = containedImageBounds({ left: 0, top: 0, width: 600, height: 400 }, 400, 800);
    expect(bounds).toEqual({ left: 200, top: 0, width: 200, height: 400 });
    expect(normalizedPoint(0, 600, bounds, true)).toEqual({ x: 0, y: 1 });
    expect(normalizedPoint(0, 0, { left: 0, top: 0, width: 0, height: 0 })).toBeNull();
  });
  it('accepts convex quadrilaterals in both directions', () => {
    const square = [
      { x: 0.1, y: 0.1 },
      { x: 0.9, y: 0.15 },
      { x: 0.8, y: 0.9 },
      { x: 0.1, y: 0.8 },
    ];
    expect(validQuadrilateral(square)).toBe(true);
    expect(validQuadrilateral([...square].reverse())).toBe(true);
  });
  it('requires the semantic order for curtain regions', () => {
    const angled = [
      { x: 0.15, y: 0.2 },
      { x: 0.75, y: 0.1 },
      { x: 0.9, y: 0.85 },
      { x: 0.2, y: 0.65 },
    ];
    expect(validCurtainRegion(angled)).toBe(true);
    expect(validCurtainRegion([...angled].reverse())).toBe(false);
    expect(validCurtainRegion([...angled.slice(1), angled[0]])).toBe(false);
  });
  it('rejects crossed, concave, collinear, duplicate, tiny and out of image regions', () => {
    const a = { x: 0, y: 0 },
      b = { x: 1, y: 0 },
      c = { x: 1, y: 1 },
      d = { x: 0, y: 1 };
    expect(validQuadrilateral([a, c, b, d])).toBe(false);
    expect(validQuadrilateral([a, b, { x: 0.3, y: 0.2 }, d])).toBe(false);
    expect(validQuadrilateral([a, a, c, d])).toBe(false);
    expect(validQuadrilateral([a, b, { x: 0.5, y: 0 }, d])).toBe(false);
    expect(
      validQuadrilateral([a, { x: 0.01, y: 0 }, { x: 0.01, y: 0.01 }, { x: 0, y: 0.01 }]),
    ).toBe(false);
    expect(validQuadrilateral([{ x: -1, y: 0 }, b, c, d])).toBe(false);
    expect(validQuadrilateral([a, b, c])).toBe(false);
    expect(validQuadrilateral([{ x: NaN, y: 0 }, b, c, d])).toBe(false);
  });
  it('validates photo type, nonempty files and size', () => {
    expect(imageFileError({ type: 'image/jpeg', size: 100 })).toBeNull();
    expect(imageFileError({ type: 'image/svg+xml', size: 100 })).toBeTruthy();
    expect(imageFileError({ type: 'image/png', size: 0 })).toBeTruthy();
    expect(imageFileError({ type: 'image/webp', size: 11 * 1024 * 1024 })).toBeTruthy();
  });
});
