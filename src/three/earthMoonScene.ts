import * as THREE from 'three';
import { BP_DESKTOP, BP_WIDE, BP_ULTRAWIDE } from '@/utils/breakpoints';

/**
 * Sun / Earth / Moon scene for Chapter 3.
 *
 * Composition is schematic, not physically accurate: sizes and
 * distances are tuned for legibility against a dark background.
 */

export type EarthMoonSceneHandle = {
  setWithMoon: (value: boolean) => void;
  setShowEclipse: (value: boolean) => void;
  setShowFullMoon: (value: boolean) => void;
  setShowLunarEclipse: (value: boolean) => void;
  pause: () => void;
  resume: () => void;
  dispose: () => void;
} | null;

const EARTH_RADIUS = 0.7;
const MOON_RADIUS = 0.18;
const MOON_ORBIT = 2.4;
const DEFAULT_TILT_DEG = 23.5;
// Real moon orbit is tilted ~5.14° off the ecliptic. The tilt is purely
// cosmetic here — there's no shadow physics, so it doesn't affect lighting.
// It just makes the orbit ring read as a gentle ellipse instead of a flat
// horizontal line.
const ORBIT_TILT_DEG = 5;
const SUN_X = -7;
// Schematic, not physical. True ratio is ~109× Earth's radius, which
// would fill the entire view. 2.57× (1.8 / 0.7) keeps the Sun clearly
// dominant while the composition stays readable. Earth:Moon at
// 0.7 / 0.18 ≈ 3.89× is close to the real 3.67× and left unchanged.
const SUN_RADIUS = 1.8;
const SUN_HALO_SCALE = 10;
const CAMERA_FOV_DEG = 40;
// Desktop camera distance. Pulled back from the original 10 so the
// horizontal visible span is wide enough to show the Moon clear of
// the step card AND keep a good portion of the Sun disc on-screen.
// At distance 14 the Sun is ~half visible on 1280-wide viewports and
// fully visible on 1440+.
const CAMERA_DISTANCE_DESKTOP = 12;

// Desktop layout: the immersive step card sits on the right with a
// fixed max-width (34rem = 544px) plus container gutter. We shift
// the scene so the Moon's rightmost orbit position stays left of
// the card with some visual breathing room.
const CARD_OCCLUDED_PX = 544 + 48 + 32;

type ImmersiveDesktopFrame = {
  moonOffsetPx: number;
  sunX: number;
};

function getImmersiveDesktopFrame(width: number): ImmersiveDesktopFrame | null {
  if (width >= BP_ULTRAWIDE) {
    return {
      moonOffsetPx: 600,
      sunX: -9.7,
    };
  }

  if (width >= BP_WIDE) {
    return {
      moonOffsetPx: 200,
      sunX: -8.75,
    };
  }

  return null;
}

// Measure the element that drives layout. The canvas fills its parent via
// CSS (width/height: 100%), so we read the parent's content box rather than
// the canvas's own. renderer.setSize is called with updateStyle=false so the
// canvas never gets inline px dimensions that would pin clientWidth and stop
// the ResizeObserver from ever seeing a new size.
function getCanvasSize(canvas: HTMLCanvasElement) {
  const box = canvas.parentElement ?? canvas;
  return {
    width: Math.max(box.clientWidth, 1),
    height: Math.max(box.clientHeight, 1),
  };
}

function makeOrbitRing(radius: number, color: number) {
  const segments = 128;
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    points.push(
      new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius)
    );
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.1,
    gapSize: 0.08,
  });
  const line = new THREE.Line(geometry, material);
  line.computeLineDistances();
  return { line, geometry, material };
}

function makeSunHalo(position: THREE.Vector3, scale: number) {
  const texture = new THREE.CanvasTexture(createHaloCanvas());
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    color: 0xffd27a,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.position.copy(position);
  sprite.scale.set(scale, scale, 1);
  return { sprite, material, texture };
}

function createHaloCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255, 244, 204, 1)');
  grad.addColorStop(0.2, 'rgba(255, 210, 122, 0.6)');
  grad.addColorStop(0.6, 'rgba(241, 190, 50, 0.15)');
  grad.addColorStop(1, 'rgba(241, 190, 50, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createEarthCanvas(): HTMLCanvasElement {
  // Stylized earth: ocean base with a handful of dark-green landmass
  // blobs drawn at pseudo-random positions. Seeded from fixed offsets
  // so the pattern is stable across runs — rotation reads because
  // there are obvious features, not because the texture is accurate.
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const ocean = ctx.createLinearGradient(0, 0, 0, height);
  ocean.addColorStop(0, '#3a7fb5');
  ocean.addColorStop(0.5, '#4d96c8');
  ocean.addColorStop(1, '#356b9a');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, width, height);

  const blobs: Array<{
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    fill: string;
  }> = [
    { cx: 0.15, cy: 0.38, rx: 0.04, ry: 0.07, fill: '#a6cde4' },
    { cx: 0.28, cy: 0.62, rx: 0.05, ry: 0.06, fill: '#b5d6e9' },
    { cx: 0.42, cy: 0.44, rx: 0.06, ry: 0.09, fill: '#9ec4e0' },
    { cx: 0.55, cy: 0.7, rx: 0.04, ry: 0.05, fill: '#b5d6e9' },
    { cx: 0.68, cy: 0.36, rx: 0.05, ry: 0.08, fill: '#a6cde4' },
    { cx: 0.82, cy: 0.58, rx: 0.05, ry: 0.07, fill: '#9ec4e0' },
  ];

  for (const blob of blobs) {
    ctx.fillStyle = blob.fill;
    ctx.beginPath();
    ctx.ellipse(
      blob.cx * width,
      blob.cy * height,
      blob.rx * width,
      blob.ry * height,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Polar caps — light cool bands top and bottom.
  const polar = ctx.createLinearGradient(0, 0, 0, height);
  polar.addColorStop(0, 'rgba(235, 240, 248, 0.85)');
  polar.addColorStop(0.08, 'rgba(235, 240, 248, 0)');
  polar.addColorStop(0.92, 'rgba(235, 240, 248, 0)');
  polar.addColorStop(1, 'rgba(235, 240, 248, 0.85)');
  ctx.fillStyle = polar;
  ctx.fillRect(0, 0, width, height);

  return canvas;
}

export function createEarthMoonScene(
  canvas: HTMLCanvasElement,
  options: { animate?: boolean } = {}
): EarthMoonSceneHandle {
  // animate=false (reduced motion): no rAF loop. The scene renders a single
  // resting frame, repainted on step change / resize via requestRender().
  const animate = options.animate ?? true;

  if (!(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))) {
    return null;
  }

  const { width, height } = getCanvasSize(canvas);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  // updateStyle=false: let CSS (.canvas { width/height: 100% }) own the
  // display size. Writing inline px here would pin canvas.clientWidth and
  // stop the ResizeObserver from ever seeing a new size.
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b1b32);

  const camera = new THREE.PerspectiveCamera(
    CAMERA_FOV_DEG,
    width / height,
    0.1,
    200
  );

  // ── Earth-Moon system group ───────────────────────────────────────
  // Wraps the Earth, Moon, orbit ring and umbra so the whole system
  // can be translated along X without touching the Sun. fitCamera
  // shifts it on wide-aspect canvases (tablet) so Earth + Moon land
  // right of center while the Sun stays cropped at the left view edge.
  // The Sun stays in the scene directly, so its world position, halo,
  // and directional-light direction are unaffected. Declared here,
  // before fitCamera is first called, so its position can be set then.
  const systemGroup = new THREE.Group();
  scene.add(systemGroup);

  // Pick a camera distance + lookAt that fits the scene for the
  // canvas size.
  //
  // Above BP_DESKTOP the chapter is in its immersive
  // desktop layout (full-viewport sticky scene with a step card
  // overlaid on the right). The camera stays at its authored
  // distance; lookAt shifts right as the viewport widens so the
  // Moon's rightmost orbit position stays clear of the card, and
  // the Sun is allowed to run off the left edge (its halo carries
  // the composition).
  //
  // Below that threshold the chapter falls back to a sticky-sidebar
  // layout and the camera pulls back to fit the whole Sun–Earth–Moon
  // composition with margin.
  let currentSunX = SUN_X;

  const fitCamera = (w: number, h: number) => {
    const aspect = w / h;
    const fov = (CAMERA_FOV_DEG * Math.PI) / 180;

    if (w >= BP_DESKTOP) {
      const frame = getImmersiveDesktopFrame(w);
      const distance = CAMERA_DISTANCE_DESKTOP;
      const halfViewWidth = distance * Math.tan(fov / 2) * aspect;
      currentSunX = frame?.sunX ?? SUN_X;
      // Target Moon pixel offset from viewport center = left of the card.
      // Smaller wide-screen offsets keep the moon-earth system farther left,
      // so 1920px and 4K layouts preserve the intended cropped-sun framing.
      const moonOffsetPx = frame?.moonOffsetPx ?? w / 2 - CARD_OCCLUDED_PX;
      const moonOffsetWorld = (moonOffsetPx / (w / 2)) * halfViewWidth;
      const lookAtX = MOON_ORBIT - moonOffsetWorld;
      systemGroup.position.x = 0;
      // Keep the vertical camera angle the same across distances.
      camera.position.set(0, (2.5 * distance) / 10, distance);
      camera.lookAt(lookAtX, 0, 0);
      return;
    }

    // Sticky-sidebar layout (mobile + tablet, below BP_DESKTOP).
    // Sun is always cropped against the left view edge (its right limb
    // sits at the view's inline-start, matching the desktop framing).
    // Two regimes for the rest of the composition:
    //
    // 1. Narrow aspect (mobile portrait): the camera distance grows if
    //    needed to keep the Moon visible; the Earth-Moon system stays
    //    at its world origin and gets pushed toward the right naturally
    //    as the small view width is consumed by the cropped Sun.
    //
    // 2. Wide aspect (tablet landscape, iPad portrait at 30vh): the
    //    Earth-Moon system shifts right in world coordinates so Earth
    //    lands at the canvas center while the Sun stays cropped at the
    //    left view edge. Without this shift, the wider canvas would
    //    leave Earth and Moon stuck in the inline-start corner.
    //    Lighting is unaffected — sunLight is a DirectionalLight, so
    //    only its direction (target − position) matters and that's set
    //    in world space independent of the system group.
    currentSunX = SUN_X;
    const tanHalfFov = Math.tan(fov / 2);
    const MOON_RIGHT_EDGE = MOON_ORBIT + MOON_RADIUS + 0.3;
    // Default anchor: a quarter of the Sun disc shows at the left view
    // edge. Used for narrow aspects (mobile portrait) and as the
    // detection baseline for whether we're in the wide branch.
    const NARROW_VISIBLE_LEFT = SUN_X + 0.5 * SUN_RADIUS;
    const minHalfViewWidth = (MOON_RIGHT_EDGE - NARROW_VISIBLE_LEFT) / 2;
    let distance = CAMERA_DISTANCE_DESKTOP;
    let halfViewWidth = distance * tanHalfFov * aspect;
    if (halfViewWidth < minHalfViewWidth) {
      halfViewWidth = minHalfViewWidth;
      distance = halfViewWidth / (tanHalfFov * aspect);
    }
    // Wide-aspect (tablet) detection: at the narrow anchor the camera
    // lookAt would sit right of world origin. In that regime we apply
    // tablet-only nudges — show a bit more Sun and shift the Earth-Moon
    // system slightly right of canvas center — without touching mobile-
    // portrait or desktop framing.
    const wideAspect = NARROW_VISIBLE_LEFT + halfViewWidth > 0;
    const TABLET_SUN_NUDGE = 0.2;
    const TABLET_EARTH_NUDGE = 1.0;
    const visibleLeft = wideAspect
      ? NARROW_VISIBLE_LEFT - TABLET_SUN_NUDGE
      : NARROW_VISIBLE_LEFT;
    const lookAtX = visibleLeft + halfViewWidth;
    systemGroup.position.x = wideAspect ? lookAtX + TABLET_EARTH_NUDGE : 0;
    // Align camera X with lookAt so the view direction has no X
    // component. Without this, when lookAtX is far from 0 (wide-aspect
    // tablet case), the camera's up vector picks up an X tilt and
    // points at the same world Y=0 project to different canvas Y —
    // making Sun, Earth and Moon read as misaligned along the eclipse
    // axis. The desktop branch is untouched (its lookAtX stays close
    // to 0 and the tilt is negligible).
    camera.position.set(lookAtX, (2.5 * distance) / 10, distance);
    camera.lookAt(lookAtX, 0, 0);
  };

  fitCamera(width, height);

  const sunPosition = new THREE.Vector3(currentSunX, 0, 0);

  // ── Lighting ──────────────────────────────────────────────────────
  const ambientLight = new THREE.AmbientLight(0x445577, 0.25);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xfff2cc, 2.6);
  sunLight.position.copy(sunPosition);
  sunLight.target.position.set(0, 0, 0);
  scene.add(sunLight);
  scene.add(sunLight.target);

  // ── Sun ───────────────────────────────────────────────────────────
  const sunGeometry = new THREE.SphereGeometry(SUN_RADIUS, 32, 32);
  const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffe8a8 });
  const sun = new THREE.Mesh(sunGeometry, sunMaterial);
  sun.position.copy(sunPosition);
  scene.add(sun);

  const halo = makeSunHalo(sunPosition, SUN_HALO_SCALE);
  scene.add(halo.sprite);

  // ── Earth ─────────────────────────────────────────────────────────
  // precessionGroup (Y rotation — where the tilt points)
  //   tiltGroup       (Z rotation — how far tilted)
  //     earth         (spins on local Y)
  //     tiltIndicator (amber spindle along tilt axis)
  const precessionGroup = new THREE.Group();
  systemGroup.add(precessionGroup);

  const tiltGroup = new THREE.Group();
  tiltGroup.rotation.z = THREE.MathUtils.degToRad(DEFAULT_TILT_DEG);
  precessionGroup.add(tiltGroup);

  const earthTexture = new THREE.CanvasTexture(createEarthCanvas());
  earthTexture.colorSpace = THREE.SRGBColorSpace;
  earthTexture.wrapS = THREE.RepeatWrapping;
  earthTexture.wrapT = THREE.ClampToEdgeWrapping;
  earthTexture.anisotropy = 4;

  const earthGeometry = new THREE.SphereGeometry(EARTH_RADIUS, 48, 48);
  const earthMaterial = new THREE.MeshStandardMaterial({
    map: earthTexture,
    emissive: 0x0a1422,
    roughness: 0.85,
    metalness: 0.05,
  });
  const earth = new THREE.Mesh(earthGeometry, earthMaterial);
  tiltGroup.add(earth);

  const tiltGeometry = new THREE.CylinderGeometry(0.015, 0.015, 1.8, 8);
  const tiltMaterial = new THREE.MeshBasicMaterial({ color: 0xf1be32 });
  const tiltIndicator = new THREE.Mesh(tiltGeometry, tiltMaterial);
  tiltGroup.add(tiltIndicator);

  // ── Moon ──────────────────────────────────────────────────────────
  // The moon material is mutated per-step in the animation loop:
  //   • default / full moon / solar eclipse → bright silver, lit naturally
  //     by the directional sunlight (giving free phases as the moon orbits).
  //   • lunar eclipse → dim coppery base + faint red emissive, so the
  //     unlit far side stays visible against the dark background and the
  //     near side reads as warm-but-dim instead of bright silver.
  const MOON_DEFAULT_COLOR = new THREE.Color(0xd6cfc4);
  const MOON_DEFAULT_EMISSIVE = new THREE.Color(0x000000);
  // Coppery orange-red around Danjon L=2.5–3 (typical photographed blood
  // moon). The previous 0x3a1208 was Danjon L=1 territory — physically
  // possible but dark enough to read as Bordeaux against the scene's blue
  // background. Emissive stays dim so it lifts the unlit disc above the
  // background without dominating the shaded gradient.
  const MOON_BLOOD_COLOR = new THREE.Color(0x8a3e1c);
  const MOON_BLOOD_EMISSIVE = new THREE.Color(0x1c0a05);

  const moonGeometry = new THREE.SphereGeometry(MOON_RADIUS, 32, 32);
  const moonMaterial = new THREE.MeshStandardMaterial({
    color: MOON_DEFAULT_COLOR.clone(),
    emissive: MOON_DEFAULT_EMISSIVE.clone(),
    roughness: 0.9,
    metalness: 0,
  });
  const moon = new THREE.Mesh(moonGeometry, moonMaterial);
  moon.position.set(MOON_ORBIT, 0, 0);
  systemGroup.add(moon);

  // ── Orbit ring ────────────────────────────────────────────────────
  const orbitTilt = THREE.MathUtils.degToRad(ORBIT_TILT_DEG);
  const orbitRing = makeOrbitRing(MOON_ORBIT, 0x6f98a8);
  orbitRing.line.rotation.z = orbitTilt;
  systemGroup.add(orbitRing.line);

  // ── Umbra cone (solar eclipse visual) ─────────────────────────────
  // Hand-drawn shadow cone from moon toward earth, shown only during the
  // solar-eclipse step. With no shadow-mapping there's no automatic shadow
  // to render, so this stand-in conveys "moon's shadow falls on earth."
  // The Sun is wider than the Moon, so the full shadow starts as wide as the
  // Moon and narrows to a small spot on Earth. It ends just inside Earth so
  // the curved surface leaves no gap.
  const UMBRA_LENGTH = MOON_ORBIT - EARTH_RADIUS + 0.05;
  const UMBRA_SPOT_RADIUS = 0.04;
  const umbraGeometry = new THREE.CylinderGeometry(
    MOON_RADIUS,
    UMBRA_SPOT_RADIUS,
    UMBRA_LENGTH,
    24,
    1,
    true
  );
  const umbraMaterial = new THREE.MeshBasicMaterial({
    color: 0x050812,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const umbra = new THREE.Mesh(umbraGeometry, umbraMaterial);
  umbra.visible = false;
  systemGroup.add(umbra);

  // ── State ─────────────────────────────────────────────────────────
  // Start moon at +z (closer to camera, clearly off the sun-earth axis).
  // With the new counterclockwise convention, position is
  //   (cos a · R · cos tilt, cos a · R · sin tilt, -sin a · R)
  // so a = -π/2 puts the moon at world (0, 0, +R).
  let moonAngle = -Math.PI / 2;
  let showEclipse = false;
  let showFullMoon = false;
  let showLunarEclipse = false;
  let withMoon = true;
  let wobblePhase = 0;
  // Smoothly interpolated precession/tilt so transitions between
  // stable (with moon) and wobbling (without moon) aren't jarring.
  let currentPrecession = 0;
  let currentTilt = THREE.MathUtils.degToRad(DEFAULT_TILT_DEG);

  const timer = new THREE.Timer();

  // Resting pose for the static (reduced-motion) frame: no spin, no orbit,
  // no wobble. The scene snaps to this once per step change / resize.
  const STATIC_EARTH_YAW = 0.6; // fixed spin so a landmass faces the camera
  const STATIC_MOON_ANGLE = -Math.PI * -2.3; // clearly separated on the left of the Earth axis

  // Places the moon (and the solar-eclipse umbra) for the current step flags.
  // `angle` is only used by the default (non-aligned) steps; the aligned
  // steps snap the moon onto fixed ±X points on the orbit ring.
  const positionMoon = (angle: number) => {
    if (!withMoon) return;
    if (showEclipse) {
      moon.position.set(
        -MOON_ORBIT * Math.cos(orbitTilt),
        -MOON_ORBIT * Math.sin(orbitTilt),
        0
      );
      // The wide end sits at the moon, and the narrow end is UMBRA_LENGTH
      // toward earth along the moon→earth direction (cos t, sin t). Center
      // is the midpoint.
      const dirX = Math.cos(orbitTilt);
      const dirY = Math.sin(orbitTilt);
      umbra.position.set(
        (UMBRA_LENGTH / 2 - MOON_ORBIT) * dirX,
        (UMBRA_LENGTH / 2 - MOON_ORBIT) * dirY,
        0
      );
      // Default axis is +Y; rotating around Z by π/2 + tilt puts the wide
      // (+Y) end at the moon and the narrow end at earth.
      umbra.rotation.set(0, 0, Math.PI / 2 + orbitTilt);
      umbra.visible = true;
    } else if (showFullMoon || showLunarEclipse) {
      moon.position.set(
        MOON_ORBIT * Math.cos(orbitTilt),
        MOON_ORBIT * Math.sin(orbitTilt),
        0
      );
      umbra.visible = false;
    } else {
      moon.position.set(
        Math.cos(angle) * MOON_ORBIT * Math.cos(orbitTilt),
        Math.cos(angle) * MOON_ORBIT * Math.sin(orbitTilt),
        -Math.sin(angle) * MOON_ORBIT
      );
      umbra.visible = false;
    }
  };

  // Lunar eclipse is the only case that needs a material override — there's
  // no shadow-mapping, so without this the moon would still look bright
  // silver at the eclipse position. Dim coppery base + faint red emissive
  // reads as a "blood moon" against the dark background while keeping the
  // silhouette solid.
  const applyMoonAppearance = () => {
    if (showLunarEclipse) {
      moonMaterial.color.copy(MOON_BLOOD_COLOR);
      moonMaterial.emissive.copy(MOON_BLOOD_EMISSIVE);
    } else {
      moonMaterial.color.copy(MOON_DEFAULT_COLOR);
      moonMaterial.emissive.copy(MOON_DEFAULT_EMISSIVE);
    }
  };

  const renderFrame = () => {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.1);

    // Earth spin (local Y of tiltGroup).
    earth.rotation.y += 0.25 * dt;

    // ── Earth wobble ────────────────────────────────────────────────
    // With moon: tilt locked at 23.5°, precession at 0.
    // Without moon: tilt wanders 14.5°–32.5° (a ~20° band, matching the
    // newer simulations the prose describes) and precession sweeps around.
    let targetPrecession: number;
    let targetTilt: number;
    if (withMoon) {
      targetPrecession = 0;
      targetTilt = THREE.MathUtils.degToRad(DEFAULT_TILT_DEG);
    } else {
      wobblePhase += dt;
      targetPrecession = wobblePhase * 0.25;
      const tiltDeg = DEFAULT_TILT_DEG + Math.sin(wobblePhase * 0.45) * 9;
      targetTilt = THREE.MathUtils.degToRad(tiltDeg);
    }
    // Ease toward targets. Even in wobble mode the targets themselves
    // are changing every frame, so this ease just smooths the handoff
    // at step transitions rather than lagging the animation.
    const ease = 1 - Math.exp(-dt * 4);
    currentPrecession += (targetPrecession - currentPrecession) * ease;
    currentTilt += (targetTilt - currentTilt) * ease;
    precessionGroup.rotation.y = currentPrecession;
    tiltGroup.rotation.z = currentTilt;

    // Advance the orbit only for the default (non-aligned) steps.
    if (withMoon && !showEclipse && !showFullMoon && !showLunarEclipse) {
      moonAngle += 0.09 * dt;
    }
    positionMoon(moonAngle);
    applyMoonAppearance();

    renderer.render(scene, camera);
  };

  // Single resting frame for reduced motion. Earth sits at its nominal 23.5°
  // tilt even on the "without moon" step — the instability there is carried
  // by the prose, not by freezing on an arbitrary mid-wobble pose.
  const renderStatic = () => {
    earth.rotation.y = STATIC_EARTH_YAW;
    currentPrecession = 0;
    currentTilt = THREE.MathUtils.degToRad(DEFAULT_TILT_DEG);
    precessionGroup.rotation.y = currentPrecession;
    tiltGroup.rotation.z = currentTilt;
    positionMoon(STATIC_MOON_ANGLE);
    applyMoonAppearance();
    renderer.render(scene, camera);
  };

  // Setters and the resize observer call this to repaint the static frame.
  // In animated mode the loop already repaints, so this is a no-op there.
  const requestRender = () => {
    if (!animate) renderStatic();
  };

  const resizeObserver = new ResizeObserver(() => {
    const nextSize = getCanvasSize(canvas);
    renderer.setSize(nextSize.width, nextSize.height, false);
    camera.aspect = nextSize.width / nextSize.height;
    camera.updateProjectionMatrix();
    fitCamera(nextSize.width, nextSize.height);
    sunPosition.set(currentSunX, 0, 0);
    sun.position.copy(sunPosition);
    halo.sprite.position.copy(sunPosition);
    sunLight.position.copy(sunPosition);
    requestRender();
  });
  resizeObserver.observe(canvas.parentElement ?? canvas);

  let isLoopRunning = false;

  const resume = () => {
    if (!animate) {
      // Reduced motion: no loop, just (re)paint the resting frame.
      renderStatic();
      return;
    }
    if (isLoopRunning) {
      return;
    }

    isLoopRunning = true;
    // Drops the paused time, so the first frame doesn't jump ahead.
    timer.reset();
    renderer.setAnimationLoop(renderFrame);
  };

  const pause = () => {
    if (!animate) {
      return;
    }
    if (!isLoopRunning) {
      return;
    }

    isLoopRunning = false;
    renderer.setAnimationLoop(null);
  };

  resume();

  return {
    setWithMoon(value: boolean) {
      withMoon = value;
      moon.visible = value;
      orbitRing.line.visible = value;
      if (!value) umbra.visible = false;
      if (value) wobblePhase = 0;
      requestRender();
    },
    setShowEclipse(value: boolean) {
      showEclipse = value;
      if (value) {
        showFullMoon = false;
        showLunarEclipse = false;
      }
      if (!value) umbra.visible = false;
      requestRender();
    },
    setShowFullMoon(value: boolean) {
      showFullMoon = value;
      if (value) {
        showEclipse = false;
        showLunarEclipse = false;
      }
      requestRender();
    },
    setShowLunarEclipse(value: boolean) {
      showLunarEclipse = value;
      if (value) {
        showEclipse = false;
        showFullMoon = false;
      }
      requestRender();
    },
    pause,
    resume,
    dispose() {
      pause();
      resizeObserver.disconnect();
      sunGeometry.dispose();
      earthGeometry.dispose();
      earthTexture.dispose();
      moonGeometry.dispose();
      tiltGeometry.dispose();
      umbraGeometry.dispose();
      sunMaterial.dispose();
      earthMaterial.dispose();
      moonMaterial.dispose();
      tiltMaterial.dispose();
      umbraMaterial.dispose();
      orbitRing.geometry.dispose();
      orbitRing.material.dispose();
      halo.material.dispose();
      halo.texture.dispose();
      renderer.dispose();
    },
  };
}
