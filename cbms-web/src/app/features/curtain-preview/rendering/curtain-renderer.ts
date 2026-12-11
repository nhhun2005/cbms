import {
  Camera,
  DataTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix3,
  Mesh,
  MeshStandardMaterial,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { PreviewFabric } from '../preview-fabrics';
import type { CurtainTransform } from '../preview-state.service';
import { disposeCurtainModel, loadCurtainModel } from './curtain-model.loader';
import type { inverseHomography } from './perspective.geometry';

export class CurtainRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly modelScene = new Scene();
  private readonly modelCamera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  private readonly target: WebGLRenderTarget;
  private readonly composition = new Scene();
  private readonly screen = new Camera();
  private readonly plane = new PlaneGeometry(2, 2);
  private readonly material: ShaderMaterial;
  private model: Group | null = null;
  private readonly fabricMaterials = new Set<MeshStandardMaterial>();
  private weaveTexture: DataTexture | null = null;
  private appliedFabric: PreviewFabric | null = null;
  private projectionDirty = true;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false });
    if (!context) throw new Error('WebGL 2 unavailable');
    this.renderer = new WebGLRenderer({
      canvas,
      context,
      alpha: true,
      premultipliedAlpha: false,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.debug.onShaderError = () => {
      throw new Error('Curtain shader compilation failed');
    };

    this.modelCamera.position.z = 4;
    this.modelScene.add(new HemisphereLight(0xfff6ec, 0xa99684, 1.75));
    const key = new DirectionalLight(0xfff4e4, 2.1);
    key.position.set(-3, 4, 5);
    this.modelScene.add(key);

    this.target = new WebGLRenderTarget(1024, 1024, {
      samples: Math.min(4, this.renderer.capabilities.maxSamples),
    });
    this.material = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      uniforms: {
        curtain: { value: this.target.texture },
        imageToRegion: { value: new Matrix3() },
        offset: { value: new Vector2() },
        scale: { value: new Vector2(1, 1) },
      },
      vertexShader: `
        varying vec2 imageUV;
        void main() {
          imageUV = vec2(uv.x, 1.0 - uv.y);
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D curtain;
        uniform mat3 imageToRegion;
        uniform vec2 offset;
        uniform vec2 scale;
        varying vec2 imageUV;

        void main() {
          vec3 region = imageToRegion * vec3(imageUV, 1.0);
          if (region.z <= 0.000001) discard;

          // Reverse the center-anchored transform in the curtain plane, before sampling.
          vec2 sampleUV = (region.xy / region.z - vec2(0.5) - offset) / scale + vec2(0.5);
          if (any(lessThan(sampleUV, vec2(0.0))) || any(greaterThan(sampleUV, vec2(1.0)))) discard;
          gl_FragColor = texture2D(curtain, vec2(sampleUV.x, 1.0 - sampleUV.y));
          // The resolved model edges mix with transparent black. Output straight alpha.
          if (gl_FragColor.a > 0.0) gl_FragColor.rgb /= gl_FragColor.a;
          #include <colorspace_fragment>
        }
      `,
    });
    const overlay = new Mesh(this.plane, this.material);
    overlay.frustumCulled = false;
    this.composition.add(overlay);
  }

  async loadModel(signal: AbortSignal): Promise<void> {
    const model = await loadCurtainModel(signal);
    if (this.disposed || signal.aborted) {
      disposeCurtainModel(model);
      return;
    }
    this.model = model;
    this.modelScene.add(model);
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material instanceof MeshStandardMaterial) this.fabricMaterials.add(material);
      }
    });
  }

  resize(width: number, height: number): void {
    const ratio = Math.min(window.devicePixelRatio || 1, 2, 2048 / Math.max(width, height));
    const pixelWidth = Math.max(1, Math.round(width * ratio));
    const pixelHeight = Math.max(1, Math.round(height * ratio));
    if (
      this.renderer.domElement.width !== pixelWidth ||
      this.renderer.domElement.height !== pixelHeight
    ) {
      this.renderer.setSize(pixelWidth, pixelHeight, false);
    }
  }

  render(
    matrix: NonNullable<ReturnType<typeof inverseHomography>>,
    transform: CurtainTransform,
    fabric: PreviewFabric,
  ): void {
    if (!this.model || this.renderer.getContext().isContextLost()) {
      throw new Error('Curtain renderer is unavailable');
    }
    this.applyFabric(fabric);
    if (this.projectionDirty) {
      this.renderer.setRenderTarget(this.target);
      this.renderer.render(this.modelScene, this.modelCamera);
      this.renderer.setRenderTarget(null);
      this.projectionDirty = false;
    }
    this.material.uniforms['imageToRegion'].value.set(...matrix);
    this.material.uniforms['offset'].value.set(transform.offsetX, transform.offsetY);
    this.material.uniforms['scale'].value.set(transform.scaleX, transform.scaleY);
    this.renderer.render(this.composition, this.screen);
  }

  private applyFabric(fabric: PreviewFabric): void {
    if (this.appliedFabric === fabric) return;
    const weave = fabric.weaveStrength > 0 ? (this.weaveTexture ??= createWeaveTexture()) : null;

    for (const material of this.fabricMaterials) {
      material.color.set(fabric.color);
      material.roughness = fabric.roughness;
      const previousMap = material.map;
      const previousBumpMap = material.bumpMap;
      if (material.map === null || material.map === this.weaveTexture) material.map = weave;
      if (material.bumpMap === null || material.bumpMap === this.weaveTexture) {
        material.bumpMap = weave;
        material.bumpScale = fabric.weaveStrength;
      }
      if (previousMap !== material.map || previousBumpMap !== material.bumpMap) {
        material.needsUpdate = true;
      }
    }

    this.appliedFabric = fabric;
    this.projectionDirty = true;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.weaveTexture) {
      for (const material of this.fabricMaterials) {
        if (material.map === this.weaveTexture) material.map = null;
        if (material.bumpMap === this.weaveTexture) material.bumpMap = null;
      }
      this.weaveTexture.dispose();
    }
    this.fabricMaterials.clear();
    if (this.model) {
      this.model.removeFromParent();
      disposeCurtainModel(this.model);
      this.model = null;
    }
    this.target.dispose();
    this.material.dispose();
    this.plane.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

/** A small repeating weave tile that follows the model UVs. */
function createWeaveTexture(): DataTexture {
  const size = 8;
  const pixels = new Uint8Array(size * size * 4);
  const thread = [220, 245, 255, 239];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const vertical = x < size / 2 === y < size / 2;
      const shade = thread[(vertical ? x : y) % thread.length];
      pixels.set([shade, shade, shade, 255], (y * size + x) * 4);
    }
  }
  const texture = new DataTexture(pixels, size, size);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(56, 56);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
