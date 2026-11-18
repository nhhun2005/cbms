import {
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { PreviewState } from './preview-state.service';
import {
  containedImageBounds,
  imageFileError,
  normalizedPoint,
  validQuadrilateral,
} from './selection.geometry';

@Component({
  selector: 'app-curtain-preview-page',
  templateUrl: './curtain-preview.page.html',
  styleUrl: './curtain-preview.page.css',
})
export class CurtainPreviewPage implements OnDestroy {
  readonly state = inject(PreviewState);
  readonly error = signal('');
  readonly loading = signal(false);
  readonly confirmed = signal(false);
  readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  readonly valid = computed(() => validQuadrilateral(this.state.corners()));
  readonly polygon = computed(() =>
    this.state
      .corners()
      .map((p) => `${p.x * this.state.dimensions().width},${p.y * this.state.dimensions().height}`)
      .join(' '),
  );
  readonly viewBox = computed(
    () => `0 0 ${this.state.dimensions().width} ${this.state.dimensions().height}`,
  );
  readonly stageSize = signal({ width: 1, height: 1 });
  readonly handleRadius = computed(() => {
    const dimensions = this.state.dimensions();
    const stage = this.stageSize();
    const scale = Math.min(stage.width / dimensions.width, stage.height / dimensions.height);
    return scale > 0 ? 22 / scale : 22;
  });
  private drag: { index: number; pointerId: number } | null = null;
  private loadVersion = 0;
  private pendingUrl: string | null = null;

  constructor() {
    effect((onCleanup) => {
      const stage = this.stage()?.nativeElement;
      if (!stage) return;
      const update = () =>
        this.stageSize.set({ width: stage.clientWidth, height: stage.clientHeight });
      update();
      const observer = new ResizeObserver(update);
      observer.observe(stage);
      onCleanup(() => observer.disconnect());
    });
  }

  async upload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const validation = imageFileError(file);
    if (validation) {
      this.error.set(validation);
      return;
    }
    const version = ++this.loadVersion;
    this.loading.set(true);
    this.error.set('');
    const url = URL.createObjectURL(file);
    this.pendingUrl = url;
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
      if (version !== this.loadVersion) {
        URL.revokeObjectURL(url);
        return;
      }
      if (
        !image.naturalWidth ||
        !image.naturalHeight ||
        image.naturalWidth * image.naturalHeight > 40_000_000
      ) {
        throw new Error('image dimensions');
      }
      this.state.setImage(file, url, image.naturalWidth, image.naturalHeight);
      this.pendingUrl = null;
      this.confirmed.set(false);
    } catch {
      URL.revokeObjectURL(url);
      if (version === this.loadVersion)
        this.error.set('Không thể đọc ảnh hoặc ảnh lớn hơn 40 megapixel. Vui lòng chọn ảnh khác.');
    } finally {
      if (version === this.loadVersion) {
        this.loading.set(false);
        this.pendingUrl = null;
      }
    }
  }

  pointerDown(event: PointerEvent, index?: number): void {
    if (event.button !== 0 || this.loading() || this.confirmed() || !event.isPrimary) return;
    const bounds = this.bounds();
    if (!bounds) return;
    const point = normalizedPoint(event.clientX, event.clientY, bounds);
    if (!point) return;
    if (index === undefined) {
      if (this.state.corners().length >= 4) return;
      index = this.state.corners().length;
      this.state.corners.update((points) => [...points, point]);
    }
    event.preventDefault();
    event.stopPropagation();
    this.drag = { index, pointerId: event.pointerId };
    this.stage()?.nativeElement.setPointerCapture(event.pointerId);
  }

  pointerMove(event: PointerEvent): void {
    if (!this.drag || this.drag.pointerId !== event.pointerId) return;
    const bounds = this.bounds();
    if (!bounds) return;
    const point = normalizedPoint(event.clientX, event.clientY, bounds, true);
    if (point)
      this.state.corners.update((points) =>
        points.map((p, i) => (i === this.drag?.index ? point : p)),
      );
  }

  pointerUp(event: PointerEvent): void {
    if (this.drag?.pointerId !== event.pointerId) return;
    this.drag = null;
    const stage = this.stage()?.nativeElement;
    if (stage?.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
  }

  moveCorner(event: KeyboardEvent, index: number): void {
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const direction = delta[event.key];
    const bounds = this.bounds();
    if (!direction || !bounds || this.confirmed()) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    this.state.corners.update((points) =>
      points.map((p, i) =>
        i !== index
          ? p
          : {
              x: Math.max(0, Math.min(1, p.x + (direction[0] * step) / bounds.width)),
              y: Math.max(0, Math.min(1, p.y + (direction[1] * step) / bounds.height)),
            },
      ),
    );
  }

  resetCorners(): void {
    this.state.corners.set([]);
    this.confirmed.set(false);
  }
  confirmSelection(): void {
    if (this.valid()) this.confirmed.set(true);
  }
  ngOnDestroy(): void {
    ++this.loadVersion;
    if (this.pendingUrl) URL.revokeObjectURL(this.pendingUrl);
  }

  private bounds() {
    const rect = this.stage()?.nativeElement.getBoundingClientRect();
    if (!rect) return null;
    return containedImageBounds(
      rect,
      this.state.dimensions().width,
      this.state.dimensions().height,
    );
  }
}
