import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { cameraPositionToLatLon, createMoonScene } from '@/three/moonScene';

vi.mock('three', () => {
  const MockTextureLoader = vi.fn(function MockTextureLoader() {
    return {
      load: vi.fn((_: string, onLoad: (t: unknown) => void) => {
        onLoad({ colorSpace: '', dispose: vi.fn() });
      }),
    };
  });
  const MockWebGLRenderer = vi.fn(function MockWebGLRenderer() {
    return {
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      setAnimationLoop: vi.fn(),
      render: vi.fn(),
      dispose: vi.fn(),
      outputColorSpace: '',
    };
  });
  const MockSphereGeometry = vi.fn(function MockSphereGeometry() {
    return { dispose: vi.fn() };
  });
  const MockMeshBasicMaterial = vi.fn(function MockMeshBasicMaterial(
    params?: Record<string, unknown>
  ) {
    return {
      map: null,
      needsUpdate: false,
      dispose: vi.fn(),
      ...params,
    };
  });
  const MockMesh = vi.fn(function MockMesh() {
    return {
      position: { set: vi.fn() },
    };
  });
  const MockScene = vi.fn(function MockScene() {
    return {
      add: vi.fn(),
      background: null,
      userData: {},
    };
  });
  const MockPerspectiveCamera = vi.fn(function MockPerspectiveCamera() {
    return {
      position: { set: vi.fn(), x: 0, y: 0, z: 2.5 },
      aspect: 1,
      updateProjectionMatrix: vi.fn(),
      lookAt: vi.fn(),
    };
  });
  const MockColor = vi.fn(function MockColor() {
    return {};
  });
  const MockVector3 = vi.fn(function MockVector3() {
    return {
      x: 0,
      y: 0,
      z: 0,
      copy: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      lerpVectors: vi.fn().mockReturnThis(),
    };
  });
  return {
    WebGLRenderer: MockWebGLRenderer,
    SphereGeometry: MockSphereGeometry,
    MeshBasicMaterial: MockMeshBasicMaterial,
    Mesh: MockMesh,
    Scene: MockScene,
    PerspectiveCamera: MockPerspectiveCamera,
    TextureLoader: MockTextureLoader,
    Color: MockColor,
    Vector3: MockVector3,
    SRGBColorSpace: 'srgb',
  };
});

vi.mock('three/addons/controls/OrbitControls.js', () => ({
  OrbitControls: vi.fn(function OrbitControls(
    _camera: unknown,
    canvas: HTMLCanvasElement
  ) {
    // The real controls write this when they connect.
    canvas.style.touchAction = 'none';
    return {
      enablePan: true,
      enableZoom: true,
      enableDamping: true,
      dampingFactor: 0,
      autoRotate: false,
      autoRotateSpeed: 0,
      update: vi.fn(),
      dispose: vi.fn(),
      enabled: true,
      rotateSpeed: 1,
    };
  }),
}));

let lastResizeCallback: ResizeObserverCallback | null = null;
let lastObserved: Element | null = null;

globalThis.ResizeObserver = vi.fn(function ResizeObserver(
  callback: ResizeObserverCallback
) {
  lastResizeCallback = callback;
  return {
    observe: vi.fn((target: Element) => {
      lastObserved = target;
    }),
    disconnect: vi.fn(),
  };
}) as unknown as typeof ResizeObserver;

// The canvas fills its parent via CSS, so getCanvasSize measures the parent.
// The mock parent carries the dimensions; the canvas mirrors them.
function makeMockCanvas(webglAvailable = true) {
  const parentElement = {
    addEventListener: vi.fn(),
    clientWidth: 800,
    clientHeight: 600,
  };
  const events = new EventTarget();
  return {
    getContext: vi.fn().mockReturnValue(webglAvailable ? {} : null),
    style: { touchAction: '' },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events),
    clientWidth: 800,
    clientHeight: 600,
    parentElement,
  } as unknown as HTMLCanvasElement;
}

