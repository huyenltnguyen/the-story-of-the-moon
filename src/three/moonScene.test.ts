import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { cameraPositionToLatLon, createMoonScene } from '@/three/moonScene';

// Only what needs a GPU or the network is faked. The math classes and
// OrbitControls are real, wrapped so tests can reach the instances.
let deferTextures = false;
let pendingTextures: Array<() => void> = [];
let failAvifBitmaps = false;
let bitmaps: Array<{ close: ReturnType<typeof vi.fn> }> = [];

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>();
  const spied = <A extends unknown[], R>(Ctor: new (...args: A) => R) =>
    vi.fn(function construct(...args: A) {
      return new Ctor(...args);
    });

  return {
    ...actual,
    SphereGeometry: spied(actual.SphereGeometry),
    MeshBasicMaterial: spied(actual.MeshBasicMaterial),
    PerspectiveCamera: spied(actual.PerspectiveCamera),
    TextureLoader: vi.fn(function MockTextureLoader() {
      return {
        load: vi.fn((_: string, onLoad: (t: unknown) => void) => {
          const finish = () => onLoad(new actual.Texture());
          if (deferTextures) {
            pendingTextures.push(finish);
          } else {
            finish();
          }
        }),
      };
    }),
    ImageBitmapLoader: vi.fn(function MockImageBitmapLoader() {
      return {
        load: vi.fn(
          (
            url: string,
            onLoad: (bitmap: unknown) => void,
            _: undefined,
            onError?: () => void
          ) => {
            const finish = () => {
              if (failAvifBitmaps && url.endsWith('.avif')) {
                onError?.();
                return;
              }
              const bitmap = { close: vi.fn() };
              bitmaps.push(bitmap);
              onLoad(bitmap);
            };
            if (deferTextures) {
              pendingTextures.push(finish);
            } else {
              finish();
            }
          }
        ),
      };
    }),
    WebGLRenderer: vi.fn(function MockWebGLRenderer() {
      return {
        setPixelRatio: vi.fn(),
        setSize: vi.fn(),
        render: vi.fn(),
        dispose: vi.fn(),
        outputColorSpace: '',
      };
    }),
  };
});

vi.mock('three/addons/controls/OrbitControls.js', async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import('three/addons/controls/OrbitControls.js')
    >();
  return {
    OrbitControls: vi.fn(function construct(
      camera: THREE.Camera,
      canvas: HTMLElement
    ) {
      return new actual.OrbitControls(camera, canvas);
    }),
  };
});

// Frames run only when a test steps them.
const frames = new Map<number, FrameRequestCallback>();
let nextFrameId = 0;
let clock = 0;

function stepFrame() {
  clock += 16;
  const due = [...frames.values()];
  frames.clear();
  due.forEach((frame) => frame(clock));
}

/** Steps until no frame is pending and returns how many ran. */
function runToIdle() {
  let count = 0;
  while (frames.size > 0) {
    if (count === 1000) {
      throw new Error('The scene never stopped drawing.');
    }
    expect(frames.size).toBe(1);
    stepFrame();
    count += 1;
  }
  return count;
}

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
  const parentElement = document.createElement('div');
  const canvas = document.createElement('canvas');
  parentElement.append(canvas);
  // OrbitControls follows a drag on the document, so events must reach it.
  document.body.append(parentElement);
  for (const element of [parentElement, canvas]) {
    Object.defineProperties(element, {
      clientWidth: { value: 800, writable: true },
      clientHeight: { value: 600, writable: true },
    });
  }
  canvas.getContext = vi.fn().mockReturnValue(webglAvailable ? {} : null);
  canvas.setPointerCapture = vi.fn();
  canvas.releasePointerCapture = vi.fn();
  return canvas;
}

function sendPointer(
  canvas: HTMLCanvasElement,
  type: string,
  clientX: number,
  clientY: number,
  { pointerType = 'mouse', buttons = 1 } = {}
) {
  canvas.dispatchEvent(
    Object.assign(new Event(type, { bubbles: true }), {
      pointerId: 1,
      pointerType,
      button: 0,
      buttons,
      clientX,
      clientY,
      pageX: clientX,
      pageY: clientY,
    })
  );
}

