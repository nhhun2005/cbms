import { Point, validCurtainRegion } from '../selection.geometry';

type Matrix = readonly [number, number, number, number, number, number, number, number, number];

/** Maps normalized image coordinates (Y down) back to the normalized curtain plane. */
export function inverseHomography(corners: readonly Point[]): Matrix | null {
  if (!validCurtainRegion(corners)) return null;
  const [tl, tr, br, bl] = corners;

  // Solve the projective terms using the two edges meeting at the bottom right.
  const dxRight = tr.x - br.x;
  const dxBottom = bl.x - br.x;
  const dyRight = tr.y - br.y;
  const dyBottom = bl.y - br.y;
  const dx = tl.x - tr.x + br.x - bl.x;
  const dy = tl.y - tr.y + br.y - bl.y;
  const edgeDet = dxRight * dyBottom - dxBottom * dyRight;
  const g = (dx * dyBottom - dxBottom * dy) / edgeDet;
  const h = (dxRight * dy - dx * dyRight) / edgeDet;
  // All corners must be in front of the projection’s homogeneous horizon.
  if (Math.min(1 + g, 1 + h, 1 + g + h) <= 1e-6) return null;

  const a = (1 + g) * tr.x - tl.x;
  const b = (1 + h) * bl.x - tl.x;
  const c = tl.x;
  const d = (1 + g) * tr.y - tl.y;
  const e = (1 + h) * bl.y - tl.y;
  const f = tl.y;
  const determinant = a * (e - f * h) - b * (d - f * g) + c * (d * h - e * g);
  if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-9) return null;

  return [
    (e - f * h) / determinant,
    (c * h - b) / determinant,
    (b * f - c * e) / determinant,
    (f * g - d) / determinant,
    (a - c * g) / determinant,
    (c * d - a * f) / determinant,
    (d * h - e * g) / determinant,
    (b * g - a * h) / determinant,
    (a * e - b * d) / determinant,
  ];
}
