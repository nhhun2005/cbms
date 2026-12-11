export interface Point {
  x: number;
  y: number;
}
export interface ImageBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The visible image rectangle for object-fit: contain, in viewport pixels. */
export function containedImageBounds(
  container: ImageBounds,
  imageWidth: number,
  imageHeight: number,
): ImageBounds {
  if (container.width <= 0 || container.height <= 0 || imageWidth <= 0 || imageHeight <= 0) {
    return { left: container.left, top: container.top, width: 0, height: 0 };
  }
  const scale = Math.min(container.width / imageWidth, container.height / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    left: container.left + (container.width - width) / 2,
    top: container.top + (container.height - height) / 2,
    width,
    height,
  };
}

/** Normalized coordinates survive resizing and retain the original image reference. */
export function normalizedPoint(
  clientX: number,
  clientY: number,
  bounds: ImageBounds,
  clamp = false,
): Point | null {
  if (bounds.width <= 0 || bounds.height <= 0) return null;
  const x = (clientX - bounds.left) / bounds.width;
  const y = (clientY - bounds.top) / bounds.height;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (!clamp && (x < 0 || x > 1 || y < 0 || y > 1)) return null;
  return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
}

export function validQuadrilateral(points: readonly Point[]): boolean {
  if (
    points.length !== 4 ||
    points.some(
      (p) =>
        !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1,
    )
  )
    return false;
  const cross = points.map((a, i) => {
    const b = points[(i + 1) % 4];
    const c = points[(i + 2) % 4];
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
  });
  if (!cross.every((v) => v > 1e-6) && !cross.every((v) => v < -1e-6)) return false;
  const area =
    Math.abs(
      points.reduce((sum, p, i) => {
        const q = points[(i + 1) % 4];
        return sum + p.x * q.y - q.x * p.y;
      }, 0),
    ) / 2;
  return area >= 0.001;
}

/** Top-left, top-right, bottom-right, bottom-left in image coordinates. */
export function validCurtainRegion(points: readonly Point[]): boolean {
  if (!validQuadrilateral(points)) return false;
  const [tl, tr, br, bl] = points;
  const clockwise = (tr.x - tl.x) * (br.y - tl.y) - (tr.y - tl.y) * (br.x - tl.x) > 0;
  return clockwise && tl.x < tr.x && bl.x < br.x && tl.y < bl.y && tr.y < br.y;
}

export function imageFileError(file: Pick<File, 'type' | 'size'>): string | null {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    return 'Vui lòng chọn ảnh JPG, PNG hoặc WebP.';
  if (file.size === 0) return 'Tệp ảnh trống. Vui lòng chọn ảnh khác.';
  if (file.size > 10 * 1024 * 1024) return 'Ảnh vượt quá 10 MB. Vui lòng chọn ảnh nhỏ hơn.';
  return null;
}