describe('createMoonScene', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lastResizeCallback = null;
    lastObserved = null;
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: false,
        media: '',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })
    );
  });

  it('should return a non-null handle when WebGL is available', () => {
    const canvas = makeMockCanvas(true);

    const handle = createMoonScene(canvas);

    expect(handle).not.toBeNull();
  });

  it('should create moon geometry with expected segments', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    expect(
      THREE.SphereGeometry as unknown as ReturnType<typeof vi.fn>
    ).toHaveBeenCalledWith(1, 64, 64);
  });

  it('should render the moon with an unlit material', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    // Starts transparent at opacity 0 and fades in once the texture lands, so
    // the un-textured (solid white) sphere never flashes on screen.
    expect(
      THREE.MeshBasicMaterial as unknown as ReturnType<typeof vi.fn>
    ).toHaveBeenCalledWith({ map: null, transparent: true, opacity: 0 });
  });

  it('should load the 2k moon texture', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    const textureLoaderCtor = THREE.TextureLoader as unknown as ReturnType<
      typeof vi.fn
    >;
    expect(textureLoaderCtor).toHaveBeenCalled();

    const textureLoaderInstance = textureLoaderCtor.mock.results[0]?.value as {
      load: ReturnType<typeof vi.fn>;
    };
    expect(textureLoaderInstance.load).toHaveBeenCalledWith(
      '/moon/moon-2k.avif',
      expect.any(Function),
      undefined,
      expect.any(Function)
    );
  });

  it('should hold the moon transparent until the texture reveal animates it in', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    // The mocked loader resolves synchronously, so the reveal is armed but the
    // (no-op) animation loop has not advanced the fade: the moon is still
    // transparent rather than snapped to opaque.
    const materialCtor = THREE.MeshBasicMaterial as unknown as ReturnType<
      typeof vi.fn
    >;
    const materialInstance = materialCtor.mock.results[0]?.value as {
      opacity: number;
      transparent: boolean;
    };
    expect(materialInstance.opacity).toBe(0);
    expect(materialInstance.transparent).toBe(true);
  });

  it('should snap the moon fully opaque on texture load under reduced motion', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas, { reducedMotion: true });

    // No fade under reduced motion: the synchronous texture load reveals the
    // moon immediately at full opacity.
    const materialCtor = THREE.MeshBasicMaterial as unknown as ReturnType<
      typeof vi.fn
    >;
    const materialInstance = materialCtor.mock.results[0]?.value as {
      opacity: number;
      transparent: boolean;
    };
    expect(materialInstance.opacity).toBe(1);
    expect(materialInstance.transparent).toBe(false);
  });

  it('should ease the moon to fully opaque across the reveal window', () => {
    const nowSpy = vi.spyOn(performance, 'now');
    // Captured as the reveal start when the (synchronous) texture load arms it.
    nowSpy.mockReturnValue(1000);

    const canvas = makeMockCanvas(true);
    createMoonScene(canvas);

    const materialCtor = THREE.MeshBasicMaterial as unknown as ReturnType<
      typeof vi.fn
    >;
    const materialInstance = materialCtor.mock.results[0]?.value as {
      opacity: number;
      transparent: boolean;
    };

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      setAnimationLoop: ReturnType<typeof vi.fn>;
    };
    const renderFrame = rendererInstance.setAnimationLoop.mock
      .calls[0]?.[0] as () => void;
    expect(renderFrame).toBeTypeOf('function');

    // Halfway through the 600ms window: eased (easeOutCubic), still animating.
    nowSpy.mockReturnValue(1300);
    renderFrame();
    expect(materialInstance.opacity).toBeCloseTo(1 - Math.pow(1 - 0.5, 3), 5);
    expect(materialInstance.transparent).toBe(true);

    // Past the end of the window: snapped to fully opaque, opaque rendering restored.
    nowSpy.mockReturnValue(1700);
    renderFrame();
    expect(materialInstance.opacity).toBe(1);
    expect(materialInstance.transparent).toBe(false);

    nowSpy.mockRestore();
  });

  it('should dispose renderer and geometry on dispose()', () => {
    const canvas = makeMockCanvas(true);
    const handle = createMoonScene(canvas);

    expect(handle).not.toBeNull();
    handle?.dispose();

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const geometryCtor = THREE.SphereGeometry as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      dispose: ReturnType<typeof vi.fn>;
    };
    const geometryInstance = geometryCtor.mock.results[0]?.value as {
      dispose: ReturnType<typeof vi.fn>;
    };

    expect(rendererInstance.dispose).toHaveBeenCalledTimes(1);
    expect(geometryInstance.dispose).toHaveBeenCalledTimes(1);
  });

  it('should pause and resume the animation loop', () => {
    const canvas = makeMockCanvas(true);
    const handle = createMoonScene(canvas);

    expect(handle).not.toBeNull();

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      setAnimationLoop: ReturnType<typeof vi.fn>;
    };

    handle?.pause();
    handle?.resume();

    expect(rendererInstance.setAnimationLoop).toHaveBeenNthCalledWith(
      1,
      expect.any(Function)
    );
    expect(rendererInstance.setAnimationLoop).toHaveBeenNthCalledWith(2, null);
    expect(rendererInstance.setAnimationLoop).toHaveBeenNthCalledWith(
      3,
      expect.any(Function)
    );
  });

  it('should return null when WebGL is unavailable', () => {
    const canvas = makeMockCanvas(false);

    const handle = createMoonScene(canvas);

    expect(handle).toBeNull();
  });

  it('should round-trip camera lat/lon back from a camera position', () => {
    const radius = 2.5;
    const latLon = cameraPositionToLatLon({
      x: radius * 0.6123724357,
      y: radius * 0.5,
      z: radius * 0.6123724357,
    });

    expect(latLon.lat).toBeCloseTo(30, 6);
    expect(latLon.lon).toBeCloseTo(-45, 6);
  });

  it('should normalize a -180 longitude result to 180', () => {
    const latLon = cameraPositionToLatLon({ x: -2.5, y: 0, z: 0 });

    expect(latLon.lat).toBeCloseTo(0, 6);
    expect(latLon.lon).toBe(180);
  });

  it('should size the renderer without writing inline canvas styles', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      setSize: ReturnType<typeof vi.fn>;
    };

    // updateStyle=false keeps CSS in charge of the display size; passing the
    // default (true) would pin clientWidth and break adaptive resizing.
    expect(rendererInstance.setSize).toHaveBeenCalledWith(800, 600, false);
  });

  it('should observe the canvas parent so resize tracks the laid-out box', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    expect(lastObserved).toBe(canvas.parentElement);
  });

  it('should re-size the renderer and camera when the parent box changes', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const cameraCtor = THREE.PerspectiveCamera as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      setSize: ReturnType<typeof vi.fn>;
    };
    const cameraInstance = cameraCtor.mock.results[0]?.value as {
      aspect: number;
      updateProjectionMatrix: ReturnType<typeof vi.fn>;
    };

    rendererInstance.setSize.mockClear();
    cameraInstance.updateProjectionMatrix.mockClear();

    // Simulate the viewport growing wider (e.g. portrait -> landscape).
    const parent = canvas.parentElement as unknown as {
      clientWidth: number;
      clientHeight: number;
    };
    parent.clientWidth = 1200;
    parent.clientHeight = 600;

    expect(lastResizeCallback).not.toBeNull();
    lastResizeCallback?.([], {} as ResizeObserver);

    expect(rendererInstance.setSize).toHaveBeenCalledWith(1200, 600, false);
    expect(cameraInstance.aspect).toBe(2);
    expect(cameraInstance.updateProjectionMatrix).toHaveBeenCalledTimes(1);
  });

  it('should ignore sub-pixel resize jitter so the moon does not visibly resize', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const cameraCtor = THREE.PerspectiveCamera as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      setSize: ReturnType<typeof vi.fn>;
    };
    const cameraInstance = cameraCtor.mock.results[0]?.value as {
      aspect: number;
      updateProjectionMatrix: ReturnType<typeof vi.fn>;
    };

    rendererInstance.setSize.mockClear();
    cameraInstance.updateProjectionMatrix.mockClear();
    const aspectBefore = cameraInstance.aspect;

    // Simulate fractional-pixel jitter (e.g. mobile URL-bar animation
    // or pinch-zoom): both deltas under 1 CSS px.
    const parent = canvas.parentElement as unknown as {
      clientWidth: number;
      clientHeight: number;
    };
    parent.clientWidth = 800.4;
    parent.clientHeight = 600.3;

    expect(lastResizeCallback).not.toBeNull();
    lastResizeCallback?.([], {} as ResizeObserver);

    expect(rendererInstance.setSize).not.toHaveBeenCalled();
    expect(cameraInstance.updateProjectionMatrix).not.toHaveBeenCalled();
    expect(cameraInstance.aspect).toBe(aspectBefore);
  });

  it('should still apply a resize once the cumulative change crosses one pixel', () => {
    const canvas = makeMockCanvas(true);

    createMoonScene(canvas);

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      setSize: ReturnType<typeof vi.fn>;
    };

    rendererInstance.setSize.mockClear();

    const parent = canvas.parentElement as unknown as {
      clientWidth: number;
      clientHeight: number;
    };

    // First tick: 0.4 px wider — below the dead-band, ignored.
    parent.clientWidth = 800.4;
    lastResizeCallback?.([], {} as ResizeObserver);
    expect(rendererInstance.setSize).not.toHaveBeenCalled();

    // Second tick: now 2 px wider than the last observed size (800),
    // crossing the threshold — resize must fire.
    parent.clientWidth = 802;
    lastResizeCallback?.([], {} as ResizeObserver);
    expect(rendererInstance.setSize).toHaveBeenCalledWith(802, 600, false);
  });

  describe('in the scrolling page', () => {
    function createPageScene() {
      const canvas = makeMockCanvas(true);
      const onTurnStart = vi.fn();
      const onTurnEnd = vi.fn();
      const handle = createMoonScene(canvas, {
        pageScroll: { onTurnStart, onTurnEnd },
      });
      const controls = vi.mocked(OrbitControls).mock.results[0]
        ?.value as OrbitControls;
      const send = (
        type: string,
        clientX: number,
        clientY: number,
        pointerType = 'touch'
      ) => {
        canvas.dispatchEvent(
          Object.assign(new Event(type), {
            pointerId: 1,
            pointerType,
            button: 0,
            clientX,
            clientY,
          })
        );
      };

      return { canvas, handle, controls, onTurnStart, onTurnEnd, send };
    }

    it('should let the page scroll from the canvas only when asked to', () => {
      expect(createPageScene().canvas.style.touchAction).toBe('pan-y');

      const expanded = makeMockCanvas(true);
      createMoonScene(expanded);
      expect(expanded.style.touchAction).toBe('none');
    });

    it('should hold rotation until a touch heads sideways', () => {
      const { controls, onTurnStart, onTurnEnd, send } = createPageScene();

      send('pointerdown', 100, 100);
      expect(controls.rotateSpeed).toBe(0);
      send('pointermove', 103, 101);
      expect(controls.rotateSpeed).toBe(0);
      expect(onTurnStart).not.toHaveBeenCalled();

      send('pointermove', 130, 104);
      expect(controls.rotateSpeed).toBe(1);
      // Once turning, any direction keeps turning.
      send('pointermove', 130, 300);
      expect(controls.rotateSpeed).toBe(1);
      expect(onTurnStart).toHaveBeenCalledTimes(1);
      expect(onTurnEnd).not.toHaveBeenCalled();

      send('pointerup', 130, 300);
      expect(onTurnEnd).toHaveBeenCalledTimes(1);
    });

    it('should report no turn for a swipe that scrolls the page', () => {
      const { controls, onTurnStart, onTurnEnd, send } = createPageScene();

      send('pointerdown', 100, 300);
      send('pointermove', 102, 260);
      send('pointercancel', 102, 260);

      expect(controls.rotateSpeed).toBe(0);
      expect(onTurnStart).not.toHaveBeenCalled();
      expect(onTurnEnd).not.toHaveBeenCalled();
    });

    it('should start a mouse turn on the first move, not on the press', () => {
      const { controls, onTurnStart, onTurnEnd, send } = createPageScene();
      // A swipe first, so the mouse has a held speed to restore.
      send('pointerdown', 100, 300);
      send('pointercancel', 100, 260);

      send('pointerdown', 100, 100, 'mouse');
      send('pointerup', 100, 100, 'mouse');
      expect(onTurnStart).not.toHaveBeenCalled();
      expect(onTurnEnd).not.toHaveBeenCalled();

      send('pointerdown', 100, 100, 'mouse');
      send('pointermove', 100, 102, 'mouse');
      expect(controls.rotateSpeed).toBe(1);
      expect(onTurnStart).toHaveBeenCalledTimes(1);
      send('pointercancel', 100, 102, 'mouse');
      expect(onTurnEnd).toHaveBeenCalledTimes(1);
    });

    it('should stop listening once disposed', () => {
      const { handle, onTurnStart, send } = createPageScene();

      handle?.dispose();
      send('pointerdown', 100, 100);
      send('pointermove', 140, 100);

      expect(onTurnStart).not.toHaveBeenCalled();
    });
  });
});
