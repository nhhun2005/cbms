import { FABRIC_FILES } from './fabric-files.generated';

export const PREVIEW_FABRICS = FABRIC_FILES.map((file) => ({
  id: file.slice(0, file.lastIndexOf('.')),
  textureUrl: 'assets/material/' + encodeURIComponent(file),
  color: '#bcb6ac',
  roughness: 0.94,
  weaveStrength: 0.012,
}));

export type PreviewFabric = (typeof PREVIEW_FABRICS)[number];
export type PreviewFabricId = PreviewFabric['id'];
