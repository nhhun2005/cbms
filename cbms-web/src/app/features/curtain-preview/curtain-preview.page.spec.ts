import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURTAIN_RENDERER, CurtainPreviewPage } from './curtain-preview.page';

const renderer = {
  loadModel: vi.fn<(signal: AbortSignal) => Promise<void>>(),
  render: vi.fn(),
  resize: vi.fn(),
  dispose: vi.fn(),
};

function deferred() {
  let resolve = () => {};
  const promise = new Promise<void>((complete) => {
    resolve = complete;
  });
  return { promise, resolve };
}

const corners = [
  { x: 0.15, y: 0.2 },
  { x: 0.8, y: 0.1 },
  { x: 0.8, y: 0.85 },
  { x: 0.2, y: 0.65 },
];

describe('CurtainPreviewPage', () => {
  let fixture: ComponentFixture<CurtainPreviewPage>;
  let page: CurtainPreviewPage;

  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    vi.clearAllMocks();
    renderer.loadModel.mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: CURTAIN_RENDERER,
          useValue: async () =>
            class {
              loadModel = renderer.loadModel;
              render = renderer.render;
              resize = renderer.resize;
              dispose = renderer.dispose;
            },
        },
      ],
    });
    fixture = TestBed.createComponent(CurtainPreviewPage);
    page = fixture.componentInstance;
    page.state.setImage(new File(['photo'], 'room.png'), 'blob:room', 800, 600);
    page.state.corners.set(corners);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('allows a keyboard user to start with four valid corners without pointer input', () => {
    page.state.corners.set([]);
    fixture.detectChanges();
    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    const setup = buttons.find((button) => button.textContent?.trim() === 'Đặt vùng mẫu');
    const confirm = buttons.find((button) => button.textContent?.trim() === 'Xác nhận vùng chọn');
    expect(confirm?.disabled).toBe(true);

    setup?.click();
    fixture.detectChanges();

    expect(page.state.corners()).toHaveLength(4);
    expect(confirm?.disabled).toBe(false);
  });

  it('hides the overlay while loading, allows retry and reuses the model after editing', async () => {
    renderer.loadModel.mockRejectedValueOnce(new Error('404'));
    const first = page.confirmSelection();
    expect(page.status()).toBe('MODEL_LOADING');
    expect(renderer.render).not.toHaveBeenCalled();
    await first;
    expect(page.status()).toBe('MODEL_ERROR');
    expect(renderer.dispose).toHaveBeenCalledTimes(1);

    await page.confirmSelection();
    fixture.detectChanges();
    expect(page.status()).toBe('READY');
    const width = fixture.nativeElement.querySelector('input[type="range"]') as HTMLInputElement;
    width.value = '125';
    width.dispatchEvent(new Event('input'));
    expect(page.state.transform().scaleX).toBe(1.25);

    page.editSelection();
    page.state.corners.set(corners.map(({ x, y }) => ({ x, y: y + 0.01 })));
    await page.confirmSelection();
    expect(renderer.loadModel).toHaveBeenCalledTimes(2);
    expect(renderer.render).toHaveBeenLastCalledWith(
      page.matrix(),
      expect.objectContaining({ scaleX: 1.25 }),
      expect.objectContaining({ id: 'HP35-1' }),
    );
  });

  it('filters fabric codes without changing the active fabric', async () => {
    await page.confirmSelection();
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input[type=search]');
    for (const [query, count] of [
      ['  hp35-7 ', 1],
      ['unknown', 0],
      ['', page.fabrics.length],
    ] as const) {
      input.value = query;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('.fabric-option')).toHaveLength(count);
      expect(page.selectedFabric().id).toBe('HP35-1');
    }
  });

  it('adjusts the live projection without accepting crossed corners or reloading', async () => {
    await page.confirmSelection();
    fixture.detectChanges();
    const stage = page.stage()!.nativeElement;
    page.stageSize.set({ width: 800, height: 600 });
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 600));
    stage.setPointerCapture = vi.fn();
    const handle = stage.querySelector('g')!;
    handle.dispatchEvent(
      new PointerEvent('pointerdown', {
        isPrimary: true,
        pointerId: 1,
        clientX: 120,
        clientY: 120,
      }),
    );
    stage.dispatchEvent(
      new PointerEvent('pointermove', { pointerId: 1, clientX: 790, clientY: 590 }),
    );
    expect(page.state.corners()).toEqual(corners);
    stage.dispatchEvent(
      new PointerEvent('pointermove', { pointerId: 1, clientX: 160, clientY: 120 }),
    );
    expect(page.state.corners()[0].x).toBe(0.2);
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(page.state.corners()[0].x).toBeCloseTo(161 / 800, 6);
    fixture.detectChanges();
    await vi.waitFor(() =>
      expect(renderer.render).toHaveBeenLastCalledWith(
        page.matrix(),
        page.state.transform(),
        page.selectedFabric(),
      ),
    );
    expect(page.status()).toBe('READY');
    expect(renderer.loadModel).toHaveBeenCalledOnce();
  });

  it('applies the fabric photo from the picker', async () => {
    await page.confirmSelection();
    fixture.detectChanges();
    page.stageSize.set({ width: 800, height: 600 });
    fixture.nativeElement.querySelector('input[value="HP35-7"]').click();
    fixture.detectChanges();
    await vi.waitFor(() => {
      expect(renderer.render).toHaveBeenLastCalledWith(
        page.matrix(),
        page.state.transform(),
        expect.objectContaining({ textureUrl: 'assets/material/HP35-7.jpg' }),
      );
    });
  });

  it('changes fabric on the current preview and reapplies it after editing the region', async () => {
    await page.confirmSelection();
    fixture.detectChanges();
    page.stageSize.set({ width: 800, height: 600 });

    const secondFabric = fixture.nativeElement.querySelector(
      'input[name="preview-fabric"][value="HP35-2"]',
    ) as HTMLInputElement;
    expect(secondFabric).not.toBeNull();
    secondFabric.click();
    fixture.detectChanges();

    expect(page.state.selection()?.materialId).toBe('HP35-2');
    await vi.waitFor(() => {
      expect(renderer.render).toHaveBeenLastCalledWith(
        page.matrix(),
        page.state.transform(),
        expect.objectContaining({ id: 'HP35-2' }),
      );
    });
    expect(page.state.corners()).toEqual(corners);
    page.editSelection();
    await page.confirmSelection();
    expect(renderer.loadModel).toHaveBeenCalledOnce();
    expect(renderer.render).toHaveBeenLastCalledWith(
      page.matrix(),
      page.state.transform(),
      expect.objectContaining({ id: 'HP35-2' }),
    );
  });

  it('disposes the renderer and preserves selection when the WebGL context is lost', async () => {
    await page.confirmSelection();
    const canvas = fixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    expect(page.status()).toBe('RENDER_ERROR');
    expect(page.state.corners()).toEqual(corners);
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(canvas.isConnected).toBe(false);

    await page.confirmSelection();
    expect(page.status()).toBe('READY');
  });

  it('aborts model loading and releases the photo on route teardown', async () => {
    const pending = deferred();
    renderer.loadModel.mockReturnValueOnce(pending.promise);
    const loading = page.confirmSelection();
    await vi.waitFor(() => expect(renderer.loadModel).toHaveBeenCalledOnce());
    fixture.destroy();
    expect(renderer.loadModel.mock.calls[0][0].aborted).toBe(true);
    expect(renderer.dispose).toHaveBeenCalledOnce();
    pending.resolve();
    await loading;
    expect(page.state.imageUrl()).toBeNull();
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it('ignores a previous decode even when it finishes after a replacement photo', async () => {
    const first = deferred();
    const second = deferred();
    const decode = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    vi.stubGlobal(
      'Image',
      class {
        naturalWidth = 480;
        naturalHeight = 640;
        decode = decode;
        removeAttribute() {}
      },
    );
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const upload = (name: string) => {
      const file = new File(['photo'], name, { type: 'image/png' });
      const event = { target: { files: [file], value: name } } as unknown as Event;
      return page.upload(event);
    };

    const oldUpload = upload('old.png');
    const replacement = upload('new.png');
    expect(revoke).toHaveBeenCalledTimes(1);
    second.resolve();
    await replacement;
    first.resolve();
    await oldUpload;
    expect(page.status()).toBe('SELECTING_REGION');
    expect(page.state.image()?.name).toBe('new.png');
    expect(page.state.corners()).toEqual([]);
    expect(revoke).toHaveBeenCalledTimes(2);
  });
});
