import { Injectable, signal } from '@angular/core';
import { Point, validQuadrilateral } from './selection.geometry';

export interface PreviewSelection {
  image: Blob;
  imageWidth: number;
  imageHeight: number;
  corners: readonly Point[];
  materialId: string | null;
}

/** Memory only: room photos and selections are never persisted or sent without an API. */
@Injectable({ providedIn: 'root' })
export class PreviewState {
  readonly imageUrl = signal<string | null>(null);
  readonly image = signal<File | null>(null);
  readonly dimensions = signal({ width: 0, height: 0 });
  readonly corners = signal<Point[]>([]);
  readonly materialId = signal<string | null>(null);

  setImage(file: File, url: string, width: number, height: number): void {
    this.reset();
    this.image.set(file);
    this.imageUrl.set(url);
    this.dimensions.set({ width, height });
  }

  reset(): void {
    const url = this.imageUrl();
    if (url) URL.revokeObjectURL(url);
    this.imageUrl.set(null);
    this.image.set(null);
    this.dimensions.set({ width: 0, height: 0 });
    this.corners.set([]);
    this.materialId.set(null);
  }

  selection(): PreviewSelection | null {
    const image = this.image();
    if (!image || !validQuadrilateral(this.corners())) return null;
    return {
      image,
      imageWidth: this.dimensions().width,
      imageHeight: this.dimensions().height,
      corners: this.corners().map((p) => ({ ...p })),
      materialId: this.materialId(),
    };
  }
}
