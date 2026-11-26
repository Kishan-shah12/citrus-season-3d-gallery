import * as THREE from 'three';
import {
  PRINTS,
  SHEET_H,
  SHEET_W,
  isPortraitSmallScreen,
  isSmallScreen,
  prefersReducedMotion,
} from '../data/prints';

export const R = 18;
export const RIN = 12.2;
export const WALL_H = 6.2;
export const PW = 1.36;
export const PH = (1.36 * 763) / 567;
export const PY = 1.95;
export const OUTER_COUNT = 36;
export const INNER_COUNT = 24;
export const STEP = (Math.PI * 2) / OUTER_COUNT;

export interface CameraPose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

export interface PrintSlotData {
  printIndex: number;
  wall: 'outer' | 'inner';
  angle: number;
  slotIndex: number;
  mesh: THREE.Mesh;
  group: THREE.Group;
}

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface GalleryCallbacks {
  onFocusChange: (slot: PrintSlotData | null) => void;
  onOpenPrint: (printIndex: number, rect: ScreenRect) => void;
  onPillUpdate: (
    visible: boolean,
    x: number,
    y: number,
    printIndex: number | null
  ) => void;
  onHoverChange: (hovering: boolean) => void;
  onDragChange: (dragging: boolean) => void;
}

interface GlideState {
  startTime: number;
  duration: number;
  from: CameraPose;
  to: CameraPose;
  onComplete?: () => void;
}

interface IntroState {
  active: boolean;
  started: boolean;
  startTime: number;
  duration: number;
  fromTh: number;
  fromR: number;
}

function getWalkOffset(): number {
  return isPortraitSmallScreen() ? 0.14 + 0.9 * STEP : 0.14;
}

