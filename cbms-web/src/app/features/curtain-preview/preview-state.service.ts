import { Injectable, signal } from '@angular/core';
import type { PreviewFabricId } from './preview-fabrics';
import { Point, validCurtainRegion } from './selection.geometry';

export interface PreviewSelection {
  image: Blob;
  imageWidth: number;
  imageHeight: number;
  corners: readonly Point[];
  materialId: string | null;
}

export interface CurtainTransform {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
}

export const DEFAULT_TRANSFORM: Readonly<CurtainTransform> = {
  offsetX: 0,
  offsetY: 0,
  scaleX: 1,
  scaleY: 1,
};

export type PreviewStatus =
  | 'IDLE'
  | 'IMAGE_LOADING'
  | 'SELECTING_REGION'
  | 'MODEL_LOADING'
  | 'READY'
  | 'IMAGE_ERROR'
  | 'MODEL_ERROR'
  | 'RENDER_ERROR';

/** Room photos and selections live only in browser memory. */
@Injectable({ providedIn: 'root' })
export class PreviewState {
  readonly imageUrl = signal<string | null>(null);
  readonly image = signal<File | null>(null);
  readonly dimensions = signal({ width: 0, height: 0 });
  readonly corners = signal<Point[]>([]);
  readonly materialId = signal<PreviewFabricId | null>(null);
  readonly status = signal<PreviewStatus>('IDLE');
  readonly transform = signal<CurtainTransform>(DEFAULT_TRANSFORM);

  setImage(file: File, url: string, width: number, height: number): void {
    this.reset();
    this.image.set(file);
    this.imageUrl.set(url);
    this.dimensions.set({ width, height });
    this.status.set('SELECTING_REGION');
  }

  reset(): void {
    const url = this.imageUrl();
    if (url) URL.revokeObjectURL(url);
    this.imageUrl.set(null);
    this.image.set(null);
    this.dimensions.set({ width: 0, height: 0 });
    this.corners.set([]);
    this.materialId.set(null);
    this.transform.set(DEFAULT_TRANSFORM);
    this.status.set('IDLE');
  }

  selection(): PreviewSelection | null {
    const image = this.image();
    if (!image || !validCurtainRegion(this.corners())) return null;
    return {
      image,
      imageWidth: this.dimensions().width,
      imageHeight: this.dimensions().height,
      corners: this.corners().map((p) => ({ ...p })),
      materialId: this.materialId(),
    };
  }
}
