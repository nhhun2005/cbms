import { Box3, Group, Material, Mesh, Object3D, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function loadCurtainModel(signal: AbortSignal): Promise<Group> {
  const url = new URL('models/curtain-default.glb', document.baseURI);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Curtain model request failed');

  const model = (
    await new GLTFLoader().parseAsync(await response.arrayBuffer(), new URL('.', url).href)
  ).scene;
  try {
    signal.throwIfAborted();
    const bounds = new Box3().setFromObject(model);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    if (size.x <= 0 || size.y <= 0 || ![size.x, size.y, size.z].every(Number.isFinite)) {
      throw new Error('Curtain model has invalid bounds');
    }
    const projection = new Group();
    model.position.sub(center);
    projection.add(model);
    // Fill the source plane while preserving the relative depth of the folds.
    projection.scale.set(2 / size.x, 2 / size.y, 2 / Math.max(size.x, size.y));
    return projection;
  } catch (error) {
    disposeCurtainModel(model);
    throw error;
  }
}

export function disposeCurtainModel(model: Object3D): void {
  const geometries = new Set<Mesh['geometry']>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value);
      }
    }
  });
  const images = new Set<ImageBitmap>();
  for (const texture of textures) {
    if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) {
      images.add(texture.image);
    }
    texture.dispose();
  }
  for (const image of images) image.close();
  for (const material of materials) material.dispose();
  for (const geometry of geometries) geometry.dispose();
}
