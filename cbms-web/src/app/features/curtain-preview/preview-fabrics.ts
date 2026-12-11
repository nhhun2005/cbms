export interface PreviewFabric {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly roughness: number;
  readonly weaveStrength: number;
}

export const PREVIEW_FABRICS = [
  {
    id: 'linen-natural',
    name: 'Linen tự nhiên',
    color: '#ba9e7e',
    roughness: 0.93,
    weaveStrength: 0,
  },
  {
    id: 'cotton-olive',
    name: 'Cotton xanh ô liu',
    color: '#788447',
    roughness: 0.85,
    weaveStrength: 0.035,
  },
  {
    id: 'velvet-navy',
    name: 'Nhung xanh đêm',
    color: '#354a6a',
    roughness: 0.97,
    weaveStrength: 0,
  },
] as const satisfies readonly PreviewFabric[];

export type PreviewFabricId = (typeof PREVIEW_FABRICS)[number]['id'];