function rendererOfScene() {
  return vi.mocked(THREE.WebGLRenderer).mock.results[0]?.value as unknown as {
    render: ReturnType<typeof vi.fn>;
  };
}

describe('createMoonScene', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    lastResizeCallback = null;
    lastObserved = null;
    deferTextures = false;
    pendingTextures = [];
    failAvifBitmaps = false;
    bitmaps = [];
    frames.clear();
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
      nextFrameId += 1;
      frames.set(nextFrameId, frame);
      return nextFrameId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames.delete(id);
    });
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

    // The mocked loader resolves synchronously, so the reveal is armed but no
    // frame has run to advance the fade: the moon is still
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

    // Halfway through the 600ms window: eased (easeOutCubic), still animating.
    nowSpy.mockReturnValue(1300);
    stepFrame();
    expect(materialInstance.opacity).toBeCloseTo(1 - Math.pow(1 - 0.5, 3), 5);
    expect(materialInstance.transparent).toBe(true);

    // Past the end of the window: snapped to fully opaque, opaque rendering restored.
    nowSpy.mockReturnValue(1700);
    stepFrame();
    expect(materialInstance.opacity).toBe(1);
    expect(materialInstance.transparent).toBe(false);

    nowSpy.mockRestore();
  });

  it('should dispose renderer and geometry on dispose()', () => {
    const canvas = makeMockCanvas(true);
    const handle = createMoonScene(canvas);
    const geometry = vi.mocked(THREE.SphereGeometry).mock.results[0]
      ?.value as THREE.SphereGeometry;
    const disposeGeometry = vi.spyOn(geometry, 'dispose');

    expect(handle).not.toBeNull();
    handle?.dispose();

    const rendererCtor = THREE.WebGLRenderer as unknown as ReturnType<
      typeof vi.fn
    >;
    const rendererInstance = rendererCtor.mock.results[0]?.value as {
      dispose: ReturnType<typeof vi.fn>;
    };

    expect(rendererInstance.dispose).toHaveBeenCalledTimes(1);
    expect(disposeGeometry).toHaveBeenCalledTimes(1);
  });

  it('should draw again after a pause and resume', () => {
    const handle = createMoonScene(makeMockCanvas(), {
      autoRotate: false,
      reducedMotion: true,
    });
    runToIdle();
    const { render } = rendererOfScene();
    render.mockClear();

    handle?.pause();
    handle?.resume();
    handle?.resume();

    expect(runToIdle()).toBe(1);
    expect(render).toHaveBeenCalledTimes(1);
  });

  it('should draw on resume even if it was never paused', () => {
    const handle = createMoonScene(makeMockCanvas(), {
      autoRotate: false,
      reducedMotion: true,
    });
    runToIdle();

    handle?.resume();

    expect(runToIdle()).toBe(1);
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
      updateProjectionMatrix: () => void;
    };

    rendererInstance.setSize.mockClear();
    const updateProjectionMatrix = vi.spyOn(
      cameraInstance,
      'updateProjectionMatrix'
    );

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
    expect(updateProjectionMatrix).toHaveBeenCalledTimes(1);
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
      updateProjectionMatrix: () => void;
    };

    rendererInstance.setSize.mockClear();
    const updateProjectionMatrix = vi.spyOn(
      cameraInstance,
      'updateProjectionMatrix'
    );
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
    expect(updateProjectionMatrix).not.toHaveBeenCalled();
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

  describe('on a high-density desktop', () => {
    beforeEach(() => {
      vi.mocked(window.matchMedia).mockReturnValue({
        matches: true,
      } as MediaQueryList);
    });

    const bitmapLoaders = () =>
      vi.mocked(THREE.ImageBitmapLoader).mock.results.map(
        (result) =>
          result.value as unknown as {
            load: ReturnType<typeof vi.fn>;
          }
      );
    const requestedBitmaps = () =>
      bitmapLoaders().flatMap((loader) =>
        loader.load.mock.calls.map(([url]) => url)
      );
    const moonMap = () =>
      (
        vi.mocked(THREE.MeshBasicMaterial).mock.results[0]
          ?.value as THREE.MeshBasicMaterial
      ).map;

    it('should load the large texture as a bitmap and turn it the right way up', () => {
      createMoonScene(makeMockCanvas());

      expect(requestedBitmaps()).toEqual(['/moon/moon-8k.avif']);
      expect(moonMap()?.image).toBe(bitmaps[0]);
      // The top of the sphere (v = 1) reads the bitmap's first row (v = 0).
      moonMap()?.updateMatrix();
      const top = new THREE.Vector2(0.25, 1);
      expect(moonMap()?.transformUv(top).toArray()).toEqual([0.25, 0]);
      expect(moonMap()?.colorSpace).toBe(THREE.SRGBColorSpace);
    });

    it('should not load the large texture elsewhere', () => {
      vi.mocked(window.matchMedia).mockReturnValue({
        matches: false,
      } as MediaQueryList);

      createMoonScene(makeMockCanvas());

      expect(requestedBitmaps()).toEqual([]);
    });

    it('should fall back to the JPEG when the AVIF cannot be decoded', () => {
      failAvifBitmaps = true;

      createMoonScene(makeMockCanvas());

      expect(requestedBitmaps()).toEqual([
        '/moon/moon-8k.avif',
        '/moon/moon-8k.jpg',
      ]);
      expect(moonMap()?.image).toBe(bitmaps[0]);
    });

    it('should close the bitmap on dispose()', () => {
      const handle = createMoonScene(makeMockCanvas());

      handle?.dispose();

      expect(bitmaps[0].close).toHaveBeenCalledTimes(1);
    });

    it('should close a bitmap that arrives after dispose()', () => {
      deferTextures = true;
      const handle = createMoonScene(makeMockCanvas());
      pendingTextures.shift()?.();

      handle?.dispose();
      pendingTextures.shift()?.();

      expect(bitmaps[0].close).toHaveBeenCalledTimes(1);
    });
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
        sendPointer(canvas, type, clientX, clientY, { pointerType });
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

  describe('drawing only while something changes', () => {
    beforeEach(() => {
      vi.spyOn(performance, 'now').mockImplementation(() => clock);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    function createIdleScene(options?: Parameters<typeof createMoonScene>[1]) {
      const canvas = makeMockCanvas();
      const handle = createMoonScene(canvas, {
        autoRotate: false,
        ...options,
      });
      if (!handle) {
        throw new Error('Expected a scene.');
      }
      runToIdle();
      const { render } = rendererOfScene();
      render.mockClear();
      return { canvas, handle, render };
    }

    type Scene = ReturnType<typeof createIdleScene>;

    function resize(canvas: HTMLCanvasElement) {
      Object.assign(canvas.parentElement as HTMLElement, { clientWidth: 1200 });
      lastResizeCallback?.([], {} as ResizeObserver);
    }

    const wakes: Array<[string, (scene: Scene) => void]> = [
      ['a camera move', ({ handle }) => handle.setCameraTarget(farSide)],
      ['a rotation', ({ handle }) => handle.rotateBy({ deltaAzimuth: 0.1 })],
      ['a resize', ({ canvas }) => resize(canvas)],
      ['a drag', ({ canvas }) => sendPointer(canvas, 'pointermove', 10, 10)],
    ];
    const farSide = { lat: 10, lon: 120 };

    it('should stop once a camera move ends', () => {
      const { handle, render } = createIdleScene();

      handle.setCameraTarget(farSide);

      // A 900ms tween at 16ms a frame.
      expect(runToIdle()).toBeGreaterThanOrEqual(56);
      expect(render.mock.calls.length).toBeGreaterThanOrEqual(56);
      expect(handle.getCameraLatLon().lon).toBeCloseTo(120, 3);
    });

    it.each(wakes)('should draw again after %s', (_, wake) => {
      const scene = createIdleScene();

      wake(scene);
      runToIdle();

      expect(scene.render).toHaveBeenCalled();
    });

    it.each(wakes)('should stay paused through %s', (_, wake) => {
      const scene = createIdleScene();
      scene.handle.pause();

      wake(scene);
      expect(frames.size).toBe(0);

      scene.handle.resume();
      runToIdle();
      expect(scene.render).toHaveBeenCalled();
    });

    it.each([
      ['2k', false],
      ['8k', true],
    ])('should draw when the %s texture arrives', (size, hiRes) => {
      vi.mocked(window.matchMedia).mockReturnValue({
        matches: hiRes,
      } as MediaQueryList);
      deferTextures = true;
      const { render } = createIdleScene({ reducedMotion: true });
      if (size === '8k') {
        pendingTextures.shift()?.();
        runToIdle();
        render.mockClear();
      }

      pendingTextures.shift()?.();
      runToIdle();

      expect(render).toHaveBeenCalledTimes(1);
    });

    it('should draw on a move after holding still mid-drag', () => {
      const { canvas, render } = createIdleScene();

      sendPointer(canvas, 'pointerdown', 100, 100);
      sendPointer(canvas, 'pointermove', 140, 100);
      runToIdle();
      render.mockClear();
      sendPointer(canvas, 'pointermove', 180, 100);
      runToIdle();

      expect(render).toHaveBeenCalled();
    });

    it('should not draw on a hover', () => {
      const { canvas } = createIdleScene();

      sendPointer(canvas, 'pointermove', 140, 100, { buttons: 0 });

      expect(frames.size).toBe(0);
    });

    it('should finish the glide after a drag before stopping', () => {
      const { canvas, handle } = createIdleScene();
      const before = handle.getCameraLatLon().lon;

      sendPointer(canvas, 'pointerdown', 100, 100);
      sendPointer(canvas, 'pointermove', 200, 100);
      sendPointer(canvas, 'pointerup', 200, 100, { buttons: 0 });
      runToIdle();

      // A drag of the canvas's height is one full turn, so 100px of 600 is 60°.
      expect(Math.abs(handle.getCameraLatLon().lon - before)).toBeCloseTo(
        60,
        2
      );
    });

    it('should leave no glide behind after a drag into a pole', () => {
      const { canvas, handle } = createIdleScene();

      sendPointer(canvas, 'pointerdown', 100, 0);
      sendPointer(canvas, 'pointermove', 100, 600);
      sendPointer(canvas, 'pointerup', 100, 600, { buttons: 0 });
      runToIdle();
      handle.rotateBy({ deltaPolar: 1 });
      runToIdle();

      // One radian down from the north pole, with nothing pulling it back.
      expect(handle.getCameraLatLon().lat).toBeCloseTo(90 - 180 / Math.PI, 1);
    });

    it('should draw once for a drag move under reduced motion', () => {
      const { canvas } = createIdleScene({ reducedMotion: true });

      sendPointer(canvas, 'pointerdown', 100, 0);
      sendPointer(canvas, 'pointermove', 100, 600);

      expect(runToIdle()).toBe(1);
    });

    it('should stay paused when a texture arrives', () => {
      deferTextures = true;
      const { handle, render } = createIdleScene({ reducedMotion: true });
      handle.pause();

      pendingTextures.shift()?.();
      expect(frames.size).toBe(0);

      handle.resume();
      runToIdle();
      expect(render).toHaveBeenCalled();
    });

    it('should call onFrame after each frame is drawn', () => {
      const onFrame = vi.fn();
      const { handle, render } = createIdleScene({ onFrame });
      onFrame.mockClear();

      handle.rotateBy({ deltaAzimuth: 0.1 });
      runToIdle();

      expect(onFrame.mock.calls.length).toBe(render.mock.calls.length);
      expect(onFrame.mock.invocationCallOrder[0]).toBeGreaterThan(
        render.mock.invocationCallOrder[0]
      );
    });

    it('should cancel the pending frame on dispose', () => {
      const { handle } = createIdleScene();
      handle.rotateBy({ deltaAzimuth: 0.1 });

      handle.dispose();
      expect(frames.size).toBe(0);

      handle.resume();
      expect(frames.size).toBe(0);
    });
  });
});
