import {
  type BufferGeometry,
  Camera,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix3,
  MirroredRepeatWrapping,
  Texture,
  Mesh,
  MeshStandardMaterial,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { PreviewFabric } from '../preview-fabrics';
import type { CurtainTransform } from '../preview-state.service';
import { mountCurtain } from './curtain-fixture';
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
  private readonly photos = new Map<string, Texture<HTMLImageElement>>();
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
    this.modelScene.add(new HemisphereLight(0xfffaf4, 0xb3a49a, 1.05));
    const key = new DirectionalLight(0xfff4e4, 2.65);
    key.position.set(-6, 4, 4);
    const fill = new DirectionalLight(0xe2efff, 0.68);
    fill.position.set(5, 1, 2);
    this.modelScene.add(key, fill);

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
    this.model = mountCurtain(model);
    this.modelScene.add(this.model);
    // Only the original GLB receives the selected fabric.
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      shapePleats(object.geometry);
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
    this.material.uniforms['imageToRegion'].value.set(...matrix);
    this.material.uniforms['offset'].value.set(transform.offsetX, transform.offsetY);
    this.material.uniforms['scale'].value.set(transform.scaleX, transform.scaleY);
    this.draw();
  }

  private draw(): void {
    if (this.projectionDirty) {
      this.renderer.setRenderTarget(this.target);
      this.renderer.render(this.modelScene, this.modelCamera);
      this.renderer.setRenderTarget(null);
      this.projectionDirty = false;
    }
    this.renderer.render(this.composition, this.screen);
  }

  private applyFabric(fabric: PreviewFabric): void {
    if (this.appliedFabric === fabric) return;
    if (!this.photos.has(fabric.textureUrl)) {
      const image = new Image();
      const texture = new Texture(image);
      texture.colorSpace = SRGBColorSpace;
      texture.flipY = false;
      texture.wrapS = texture.wrapT = MirroredRepeatWrapping;
      texture.repeat.set(2, 1.5);
      this.photos.set(fabric.textureUrl, texture);
      image.onload = () => {
        if (this.disposed) return;
        texture.needsUpdate = true;
        if (this.appliedFabric === fabric) {
          this.appliedFabric = null;
          this.applyFabric(fabric);
          if (!this.renderer.getContext().isContextLost()) this.draw();
        }
      };
      image.src = fabric.textureUrl;
    }
    const cached = this.photos.get(fabric.textureUrl);
    const photo = cached?.image.naturalWidth ? cached : null;

    for (const material of this.fabricMaterials) {
      material.color.set(photo ? 0xffffff : fabric.color);
      material.roughness = fabric.roughness;
      const previousMap = material.map;
      const previousBumpMap = material.bumpMap;
      material.map = photo;
      material.bumpMap = photo;
      material.bumpScale = fabric.weaveStrength;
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
    for (const material of this.fabricMaterials) {
      material.map = material.bumpMap = null;
    }
    for (const photo of this.photos.values()) {
      photo.image.onload = null;
      photo.dispose();
    }
    this.photos.clear();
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

/** The bundled GLB spans [-1, 1]. Keep the top fixed at the rings. */
function shapePleats(geometry: BufferGeometry): void {
  const colors = geometry.getAttribute('color');
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const drop = (1 - y) / 2;
    const drift = Math.sin(11 * x + 2 * drop) * 0.022 + Math.sin(19 * x - drop) * 0.012;
    positions.setX(i, x + drift * Math.sin(Math.PI * drop) * (1 - x * x));
    // A shallow scallop between hooks and a raised seam along the heading.
    const recess = Math.max(0, Math.min(1, (0.045 - z) / 0.09));
    positions.setY(i, y - 0.023 * recess * Math.exp(-drop * 22));
    positions.setZ(i, z + 0.009 * Math.exp(-(((drop - 0.04) / 0.019) ** 2)));
    if (colors) {
      const shade = 1 - 0.44 * recess ** 2;
      colors.setXYZ(i, colors.getX(i) * shade, colors.getY(i) * shade, colors.getZ(i) * shade);
    }
  }
  geometry.computeVertexNormals();
}