function getBaseWalkPose(th: number): CameraPose {
  if (isPortraitSmallScreen()) {
    return { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 };
  }
  return { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
}

function getFocusPose(slot: PrintSlotData, th: number): CameraPose {
  const portraitSmall = isPortraitSmallScreen();
  if (slot.wall === 'outer') {
    return {
      th,
      r: portraitSmall ? R - 5.2 : R - 4.26,
      yaw: Math.PI / 2,
      y: portraitSmall ? PY - 1.05 : PY - 0.52,
      pitch: 0,
    };
  }
  return {
    th,
    r: portraitSmall ? RIN + 5.2 : RIN + 4.26,
    yaw: -Math.PI / 2,
    y: portraitSmall ? PY - 1.05 : PY - 0.52,
    pitch: 0,
  };
}

function shortestAngleNear(angle: number, reference: number): number {
  let a = angle;
  while (a - reference > Math.PI) a -= Math.PI * 2;
  while (a - reference < -Math.PI) a += Math.PI * 2;
  return a;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function makeVerticalGradientTexture(
  stops: ReadonlyArray<[number, string]>
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [pos, col] of stops) {
    grad.addColorStop(pos, col);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeFloorTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EDD6B0';
  ctx.fillRect(0, 0, size, size);
  const half = size / 2;
  const grad = ctx.createRadialGradient(
    half,
    half,
    (half * RIN) / R,
    half,
    half,
    half
  );
  grad.addColorStop(0, '#EDD6B0');
  grad.addColorStop(0.55, '#F3E1C3');
  grad.addColorStop(1, '#EFDAB8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRadialPlaneTexture(
  color: string,
  solidStop: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, color);
  grad.addColorStop(solidStop, color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawLabelCanvas(
  canvas: HTMLCanvasElement,
  artist: string,
  title: string,
  year: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#3A3550';
  ctx.font = '500 58px "Newsreader", Georgia, serif';
  ctx.fillText(artist, 30, 82);

  ctx.fillStyle = '#3A3550';
  ctx.font = 'italic 400 54px "Newsreader", Georgia, serif';
  ctx.fillText(title, 30, 150);

  ctx.fillStyle = 'rgba(58, 53, 80, 0.7)';
  ctx.font = '400 30px "DM Mono", ui-monospace, monospace';
  ctx.fillText(`${year} · PRINT`, 30, 215);
}

// Pre-allocated math helpers for zero-GC per-frame updates
const _cornerVec = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

export class GalleryScene {
  private container: HTMLElement;
  private callbacks: GalleryCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private slots: PrintSlotData[] = [];
  private outerSlots: PrintSlotData[] = [];
  private pickables: THREE.Mesh[] = [];
  private printMaterials: THREE.MeshBasicMaterial[] = [];
  private printTextures: THREE.Texture[] = [];
  private labelCanvases: HTMLCanvasElement[] = [];
  private labelTextures: THREE.CanvasTexture[] = [];
  private sharedDisposables: Array<{ dispose: () => void }> = [];

  private pose: CameraPose;
  private walkTarget: number;
  private focusedSlot: PrintSlotData | null = null;
  private glide: GlideState | null = null;
  private intro: IntroState;

  private isPaused = false;
  private isDisposed = false;
  private frameId = 0;
  private lastTime = 0;

  // Pointer drag / hover state
  private pointerDown = false;
  private dragging = false;
  private downX = 0;
  private downY = 0;
  private downTarget = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastHoverCheck = 0;
  private hoveredSlot: PrintSlotData | null = null;
  private pillVisible = false;

  constructor(container: HTMLElement, callbacks: GalleryCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.domElement.className = 'gallery-canvas';

    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#FFF9EC');
    this.scene.fog = new THREE.Fog('#FFF9EC', 10, 46);

    this.camera = new THREE.PerspectiveCamera(
      width >= height ? 56 : 70,
      width / Math.max(height, 1),
      0.05,
      100
    );

    // Reference lights (added as specified)
    this.scene.add(new THREE.HemisphereLight(0xfffdf6, 0xe9cfa6, 1.55));
    this.scene.add(new THREE.AmbientLight(0xfff6e6, 0.55));

    const startD = getWalkOffset();
    const baseWalk = getBaseWalkPose(startD);
    this.walkTarget = startD;

    const reduced = prefersReducedMotion();
    this.intro = {
      active: !reduced,
      started: reduced,
      startTime: 0,
      duration: 1400,
      fromTh: baseWalk.th + 0.16,
      fromR: baseWalk.r - 0.35,
    };

    this.pose = reduced
      ? { ...baseWalk }
      : {
          ...baseWalk,
          th: this.intro.fromTh,
          r: this.intro.fromR,
        };

    this.buildRoom();
    this.buildPrints();
    this.applyCameraPose(this.pose);

    this.bindEvents();
    this.lastTime = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private buildRoom(): void {
    // Outer wall
    const outerWallGeo = new THREE.CylinderGeometry(R, R, WALL_H, 160, 1, true);
    const outerWallTex = makeVerticalGradientTexture([
      [0, '#F5EBD8'],
      [0.2, '#FBF3E3'],
      [0.6, '#FBF3E3'],
      [0.86, '#F8EDD9'],
      [1, '#EFDFC4'],
    ]);
    const outerWallMat = new THREE.MeshBasicMaterial({
      map: outerWallTex,
      side: THREE.BackSide,
    });
    const outerWall = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWall.position.y = 3.1;
    this.scene.add(outerWall);

    // Inner pillar
    const innerPillarGeo = new THREE.CylinderGeometry(
      RIN,
      RIN,
      WALL_H,
      120,
      1,
      true
    );
    const innerPillarTex = makeVerticalGradientTexture([
      [0, '#F7EEDD'],
      [0.3, '#FFFAF0'],
      [0.8, '#FDF5E6'],
      [1, '#F1E1C6'],
    ]);
    const innerPillarMat = new THREE.MeshBasicMaterial({
      map: innerPillarTex,
      side: THREE.FrontSide,
    });
    const innerPillar = new THREE.Mesh(innerPillarGeo, innerPillarMat);
    innerPillar.position.y = 3.1;
    this.scene.add(innerPillar);

    // Floor
    const floorGeo = new THREE.CircleGeometry(R, 160);
    const floorTex = makeFloorTexture();
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    this.scene.add(floor);

    // Ceiling
    const ceilGeo = new THREE.CircleGeometry(R, 160);
    const ceilMat = new THREE.MeshBasicMaterial({
      color: '#FAF1E0',
      side: THREE.BackSide,
    });
    const ceiling = new THREE.Mesh(ceilGeo, ceilMat);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.y = WALL_H;
    this.scene.add(ceiling);

    this.sharedDisposables.push(
      outerWallGeo,
      outerWallTex,
      outerWallMat,
      innerPillarGeo,
      innerPillarTex,
      innerPillarMat,
      floorGeo,
      floorTex,
      floorMat,
      ceilGeo,
      ceilMat
    );
  }

  private buildPrints(): void {
    const haloGeo = new THREE.PlaneGeometry(2.1 * PW, 1.75 * PH);
    const haloTex = makeRadialPlaneTexture('rgba(255,255,255,0.95)', 0.35);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const shadowGeo = new THREE.PlaneGeometry(1.25 * PW, 1.18 * PH);
    const shadowTex = makeRadialPlaneTexture('rgba(120,90,50,0.28)', 0.25);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });

    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const frameMat = new THREE.MeshBasicMaterial({ color: '#D3AA72' });

    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

    this.sharedDisposables.push(
      haloGeo,
      haloTex,
      haloMat,
      shadowGeo,
      shadowTex,
      shadowMat,
      frameGeo,
      frameMat,
      printGeo,
      labelGeo
    );

    // Create 9 unique print materials & label materials
    const labelMaterials: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < PRINTS.length; i++) {
      const p = PRINTS[i];
      const mat = new THREE.MeshBasicMaterial({ color: '#F6EAD8' });
      this.printMaterials.push(mat);
      this.sharedDisposables.push(mat);

      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 640;
      labelCanvas.height = 260;
      drawLabelCanvas(labelCanvas, p.artist, p.title, p.year);
      const labelTex = new THREE.CanvasTexture(labelCanvas);
      labelTex.colorSpace = THREE.SRGBColorSpace;
      labelTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      labelTex.needsUpdate = true;
      this.labelCanvases.push(labelCanvas);
      this.labelTextures.push(labelTex);

      const labelMat = new THREE.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
      });
      labelMaterials.push(labelMat);
      this.sharedDisposables.push(labelTex, labelMat);
    }

    const addSlot = (
      wall: 'outer' | 'inner',
      angle: number,
      printIndex: number,
      slotIndex: number
    ) => {
      const group = new THREE.Group();
      const radius = wall === 'outer' ? 17.98 : 12.22;
      const gx = radius * Math.cos(angle);
      const gz = radius * Math.sin(angle);
      group.position.set(gx, 0, gz);
      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(gx * 2, 0, gz * 2);
      }

      // 1. Halo
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(0, PY + 0.05, 0.005);
      group.add(halo);

      // 2. Shadow
      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PY - 0.06, 0.01);
      group.add(shadow);

      // 3. Frame
      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      group.add(frame);

      // 4. Print plane
      const printMesh = new THREE.Mesh(
        printGeo,
        this.printMaterials[printIndex]
      );
      printMesh.position.set(0, PY, 0.077);
      group.add(printMesh);

      // 5. Label
      const label = new THREE.Mesh(labelGeo, labelMaterials[printIndex]);
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      group.add(label);

      const slot: PrintSlotData = {
        printIndex,
        wall,
        angle,
        slotIndex,
        mesh: printMesh,
        group,
      };
      printMesh.userData.slot = slot;

      this.scene.add(group);
      this.slots.push(slot);
      if (wall === 'outer') {
        this.outerSlots.push(slot);
      }
      this.pickables.push(printMesh);
    };

    // Outer (right) wall: 36 prints
    for (let s = 0; s < OUTER_COUNT; s++) {
      const angle = (s * Math.PI * 2) / OUTER_COUNT;
      addSlot('outer', angle, s % 9, s);
    }

    // Inner (left) wall: 24 prints
    for (let k = 0; k < INNER_COUNT; k++) {
      const angle = ((k + 0.5) * Math.PI * 2) / INNER_COUNT;
      addSlot('inner', angle, (k + 4) % 9, k);
    }
  }

  public setArtworkImage(image: HTMLImageElement): void {
    if (this.isDisposed) return;

    // Clean up any previous print textures
    for (const tex of this.printTextures) {
      tex.dispose();
    }
    this.printTextures = [];

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const baseTex = new THREE.Texture(image);
    baseTex.colorSpace = THREE.SRGBColorSpace;
    baseTex.wrapS = THREE.ClampToEdgeWrapping;
    baseTex.wrapT = THREE.ClampToEdgeWrapping;

    for (let i = 0; i < PRINTS.length; i++) {
      const { x, y, w, h } = PRINTS[i].crop;
      const tex = baseTex.clone();
      tex.image = image;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.repeat.set(w / SHEET_W, h / SHEET_H);
      tex.offset.set(x / SHEET_W, 1 - (y + h) / SHEET_H);
      tex.needsUpdate = true;

      this.printTextures.push(tex);
      const mat = this.printMaterials[i];
      mat.color.set('#FFFFFF');
      mat.map = tex;
      mat.needsUpdate = true;
    }
    baseTex.dispose();
  }

  public refreshLabels(): void {
    if (this.isDisposed) return;
    for (let i = 0; i < PRINTS.length; i++) {
      const p = PRINTS[i];
      drawLabelCanvas(this.labelCanvases[i], p.artist, p.title, p.year);
      this.labelTextures[i].needsUpdate = true;
    }
  }

  public startIntro(): void {
    if (this.intro.started) return;
    this.intro.started = true;
    if (prefersReducedMotion()) {
      this.intro.active = false;
      this.pose = getBaseWalkPose(this.walkTarget);
      this.applyCameraPose(this.pose);
      return;
    }
    this.intro.active = true;
    this.intro.startTime = performance.now();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.hidePill();
      this.callbacks.onHoverChange(false);
    }
  }

  public stepArrow(direction: 1 | -1): void {
    if (this.isPaused) return;
    if (this.focusedSlot) {
      this.stepBack();
      return;
    }
    this.cancelIntroIfActive();
    const D = getWalkOffset();
    this.walkTarget =
      (Math.round((this.walkTarget - D) / STEP) - direction) * STEP + D;
    if (prefersReducedMotion()) {
      this.pose.th = this.walkTarget;
      this.applyCameraPose(this.pose);
    }
  }

  public focusSlot(slot: PrintSlotData): void {
    this.cancelIntroIfActive();
    const targetTh = shortestAngleNear(slot.angle, this.pose.th);
    const toPose = getFocusPose(slot, targetTh);

    this.focusedSlot = slot;
    this.callbacks.onFocusChange(slot);

    if (prefersReducedMotion()) {
      this.glide = null;
      this.pose = { ...toPose };
      this.applyCameraPose(this.pose);
      this.updateMobilePill();
      return;
    }

    this.glide = {
      startTime: performance.now(),
      duration: 950,
      from: { ...this.pose },
      to: toPose,
      onComplete: () => {
        if (isSmallScreen()) {
          this.updateMobilePill();
        } else if (this.focusedSlot && this.lastPointerX > 0) {
          const hit = this.raycastAt(this.lastPointerX, this.lastPointerY);
          this.hoveredSlot = hit;
          this.callbacks.onHoverChange(hit !== null);
          if (hit === this.focusedSlot) {
            this.pillVisible = true;
            this.callbacks.onPillUpdate(
              true,
              this.lastPointerX,
              this.lastPointerY,
              this.focusedSlot.printIndex
            );
          }
        }
      },
    };
  }

  public focusNearestOuterPrint(printIndex: number): void {
    this.cancelIntroIfActive();
    let bestSlot: PrintSlotData | null = null;
    let bestDist = Infinity;

    for (const slot of this.outerSlots) {
      if (slot.printIndex !== printIndex) continue;
      const candidateTh = shortestAngleNear(slot.angle, this.pose.th);
      const dist = Math.abs(candidateTh - this.pose.th);
      if (dist < bestDist) {
        bestDist = dist;
        bestSlot = slot;
      }
    }

    if (bestSlot) {
      this.focusSlot(bestSlot);
    }
  }

  public stepBack(): void {
    if (!this.focusedSlot) return;
    const D = getWalkOffset();
    const targetTh = this.pose.th + D;
    this.walkTarget = targetTh;
    this.focusedSlot = null;
    this.hidePill();
    this.callbacks.onFocusChange(null);

    const toPose = getBaseWalkPose(targetTh);

    if (prefersReducedMotion()) {
      this.glide = null;
      this.pose = { ...toPose };
      this.applyCameraPose(this.pose);
      return;
    }

    this.glide = {
      startTime: performance.now(),
      duration: 950,
      from: { ...this.pose },
      to: toPose,
    };
  }

  public isFocused(): boolean {
    return this.focusedSlot !== null;
  }

  public getFocusedSlot(): PrintSlotData | null {
    return this.focusedSlot;
  }

  public openFocusedPrint(): void {
    if (!this.focusedSlot) return;
    const rect = this.getMeshScreenRect(this.focusedSlot.mesh);
    this.hidePill();
    this.callbacks.onOpenPrint(this.focusedSlot.printIndex, rect);
  }

  public getMeshScreenRect(mesh: THREE.Mesh): ScreenRect {
    this.camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true, false);

    const hw = PW / 2;
    const hh = PH / 2;
    const corners: ReadonlyArray<[number, number]> = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];

    const w = window.innerWidth;
    const h = window.innerHeight;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const [cx, cy] of corners) {
      _cornerVec.set(cx, cy, 0).applyMatrix4(mesh.matrixWorld).project(this.camera);
      const sx = (_cornerVec.x * 0.5 + 0.5) * w;
      const sy = (-_cornerVec.y * 0.5 + 0.5) * h;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    return {
      left: minX,
      top: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
    };
  }

  private cancelIntroIfActive(): void {
    if (this.intro.active) {
      this.intro.active = false;
      this.intro.started = true;
    }
  }

  private applyCameraPose(p: CameraPose): void {
    const cosTh = Math.cos(p.th);
    const sinTh = Math.sin(p.th);

    const px = p.r * cosTh;
    const py = p.y;
    const pz = p.r * sinTh;

    // Forward tangent (sin th, 0, -cos th), outward normal (cos th, 0, sin th)
    const cosYaw = Math.cos(p.yaw);
    const sinYaw = Math.sin(p.yaw);

    const dx = cosYaw * sinTh + sinYaw * cosTh;
    const dz = cosYaw * -cosTh + sinYaw * sinTh;

    this.camera.position.set(px, py, pz);
    this.camera.lookAt(px + dx, py + p.pitch, pz + dz);
  }

  private raycastAt(clientX: number, clientY: number): PrintSlotData | null {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w <= 0 || h <= 0) return null;

    _pointerNdc.set((clientX / w) * 2 - 1, -(clientY / h) * 2 + 1);
    _raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = _raycaster.intersectObjects(this.pickables, false);
    if (hits.length === 0) return null;
    const slot = hits[0].object.userData.slot as PrintSlotData | undefined;
    return slot ?? null;
  }

  private hidePill(): void {
    if (this.pillVisible) {
      this.pillVisible = false;
      this.callbacks.onPillUpdate(false, 0, 0, null);
    }
  }

  private updateMobilePill(): void {
    if (!this.focusedSlot || this.isPaused) {
      this.hidePill();
      return;
    }
    if (isSmallScreen()) {
      const rect = this.getMeshScreenRect(this.focusedSlot.mesh);
      this.pillVisible = true;
      this.callbacks.onPillUpdate(
        true,
        rect.left + rect.width / 2,
        rect.top + rect.height * 0.55,
        this.focusedSlot.printIndex
      );
    }
  }

  private handleWheel = (e: WheelEvent): void => {
    if (this.isPaused) return;
    e.preventDefault();
    this.cancelIntroIfActive();

    if (this.focusedSlot) {
      this.stepBack();
      return;
    }

    let delta = e.deltaY;
    if (e.deltaMode === 1) {
      delta *= 33;
    } else if (e.deltaMode === 2) {
      delta *= window.innerHeight;
    }

    this.walkTarget -= delta * 0.0016;
    if (prefersReducedMotion()) {
      this.pose.th = this.walkTarget;
      this.applyCameraPose(this.pose);
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.isPaused || e.button !== 0) return;
    this.pointerDown = true;
    this.dragging = false;
    this.downX = e.clientX;
    this.downY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.downTarget = this.walkTarget;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isPaused) return;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.pointerDown) {
      const dx = e.clientX - this.downX;
      const dy = e.clientY - this.downY;
      if (!this.dragging && Math.hypot(dx, dy) > 6) {
        this.dragging = true;
        this.callbacks.onDragChange(true);
        this.cancelIntroIfActive();
        if (this.focusedSlot) {
          this.stepBack();
          this.downTarget = this.walkTarget;
          this.downX = e.clientX;
          this.downY = e.clientY;
          return;
        }
      }
      if (this.dragging) {
        const primary = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const sensitivity = isSmallScreen() ? 0.0042 : 0.0022;
        this.walkTarget = this.downTarget + primary * sensitivity;
        if (prefersReducedMotion()) {
          this.pose.th = this.walkTarget;
          this.applyCameraPose(this.pose);
        }
        return;
      }
    }

    // Hover raycasting (throttled lightly for smooth performance)
    if (e.pointerType === 'mouse') {
      const now = performance.now();
      if (now - this.lastHoverCheck > 32) {
        this.lastHoverCheck = now;
        const hit = this.raycastAt(e.clientX, e.clientY);
        this.hoveredSlot = hit;
        this.callbacks.onHoverChange(hit !== null);
      }

      if (
        this.focusedSlot &&
        !isSmallScreen() &&
        this.hoveredSlot === this.focusedSlot
      ) {
        this.pillVisible = true;
        this.callbacks.onPillUpdate(
          true,
          e.clientX,
          e.clientY,
          this.focusedSlot.printIndex
        );
      } else if (!isSmallScreen()) {
        this.hidePill();
      }
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.pointerDown) return;
    const wasDragging = this.dragging;
    this.pointerDown = false;
    this.dragging = false;
    this.callbacks.onDragChange(false);

    if (this.isPaused || wasDragging) return;

    const hit = this.raycastAt(e.clientX, e.clientY);
    if (hit) {
      if (this.focusedSlot === hit) {
        const rect = this.getMeshScreenRect(hit.mesh);
        this.hidePill();
        this.callbacks.onOpenPrint(hit.printIndex, rect);
      } else {
        this.focusSlot(hit);
      }
    } else if (this.focusedSlot) {
      this.stepBack();
    }
  };

  private handlePointerLeave = (): void => {
    if (this.pointerDown) {
      this.pointerDown = false;
      this.dragging = false;
      this.callbacks.onDragChange(false);
    }
    this.hoveredSlot = null;
    this.callbacks.onHoverChange(false);
    if (!isSmallScreen()) {
      this.hidePill();
    }
  };

  private handleResize = (): void => {
    const width = window.innerWidth;
    const height = Math.max(window.innerHeight, 1);
    this.camera.fov = width >= height ? 56 : 70;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );

    if (!this.glide && !this.intro.active) {
      if (this.focusedSlot) {
        this.pose = getFocusPose(this.focusedSlot, this.pose.th);
        this.applyCameraPose(this.pose);
        this.updateMobilePill();
      } else {
        const walk = getBaseWalkPose(this.pose.th);
        this.pose.r = walk.r;
        this.pose.yaw = walk.yaw;
        this.pose.y = walk.y;
        this.pose.pitch = walk.pitch;
        this.applyCameraPose(this.pose);
      }
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.cancelScheduledTick();
  };

  private handleContextRestored = (): void => {
    this.lastTime = performance.now();
    this.scheduleNextTick();
  };

  private bindEvents(): void {
    const el = this.renderer.domElement;
    el.addEventListener('wheel', this.handleWheel, { passive: false });
    el.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('pointerleave', this.handlePointerLeave);
    window.addEventListener('resize', this.handleResize);
    el.addEventListener('webglcontextlost', this.handleContextLost, false);
    el.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
      false
    );
  }

  private cancelScheduledTick(): void {
    if (this.isSoftwareGl) {
      window.clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.frameId = 0;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextTick(): void {
    if (this.isDisposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.isDisposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (!this.isPaused) {
      if (this.intro.active && this.intro.started) {
        const t = Math.min(1, (now - this.intro.startTime) / this.intro.duration);
        const ease = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        const walk = getBaseWalkPose(this.walkTarget);
        this.pose.th = this.intro.fromTh + (walk.th - this.intro.fromTh) * ease;
        this.pose.r = this.intro.fromR + (walk.r - this.intro.fromR) * ease;
        this.pose.yaw = walk.yaw;
        this.pose.y = walk.y;
        this.pose.pitch = walk.pitch;
        if (t >= 1) {
          this.intro.active = false;
        }
      } else if (this.glide) {
        const t = Math.min(
          1,
          (now - this.glide.startTime) / this.glide.duration
        );
        const eTh = 1 - Math.pow(1 - t, 4); // quartic ease-out
        const eYaw = 1 - Math.pow(1 - t, 2); // quadratic ease-out
        const eOther = 1 - Math.pow(1 - t, 3); // cubic ease-out

        const { from, to } = this.glide;
        this.pose.th = from.th + (to.th - from.th) * eTh;
        this.pose.yaw = from.yaw + (to.yaw - from.yaw) * eYaw;
        this.pose.r = from.r + (to.r - from.r) * eOther;
        this.pose.y = from.y + (to.y - from.y) * eOther;
        this.pose.pitch = from.pitch + (to.pitch - from.pitch) * eOther;

        if (t >= 1) {
          const cb = this.glide.onComplete;
          this.glide = null;
          if (cb) cb();
        }
      } else if (!this.focusedSlot) {
        // Exponential follow with tau = 0.36s
        const alpha = prefersReducedMotion() ? 1 : 1 - Math.exp(-dt / 0.36);
        this.pose.th += (this.walkTarget - this.pose.th) * alpha;

        // Keep other pose values aligned with responsive walk pose
        const walk = getBaseWalkPose(this.pose.th);
        this.pose.r += (walk.r - this.pose.r) * alpha;
        this.pose.yaw += (walk.yaw - this.pose.yaw) * alpha;
        this.pose.y += (walk.y - this.pose.y) * alpha;
        this.pose.pitch += (walk.pitch - this.pose.pitch) * alpha;
      }

      this.applyCameraPose(this.pose);

      // Update mobile pill smoothly during focus glide
      if (this.focusedSlot && isSmallScreen()) {
        this.updateMobilePill();
      } else if (
        this.focusedSlot &&
        !isSmallScreen() &&
        this.pillVisible &&
        this.lastPointerX > 0
      ) {
        // Keep desktop pill synced if cursor stays over print
      }

      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextTick();
  };

  public dispose(): void {
    this.isDisposed = true;
    this.cancelScheduledTick();

    const el = this.renderer.domElement;
    el.removeEventListener('wheel', this.handleWheel);
    el.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    el.removeEventListener('pointerleave', this.handlePointerLeave);
    window.removeEventListener('resize', this.handleResize);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    el.removeEventListener('webglcontextrestored', this.handleContextRestored);

    for (const tex of this.printTextures) {
      tex.dispose();
    }
    for (const item of this.sharedDisposables) {
      item.dispose();
    }

    this.renderer.dispose();
    if (el.parentNode) {
      el.parentNode.removeChild(el);
    }
  }
}
