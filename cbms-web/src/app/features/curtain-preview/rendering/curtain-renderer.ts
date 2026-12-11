import {
  Camera,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix3,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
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
  ): void {
    if (!this.model || this.renderer.getContext().isContextLost()) {
      throw new Error('Curtain renderer is unavailable');
    }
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

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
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
