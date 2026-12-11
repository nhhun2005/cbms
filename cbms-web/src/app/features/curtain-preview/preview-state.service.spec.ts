import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_TRANSFORM, PreviewState } from './preview-state.service';

describe('PreviewState', () => {
  afterEach(() => vi.restoreAllMocks());

  it('releases only the owned photo, clears the selection, and restores the default transform', () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const state = new PreviewState();
    const photo = new File(['photo'], 'photo.png', { type: 'image/png' });
    state.setImage(photo, 'blob:first', 800, 600);
    state.corners.set([{ x: 0, y: 0 }]);
    state.transform.set({ ...DEFAULT_TRANSFORM, scaleX: 1.25 });
    state.materialId.set('cotton-olive');
    state.status.set('READY');

    state.setImage(photo, 'blob:second', 400, 300);
    expect(revoke.mock.calls).toEqual([['blob:first']]);
    expect(state.corners()).toEqual([]);
    expect(state.transform()).toEqual(DEFAULT_TRANSFORM);
    expect(state.materialId()).toBeNull();
    expect(state.status()).toBe('SELECTING_REGION');

    state.reset();
    state.reset();
    expect(state.image()).toBeNull();
    expect(state.status()).toBe('IDLE');
    expect(revoke.mock.calls).toEqual([['blob:first'], ['blob:second']]);
  });
});
