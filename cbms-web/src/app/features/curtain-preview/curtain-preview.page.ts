import { DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  InjectionToken,
  Injector,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { PREVIEW_FABRICS } from './preview-fabrics';
import { CurtainTransform, DEFAULT_TRANSFORM, PreviewState } from './preview-state.service';
import type { CurtainRenderer as ThreeCurtainRenderer } from './rendering/curtain-renderer';
import { inverseHomography } from './rendering/perspective.geometry';
import {
  containedImageBounds,
  imageFileError,
  normalizedPoint,
  type Point,
} from './selection.geometry';

type CurtainRenderer = Pick<ThreeCurtainRenderer, 'loadModel' | 'resize' | 'render' | 'dispose'>;
type CurtainRendererConstructor = new (canvas: HTMLCanvasElement) => CurtainRenderer;

export const CURTAIN_RENDERER = new InjectionToken<() => Promise<CurtainRendererConstructor>>(
  'Curtain renderer',
  { factory: () => async () => (await import('./rendering/curtain-renderer')).CurtainRenderer },
);

@Component({
  imports: [DecimalPipe],
  selector: 'app-curtain-preview-page',
  templateUrl: './curtain-preview.page.html',
  styleUrl: './curtain-preview.page.css',
})
export class CurtainPreviewPage implements OnDestroy {
  readonly state = inject(PreviewState);
  readonly error = signal('');
  readonly status = this.state.status.asReadonly();
  readonly editing = computed(() => ['SELECTING_REGION', 'IMAGE_ERROR'].includes(this.status()));
  readonly showHandles = signal(true);
  readonly canAdjust = computed(
    () => this.editing() || (this.status() === 'READY' && this.showHandles()),
  );
  readonly steps = ['Chọn ảnh', 'Chọn vùng treo', 'Xem rèm 3D'];
  readonly activeStep = computed(() => (!this.state.imageUrl() ? 0 : this.editing() ? 1 : 2));
  readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  readonly overlay = viewChild<ElementRef<HTMLElement>>('overlay');
  readonly matrix = computed(() => inverseHomography(this.state.corners()));
  readonly valid = computed(() => this.matrix() !== null);
  readonly polygon = computed(() =>
    this.state
      .corners()
      .map((p) => `${p.x * this.state.dimensions().width},${p.y * this.state.dimensions().height}`)
      .join(' '),
  );
  readonly viewBox = computed(
    () => `0 0 ${this.state.dimensions().width} ${this.state.dimensions().height}`,
  );
  readonly stageSize = signal({ width: 0, height: 0 });
  readonly imageBox = computed(() => {
    const { width, height } = this.state.dimensions();
    return containedImageBounds({ left: 0, top: 0, ...this.stageSize() }, width, height);
  });
  readonly handleRadius = computed(() => {
    const scale = this.imageBox().width / this.state.dimensions().width;
    return scale > 0 ? 22 / scale : 22;
  });
  readonly fabrics = PREVIEW_FABRICS;
  readonly search = signal('');
  readonly filteredFabrics = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.fabrics.filter((fabric) => fabric.id.toLowerCase().includes(query));
  });
  readonly selectedFabric = computed(
    () => this.fabrics.find((fabric) => fabric.id === this.state.materialId()) ?? this.fabrics[0],
  );
  readonly controls = [
    { key: 'scaleX', label: 'Chiều rộng', min: 50, max: 150 },
    { key: 'scaleY', label: 'Chiều cao', min: 50, max: 150 },
    { key: 'offsetX', label: 'Vị trí ngang', min: -50, max: 50 },
    { key: 'offsetY', label: 'Vị trí dọc', min: -50, max: 50 },
  ] as const;
  private drag: { index: number; pointerId: number } | null = null;
  private pendingPhoto: { element: HTMLImageElement; url: string } | null = null;
  private modelRequest: AbortController | null = null;
  private readonly injector = inject(Injector);
  private readonly loadRenderer = inject(CURTAIN_RENDERER);
  private renderer: CurtainRenderer | null = null;
  private canvas: HTMLCanvasElement | null = null;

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

    effect((onCleanup) => {
      if (this.status() !== 'READY') return;
      const matrix = this.matrix();
      const transform = this.state.transform();
      const fabric = this.selectedFabric();
      const size = this.imageBox();
      const renderer = this.renderer;
      if (!renderer || !matrix || !size.width || !size.height) return;
      const frame = requestAnimationFrame(() => {
        if (this.status() !== 'READY' || renderer !== this.renderer) return;
        try {
          renderer.resize(size.width, size.height);
          renderer.render(matrix, transform, fabric);
        } catch {
          this.failRendering('Không thể hiển thị rèm 3D. Vui lòng thử lại.');
        }
      });
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  async upload(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.cancelPhoto();
    this.cancelDrag();
    this.releaseRenderer();
    const validation = imageFileError(file);
    if (validation) {
      this.error.set(validation);
      this.state.status.set('IMAGE_ERROR');
      return;
    }

    this.state.status.set('IMAGE_LOADING');
    this.error.set('');
    try {
      const element = new Image();
      const url = URL.createObjectURL(file);
      const pending = { element, url };
      this.pendingPhoto = pending;
      try {
        element.src = url;
        await element.decode();
        if (this.pendingPhoto !== pending) return;
        if (
          !element.naturalWidth ||
          !element.naturalHeight ||
          element.naturalWidth * element.naturalHeight > 40_000_000
        ) {
          throw new Error('Invalid image dimensions');
        }
      } catch (error) {
        if (this.pendingPhoto !== pending) return;
        throw error;
      }
      this.pendingPhoto = null;
      this.search.set('');
      this.showHandles.set(true);
      this.state.setImage(file, url, element.naturalWidth, element.naturalHeight);
    } catch {
      this.cancelPhoto();
      this.state.status.set('IMAGE_ERROR');
      this.error.set('Không thể đọc ảnh hoặc ảnh lớn hơn 40 megapixel. Vui lòng chọn ảnh khác.');
    }
  }

  pointerDown(event: PointerEvent, index?: number): void {
    if (event.button !== 0 || !this.canAdjust() || !event.isPrimary) return;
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
    if (!this.canAdjust() || !this.drag || this.drag.pointerId !== event.pointerId) return;
    const bounds = this.bounds();
    if (!bounds) return;
    const point = normalizedPoint(event.clientX, event.clientY, bounds, true);
    if (point) this.setCorner(this.drag.index, point);
  }

  private setCorner(index: number, point: Point): void {
    const next = this.state.corners().map((p, i) => (i === index ? point : p));
    // Keep the last valid projection while dragging across an opposite edge.
    if (this.editing() || inverseHomography(next)) this.state.corners.set(next);
  }

  pointerUp(event: PointerEvent): void {
    if (this.drag?.pointerId !== event.pointerId) return;
    this.cancelDrag();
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
    if (!direction || !bounds || !this.canAdjust()) return;
    event.preventDefault();
    const step = event.shiftKey ? 10 : 1;
    const p = this.state.corners()[index];
    this.setCorner(index, {
      x: Math.max(0, Math.min(1, p.x + (direction[0] * step) / bounds.width)),
      y: Math.max(0, Math.min(1, p.y + (direction[1] * step) / bounds.height)),
    });
  }

  useSampleRegion(): void {
    if (!this.editing() || !this.state.imageUrl()) return;
    this.cancelDrag();
    this.state.corners.set([
      { x: 0.25, y: 0.2 },
      { x: 0.75, y: 0.2 },
      { x: 0.75, y: 0.8 },
      { x: 0.25, y: 0.8 },
    ]);
    afterNextRender(
      () => this.stage()?.nativeElement.querySelector<SVGElement>('g[tabindex]')?.focus(),
      { injector: this.injector },
    );
  }

  resetCorners(): void {
    this.editSelection();
    this.state.corners.set([]);
  }

  editSelection(): void {
    this.cancelDrag();
    if (this.modelRequest) this.releaseRenderer();
    this.error.set('');
    this.state.status.set('SELECTING_REGION');
  }

  async confirmSelection(): Promise<void> {
    const matrix = this.matrix();
    const overlay = this.overlay()?.nativeElement;
    if (!matrix || !overlay || this.modelRequest || this.status() === 'IMAGE_LOADING') return;
    this.cancelDrag();
    this.error.set('');
    this.state.status.set('MODEL_LOADING');

    if (!this.renderer) {
      const request = new AbortController();
      this.modelRequest = request;
      try {
        const Renderer = await this.loadRenderer();
        if (request.signal.aborted) return;
        const canvas = document.createElement('canvas');
        this.renderer = new Renderer(canvas);
        this.canvas = canvas;
        canvas.style.cssText = 'display:block;width:100%;height:100%';
        canvas.addEventListener('webglcontextlost', this.contextLost);
        overlay.append(canvas);
      } catch {
        if (!request.signal.aborted) {
          this.failRendering('Không thể khởi tạo xem thử 3D. Trình duyệt cần hỗ trợ WebGL 2.');
        }
        return;
      }

      try {
        await this.renderer.loadModel(request.signal);
      } catch {
        if (!request.signal.aborted) {
          this.releaseRenderer();
          this.state.status.set('MODEL_ERROR');
          this.error.set('Không thể tải mô hình rèm. Vui lòng thử lại.');
        }
        return;
      }
      if (request.signal.aborted) return;
      this.modelRequest = null;
    }

    try {
      const { width, height } = this.imageBox();
      this.renderer.resize(Math.max(1, width), Math.max(1, height));
      this.renderer.render(matrix, this.state.transform(), this.selectedFabric());
      this.state.status.set('READY');
    } catch {
      this.failRendering('Không thể hiển thị rèm 3D. Vui lòng thử lại.');
    }
  }

  updateTransform(key: keyof CurtainTransform, event: Event): void {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.state.transform.update((current) => ({ ...current, [key]: value / 100 }));
  }

  resetTransform(): void {
    this.state.transform.set(DEFAULT_TRANSFORM);
  }

  ngOnDestroy(): void {
    this.cancelPhoto();
    this.releaseRenderer();
    this.state.reset();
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

  private cancelPhoto(): void {
    if (!this.pendingPhoto) return;
    const { url, element } = this.pendingPhoto;
    this.pendingPhoto = null;
    element.removeAttribute('src');
    URL.revokeObjectURL(url);
  }

  private cancelDrag(): void {
    if (!this.drag) return;
    const { pointerId } = this.drag;
    this.drag = null;
    const stage = this.stage()?.nativeElement;
    if (stage?.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
  }

  private readonly contextLost = (event: Event): void => {
    event.preventDefault();
    if (this.editing()) {
      this.releaseRenderer();
      return;
    }
    this.failRendering('Kết nối đồ họa đã bị gián đoạn. Vui lòng thử lại.');
  };

  private failRendering(message: string): void {
    this.releaseRenderer();
    this.state.status.set('RENDER_ERROR');
    this.error.set(message);
  }

  private releaseRenderer(): void {
    this.modelRequest?.abort();
    this.modelRequest = null;
    this.canvas?.removeEventListener('webglcontextlost', this.contextLost);
    this.canvas?.remove();
    this.canvas = null;
    this.renderer?.dispose();
    this.renderer = null;
  }
}
