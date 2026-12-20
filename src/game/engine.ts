import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import { createDivyanshuCharacter, type ArticulatedCharacter } from './models/divyanshu';
import { createVehicle, type VehicleInstance } from './models/vehicles';
import { buildCityWorld, type ColliderBox, type WorldRefs } from './models/world';
import { createTextureLibrary, type TextureLibrary } from './textures';
import {
  CAR_SPECS,
  DEFAULT_CUSTOMIZATION,
  FOOTWEAR_CATALOG,
  type CameraMode,
  type CharacterCustomization,
  type GamePhase,
  type HudSnapshot,
  type InteractPrompt,
  type TimePreset,
  type WeatherType,
} from './types';

// Reusable module-scope math temporaries (zero per-frame GC)
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _skyCol = new THREE.Color();
const _fogCol = new THREE.Color();
const _sunCol = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGnd = new THREE.Color();

const TIME_CONFIGS: Record<
  TimePreset,
  {
    clockHour: number;
    sky: string;
    fog: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    nightFactor: number;
  }
> = {
  morning: {
    clockHour: 8.5,
    sky: '#a7d5f5',
    fog: '#d9ecfa',
    sunColor: '#ffe8bd',
    sunIntensity: 1.95,
    sunPos: [55, 42, 32],
    hemiSky: '#b6dcff',
    hemiGround: '#82715c',
    hemiIntensity: 0.78,
    nightFactor: 0.08,
  },
  noon: {
    clockHour: 13.0,
    sky: '#7ec0ee',
    fog: '#cfe6f7',
    sunColor: '#fff6e0',
    sunIntensity: 2.35,
    sunPos: [26, 78, 36],
    hemiSky: '#cbe8ff',
    hemiGround: '#7d6e5a',
    hemiIntensity: 0.85,
    nightFactor: 0.0,
  },
  sunset: {
    clockHour: 18.0,
    sky: '#e88b61',
    fog: '#d9886c',
    sunColor: '#ff9d5c',
    sunIntensity: 1.75,
    sunPos: [-68, 18, 22],
    hemiSky: '#f5b085',
    hemiGround: '#4e3c38',
    hemiIntensity: 0.65,
    nightFactor: 0.55,
  },
  night: {
    clockHour: 21.5,
    sky: '#101829',
    fog: '#141e33',
    sunColor: '#7ea2db',
    sunIntensity: 0.55,
    sunPos: [-32, 54, -40],
    hemiSky: '#243a63',
    hemiGround: '#1b1d26',
    hemiIntensity: 0.42,
    nightFactor: 1.0,
  },
};

export interface InputState {
  moveX: number; // -1..1
  moveY: number; // -1..1 (forward positive)
  run: boolean;
  gas: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: TextureLibrary;
  private world: WorldRefs;
  private divyanshu: ArticulatedCharacter;
  private vehicles: VehicleInstance[] = [];
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Weather particle systems
  private rainPoints: THREE.Points;
  private petalPoints: THREE.Points;
  private rainPositions: Float32Array;
  private petalPositions: Float32Array;

  // Waypoint beacon mesh in 3D world
  private waypointBeacon: THREE.Group;

  // Loop management
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private hudAccum = 0;
  private stepAccum = 0;

  // Game State
  private phase: GamePhase = 'title';
  private timePreset: TimePreset = 'noon';
  private weather: WeatherType = 'clear';
  private nightFactor = 0;
  private clockMinutes = 10 * 60 + 15;
  private wallet = 15000;
  private ownedFootwearIds: Set<string> = new Set(['snk-white', 'slp-cream']);
  private equippedFootwearId = 'snk-white';
  private customization: CharacterCustomization = { ...DEFAULT_CUSTOMIZATION };
  private cameraMode: CameraMode = 'chase';
  private waypoint: { x: number; z: number; label: string } | null = null;

  // Player state
  private px = 0;
  private py = 0;
  private pz = -14.8;
  private pyaw = Math.PI; // facing slightly toward main avenue or HQ
  private vy = 0;
  private isGrounded = true;
  private isSitting = false;
  private doorOpen = false;
  private doorSlide = 0;
  private activeVehicle: VehicleInstance | null = null;
  private currentPrompt: InteractPrompt | null = null;

  // Camera orbit state
  private camYaw = 0; // offset around player/car
  private camPitch = 0.28;
  private camSmoothPos = new THREE.Vector3(0, 6, -6);
  private camSmoothTarget = new THREE.Vector3(0, 1.5, -18);

  // Input state
  private keys = new Set<string>();
  private touchInput: InputState = {
    moveX: 0,
    moveY: 0,
    run: false,
    gas: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
  };
  private touchRunToggle = false;

  // Callbacks to React UI
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onInteractModal: (kind: 'footwear' | 'wardrobe' | 'npc', payload?: string) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onInteractModal: (kind: 'footwear' | 'wardrobe' | 'npc', payload?: string) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onInteractModal = onInteractModal;

    // Detect software WebGL strictly from renderer string
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // needed for in-game smartphone Camera app screenshots
    });
    this.renderer.setSize(w, h);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#7ec0ee');
    this.scene.fog = new THREE.FogExp2('#cfe6f7', 0.0085);

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 340);

    // Mandatory studio environment map for PBR reflections
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Balanced warm/cool lighting rig (1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight('#cbe8ff', '#7d6e5a', 0.85);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff6e0', 2.35);
    this.sunLight.position.set(26, 78, 36);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 180;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    this.rimLight.position.set(-40, 30, -50);
    this.scene.add(this.rimLight);

    // Procedural textures & world
    this.textures = createTextureLibrary(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildCityWorld(this.textures);
    this.scene.add(this.world.group);

    // Divyanshu hero character
    this.divyanshu = createDivyanshuCharacter(this.customization);
    this.divyanshu.setShadowTexture(this.textures.radialShadow);
    this.divyanshu.root.position.set(this.px, this.py, this.pz);
    this.divyanshu.root.rotation.y = this.pyaw;
    this.scene.add(this.divyanshu.root);

    // Luxury & sports vehicles
    this.vehicles = CAR_SPECS.map((spec) => {
      const v = createVehicle(spec, this.textures.radialShadow);
      this.scene.add(v.group);
      return v;
    });

    // Waypoint beacon
    this.waypointBeacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.55, 22, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 11;
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.3, 0.1, 8, 24),
      new THREE.MeshBasicMaterial({ color: '#fde68a' })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.22;
    this.waypointBeacon.add(beam, baseRing);
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    // Weather particles: rain
    const rainCount = 650;
    this.rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 48;
      this.rainPositions[i * 3 + 1] = Math.random() * 24;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: '#cbe7ff', size: 0.18, transparent: true, opacity: 0.65, depthWrite: false })
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    // Weather particles: warm marigold/bougainvillea petals
    const petalCount = 160;
    this.petalPositions = new Float32Array(petalCount * 3);
    for (let i = 0; i < petalCount; i++) {
      this.petalPositions[i * 3] = (Math.random() - 0.5) * 52;
      this.petalPositions[i * 3 + 1] = 0.5 + Math.random() * 14;
      this.petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 52;
    }
    const petalGeo = new THREE.BufferGeometry();
    petalGeo.setAttribute('position', new THREE.BufferAttribute(this.petalPositions, 3));
    this.petalPoints = new THREE.Points(
      petalGeo,
      new THREE.PointsMaterial({ color: '#fbbf24', size: 0.24, transparent: true, opacity: 0.85, depthWrite: false })
    );
    this.petalPoints.visible = false;
    this.scene.add(this.petalPoints);

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind listeners
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.applyTimeInstant(this.timePreset);
    this.emitHud();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startGame();
      return;
    }
    if (this.phase !== 'playing') return;

    if (code === 'Space' && !this.activeVehicle) {
      this.triggerJump();
    } else if (code === 'KeyE' || code === 'KeyF') {
      this.triggerInteract();
    } else if (code === 'KeyH' && this.activeVehicle) {
      gameAudio.playHorn();
    } else if (code === 'KeyR') {
      this.toggleRun();
    } else if (code === 'KeyC') {
      this.cycleCameraMode();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.touchInput.moveX = 0;
    this.touchInput.moveY = 0;
    this.touchInput.gas = false;
    this.touchInput.brake = false;
    this.touchInput.steerLeft = false;
    this.touchInput.steerRight = false;
  };

  // === Public API for React UI ===
  public startGame(): void {
    gameAudio.unlock();
    gameAudio.playChime();
    this.phase = 'playing';
    this.camYaw = 0;
    this.camPitch = 0.25;
    this.emitHud();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      gameAudio.updateEngine(false, 0);
    }
    this.emitHud();
  }

  public setJoystick(x: number, y: number): void {
    this.touchInput.moveX = x;
    this.touchInput.moveY = y;
  }

  public setDriveControl(control: 'gas' | 'brake' | 'left' | 'right', active: boolean): void {
    if (control === 'gas') this.touchInput.gas = active;
    if (control === 'brake') this.touchInput.brake = active;
    if (control === 'left') this.touchInput.steerLeft = active;
    if (control === 'right') this.touchInput.steerRight = active;
  }

  public rotateCamera(dx: number, dy: number): void {
    this.camYaw -= dx * 0.006;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.08, 0.92);
  }

  public toggleRun(): void {
    this.touchRunToggle = !this.touchRunToggle;
    gameAudio.playClick();
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const order: CameraMode[] = ['chase', 'close', 'wide'];
    this.cameraMode = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    gameAudio.playClick();
    this.emitHud();
  }

  public cycleTimePreset(): void {
    const order: TimePreset[] = ['morning', 'noon', 'sunset', 'night'];
    this.setTimePreset(order[(order.indexOf(this.timePreset) + 1) % order.length]);
  }

  public setTimePreset(preset: TimePreset): void {
    this.timePreset = preset;
    this.clockMinutes = Math.round(TIME_CONFIGS[preset].clockHour * 60);
    gameAudio.playClick();
    this.emitHud();
  }

  public cycleWeather(): void {
    const order: WeatherType[] = ['clear', 'haze', 'rain', 'petals'];
    this.setWeather(order[(order.indexOf(this.weather) + 1) % order.length]);
  }

  public setWeather(w: WeatherType): void {
    this.weather = w;
    this.rainPoints.visible = w === 'rain';
    this.petalPoints.visible = w === 'petals';
    gameAudio.updateRain(w === 'rain');
    gameAudio.playClick();
    this.emitHud();
  }

  public toggleMute(): void {
    const muted = gameAudio.toggleMute();
    if (!muted && this.weather === 'rain') {
      gameAudio.updateRain(true);
    }
    this.emitHud();
  }

  public honkHorn(): void {
    if (this.activeVehicle) {
      gameAudio.playHorn();
    }
  }

  public triggerJump(): void {
    if (this.activeVehicle) return;
    if (this.isSitting) {
      this.isSitting = false;
      this.emitHud();
      return;
    }
    if (this.isGrounded) {
      this.vy = 7.4;
      this.isGrounded = false;
      gameAudio.playJump();
    }
  }

  public toggleCar(): void {
    if (this.activeVehicle) {
      this.exitCar();
      return;
    }
    // Find nearest car within 4.8m
    let best: VehicleInstance | null = null;
    let bestDist = 4.8;
    for (const v of this.vehicles) {
      const dist = Math.hypot(v.x - this.px, v.z - this.pz);
      if (dist < bestDist) {
        bestDist = dist;
        best = v;
      }
    }
    if (best) {
      this.enterCar(best);
    }
  }

  private enterCar(v: VehicleInstance): void {
    this.isSitting = false;
    this.activeVehicle = v;
    this.divyanshu.root.visible = false;
    this.camYaw = 0;
    this.camPitch = 0.28;
    gameAudio.playDoorSlide();
    this.emitHud();
  }

  private exitCar(): void {
    const v = this.activeVehicle;
    if (!v) return;
    // Place Divyanshu beside driver door safely
    const leftX = v.x - Math.cos(v.yaw) * 2.15;
    const leftZ = v.z + Math.sin(v.yaw) * 2.15;
    const safePos = this.resolvePoint(leftX, leftZ, 0.5);
    this.px = safePos.x;
    this.pz = safePos.z;
    this.py = 0;
    this.pyaw = v.yaw;
    this.activeVehicle = null;
    this.divyanshu.root.visible = true;
    this.divyanshu.root.position.set(this.px, this.py, this.pz);
    this.divyanshu.root.rotation.y = this.pyaw;
    gameAudio.updateEngine(false, 0);
    gameAudio.playDoorSlide();
    this.emitHud();
  }

  public triggerInteract(): void {
    if (this.isSitting) {
      this.isSitting = false;
      gameAudio.playClick();
      this.emitHud();
      return;
    }
    if (this.activeVehicle) {
      this.exitCar();
      return;
    }
    const p = this.currentPrompt;
    if (!p) return;

    if (p.kind === 'car' && p.payload) {
      const car = this.vehicles.find((v) => v.info.id === p.payload);
      if (car) this.enterCar(car);
    } else if (p.kind === 'sit' && p.payload) {
      const spot = this.world.interactables.find((s) => s.id === p.payload);
      if (spot && spot.sitX !== undefined && spot.sitZ !== undefined) {
        this.px = spot.sitX;
        this.pz = spot.sitZ;
        this.pyaw = spot.sitYaw ?? 0;
        this.isSitting = true;
        this.divyanshu.root.position.set(this.px, this.py, this.pz);
        this.divyanshu.root.rotation.y = this.pyaw;
        gameAudio.playClick();
        this.emitHud();
      }
    } else if (p.kind === 'footwear') {
      gameAudio.playClick();
      this.onInteractModal('footwear', p.payload);
    } else if (p.kind === 'wardrobe') {
      gameAudio.playClick();
      this.onInteractModal('wardrobe');
    } else if (p.kind === 'npc') {
      gameAudio.playClick();
      this.onInteractModal('npc', p.payload);
    }
  }

  public updateCustomization(next: CharacterCustomization): void {
    this.customization = { ...next };
    this.divyanshu.applyCustomization(this.customization);
    this.emitHud();
  }

  public buyOrEquipFootwear(itemId: string): { ok: boolean; message: string } {
    const item = FOOTWEAR_CATALOG.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: 'Item not found' };
    if (!this.ownedFootwearIds.has(itemId)) {
      if (this.wallet < item.price) {
        return { ok: false, message: 'Not enough funds' };
      }
      this.wallet -= item.price;
      this.ownedFootwearIds.add(itemId);
      gameAudio.playPurchase();
    } else {
      gameAudio.playClick();
    }
    this.equippedFootwearId = itemId;
    this.customization = {
      ...this.customization,
      footwearCategory: item.category,
      footwearColor: item.color,
    };
    this.divyanshu.applyCustomization(this.customization);
    this.emitHud();
    return { ok: true, message: `Wearing ${item.name}` };
  }

  public setWaypoint(x: number, z: number, label: string): void {
    this.waypoint = { x, z, label };
    this.waypointBeacon.position.set(x, 0, z);
    this.waypointBeacon.visible = true;
    gameAudio.playChime();
    this.emitHud();
  }

  public fastTravel(x: number, z: number): void {
    if (this.activeVehicle) {
      this.activeVehicle.speed = 0;
      this.activeVehicle.x = x;
      this.activeVehicle.z = z;
      this.activeVehicle.group.position.set(x, 0, z);
    } else {
      this.isSitting = false;
      this.px = x;
      this.pz = z;
      this.py = 0;
      this.divyanshu.root.position.set(x, 0, z);
    }
    this.waypoint = null;
    this.waypointBeacon.visible = false;
    gameAudio.playChime();
    this.emitHud();
  }

  public resetPosition(): void {
    if (this.activeVehicle) this.exitCar();
    this.isSitting = false;
    this.px = 0;
    this.py = 0;
    this.pz = -14.8;
    this.pyaw = Math.PI;
    this.camYaw = 0;
    this.divyanshu.root.position.set(this.px, 0, this.pz);
    this.emitHud();
  }

  public capturePhoto(): string {
    gameAudio.playShutter();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.82);
  }

  // === Internal Simulation ===
  private applyTimeInstant(preset: TimePreset): void {
    const cfg = TIME_CONFIGS[preset];
    this.nightFactor = cfg.nightFactor;
    this.scene.background = new THREE.Color(cfg.sky);
    this.world.skyDomeMat.color.set(cfg.sky);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(cfg.fog);
    }
    this.sunLight.color.set(cfg.sunColor);
    this.sunLight.intensity = cfg.sunIntensity;
    this.sunLight.position.set(...cfg.sunPos);
    this.hemiLight.color.set(cfg.hemiSky);
    this.hemiLight.groundColor.set(cfg.hemiGround);
    this.hemiLight.intensity = cfg.hemiIntensity;
  }

  private resolvePoint(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let rx = THREE.MathUtils.clamp(x, -66, 66);
    let rz = THREE.MathUtils.clamp(z, -66, 66);
    let hit = Math.abs(rx - x) > 0.001 || Math.abs(rz - z) > 0.001;

    for (let i = 0; i < this.world.colliders.length; i++) {
      const b: ColliderBox = this.world.colliders[i];
      const cx = Math.max(b.minX, Math.min(rx, b.maxX));
      const cz = Math.max(b.minZ, Math.min(rz, b.maxZ));
      const dx = rx - cx;
      const dz = rz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          const leftPen = Math.abs(rx - b.minX);
          const rightPen = Math.abs(b.maxX - rx);
          const topPen = Math.abs(rz - b.minZ);
          const botPen = Math.abs(b.maxZ - rz);
          const m = Math.min(leftPen, rightPen, topPen, botPen);
          if (m === leftPen) rx = b.minX - radius;
          else if (m === rightPen) rx = b.maxX + radius;
          else if (m === topPen) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz, hit };
  }

  private getCurrentZone(x: number, z: number): string {
    const sb = this.world.showroomBounds;
    if (x >= sb.minX && x <= sb.maxX && z >= sb.minZ && z <= sb.maxZ) {
      if (z < -40) return 'DD FOOTWEAR Warehouse';
      if (x > 8 && z < -32.8) return 'Executive Office';
      if (x < -7 && z < -33.5) return 'DD FOOTWEAR Reception';
      return 'DD FOOTWEAR Showroom';
    }
    if (x >= -20 && x <= 20 && z >= -24 && z < -8) return 'DD FOOTWEAR Plaza';
    if (x >= 22 && x <= 54 && z >= -46 && z <= -12) return 'Metro Mall Plaza';
    if (x >= -52 && x <= -16 && z >= 16 && z <= 52) return 'Shanti Central Park';
    if (x >= 16 && x <= 52 && z >= 16 && z <= 52) return 'Gulmohar Villas';
    if (x >= 8 && x <= 20 && z >= 8 && z <= 20) return 'Masala Chai Corner';
    if (Math.abs(x) < 10 || Math.abs(z) < 10) return 'Main Boulevard';
    return 'City Ring Road';
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(() => this.tick(), 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.updateAtmosphere(dt);
    this.updateWorldAnimations(dt);

    if (this.phase === 'playing') {
      if (this.activeVehicle) {
        this.updateVehicle(dt);
      } else {
        this.updatePlayer(dt);
      }
      this.updateInteractPrompt();
      this.updateCamera(dt);
    } else if (this.phase === 'title') {
      // Atmospheric sweeping camera pan across sunlit DD Footwear HQ plaza
      this.divyanshu.updateAnimation(dt, 'idle', this.elapsed);
      const panAngle = Math.sin(this.elapsed * 0.22) * 0.42;
      this.camera.position.set(Math.sin(panAngle) * 20, 7.6 + Math.sin(this.elapsed * 0.35) * 0.4, -3.5 + Math.cos(panAngle) * 4.5);
      this.camera.lookAt(0, 4.2, -25);
    }

    this.renderer.render(this.scene, this.camera);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.12) {
      this.hudAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  }

  private updateAtmosphere(dt: number): void {
    const cfg = TIME_CONFIGS[this.timePreset];
    _skyCol.set(cfg.sky);
    _fogCol.set(this.weather === 'haze' ? '#e7c697' : this.weather === 'rain' ? '#6a7a8f' : cfg.fog);
    _sunCol.set(cfg.sunColor);
    _hemiSky.set(cfg.hemiSky);
    _hemiGnd.set(cfg.hemiGround);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_skyCol, 1 - Math.exp(-2.5 * dt));
    }
    this.world.skyDomeMat.color.lerp(_skyCol, 1 - Math.exp(-2.5 * dt));
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_fogCol, 1 - Math.exp(-2.5 * dt));
      const targetFog = this.weather === 'haze' ? 0.014 : this.weather === 'rain' ? 0.0155 : 0.008;
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, targetFog, 2.5, dt);
    }
    this.sunLight.color.lerp(_sunCol, 1 - Math.exp(-2.5 * dt));
    const weatherSunScale = this.weather === 'rain' ? 0.55 : this.weather === 'haze' ? 0.92 : 1;
    this.sunLight.intensity = THREE.MathUtils.damp(this.sunLight.intensity, cfg.sunIntensity * weatherSunScale, 2.5, dt);
    this.sunLight.position.x = THREE.MathUtils.damp(this.sunLight.position.x, cfg.sunPos[0], 2, dt);
    this.sunLight.position.y = THREE.MathUtils.damp(this.sunLight.position.y, cfg.sunPos[1], 2, dt);
    this.sunLight.position.z = THREE.MathUtils.damp(this.sunLight.position.z, cfg.sunPos[2], 2, dt);
    this.hemiLight.color.lerp(_hemiSky, 1 - Math.exp(-2.5 * dt));
    this.hemiLight.groundColor.lerp(_hemiGnd, 1 - Math.exp(-2.5 * dt));
    this.hemiLight.intensity = THREE.MathUtils.damp(this.hemiLight.intensity, cfg.hemiIntensity, 2.5, dt);

    this.nightFactor = THREE.MathUtils.damp(this.nightFactor, cfg.nightFactor, 2.5, dt);
    this.world.signboardMat.emissiveIntensity = 0.35 + this.nightFactor * 0.9;
    this.world.wallLogoMat.emissiveIntensity = 0.25 + this.nightFactor * 0.55;
    this.world.mallSignMat.emissiveIntensity = 0.3 + this.nightFactor * 0.85;
    this.world.chaiSignMat.emissiveIntensity = 0.25 + this.nightFactor * 0.65;

    this.world.windowMaterials.forEach((m) => {
      m.emissiveIntensity = this.nightFactor * 0.85;
    });
    this.world.streetLampBulbs.forEach((m) => {
      m.emissiveIntensity = 0.15 + this.nightFactor * 2.1;
    });
    this.world.streetLights.forEach((pl) => {
      pl.intensity = this.nightFactor * 38;
    });
    this.world.showroomLights.forEach((pl) => {
      pl.intensity = 24 + this.nightFactor * 18;
    });

    // Wet sheen on roads during rain
    const targetRough = this.weather === 'rain' ? 0.28 : 0.82;
    this.world.roadMat.roughness = THREE.MathUtils.damp(this.world.roadMat.roughness, targetRough, 2, dt);

    // Car headlights & beams at night/sunset
    for (const v of this.vehicles) {
      const active = this.activeVehicle === v ? 1 : this.nightFactor;
      v.headlightMat.emissiveIntensity = 0.3 + active * 2.2;
      v.headlightBeamL.intensity = this.nightFactor * (this.activeVehicle === v ? 45 : 18);
      v.headlightBeamR.intensity = this.nightFactor * (this.activeVehicle === v ? 45 : 18);
    }

    // Rain & petal particles anchored near camera target
    const cx = this.activeVehicle ? this.activeVehicle.x : this.px;
    const cz = this.activeVehicle ? this.activeVehicle.z : this.pz;

    if (this.weather === 'rain') {
      const arr = this.rainPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * 26;
        arr[i] += dt * 1.8;
        if (arr[i + 1] < 0) {
          arr[i] = (Math.random() - 0.5) * 48;
          arr[i + 1] = 22 + Math.random() * 4;
          arr[i + 2] = (Math.random() - 0.5) * 48;
        }
      }
      this.rainPoints.position.set(cx, 0, cz);
      (this.rainPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    if (this.weather === 'petals') {
      const arr = this.petalPositions;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * 1.1;
        arr[i] += Math.sin(this.elapsed * 1.4 + i) * dt * 1.3;
        arr[i + 2] += Math.cos(this.elapsed * 1.1 + i) * dt * 0.9;
        if (arr[i + 1] < 0.2) {
          arr[i] = (Math.random() - 0.5) * 48;
          arr[i + 1] = 12 + Math.random() * 4;
          arr[i + 2] = (Math.random() - 0.5) * 48;
        }
      }
      this.petalPoints.position.set(cx, 0, cz);
      (this.petalPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    // Slow ambient game clock progression
    if (this.phase === 'playing') {
      this.clockMinutes += dt * 1.2;
      if (this.clockMinutes >= 24 * 60) this.clockMinutes -= 24 * 60;
    }
  }

  private updateWorldAnimations(dt: number): void {
    // Fountain water ripples
    this.world.fountainRings.forEach((ring, i) => {
      const s = 0.6 + ((this.elapsed * 0.65 + i * 0.5) % 1) * 1.4;
      ring.scale.setScalar(s);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - (s - 0.6) / 1.4) * 0.65;
    });

    // Staff NPCs subtle idling
    for (const npc of this.world.npcUpdaters) {
      npc.update(this.elapsed);
    }

    // Automatic sliding glass doors at DD Footwear HQ entrance
    const checkX = this.activeVehicle ? this.activeVehicle.x : this.px;
    const checkZ = this.activeVehicle ? this.activeVehicle.z : this.pz;
    const distToDoor = Math.hypot(checkX, checkZ + 24);
    const shouldOpen = distToDoor < 5.6;
    if (shouldOpen !== this.doorOpen) {
      this.doorOpen = shouldOpen;
      if (this.phase === 'playing') gameAudio.playDoorSlide();
    }
    this.doorSlide = THREE.MathUtils.damp(this.doorSlide, shouldOpen ? 2.5 : 0, 6, dt);
    this.world.slidingDoorL.position.x = -1.6 - this.doorSlide;
    this.world.slidingDoorR.position.x = 1.6 + this.doorSlide;

    // Clear waypoint when reached
    if (this.waypoint && Math.hypot(checkX - this.waypoint.x, checkZ - this.waypoint.z) < 4.5) {
      this.waypoint = null;
      this.waypointBeacon.visible = false;
      gameAudio.playChime();
    }
    if (this.waypointBeacon.visible) {
      this.waypointBeacon.rotation.y += dt * 1.2;
    }
  }

  private updatePlayer(dt: number): void {
    // Gather combined input (touch joystick + keyboard)
    let ix = this.touchInput.moveX;
    let iy = this.touchInput.moveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy -= 1;

    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }

    const moving = len > 0.08;
    const wantRun = this.touchRunToggle || this.touchInput.run || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    if (moving && this.isSitting) {
      this.isSitting = false;
    }

    let animMode: 'idle' | 'walk' | 'run' | 'jump' | 'sit' = 'idle';

    if (this.isSitting) {
      animMode = 'sit';
    } else if (moving) {
      // Camera-relative movement direction
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);
      const wx = forwardX * iy + rightX * ix;
      const wz = forwardZ * iy + rightZ * ix;
      const speed = wantRun ? 8.6 : 4.6;

      const resolved = this.resolvePoint(this.px + wx * speed * dt, this.pz + wz * speed * dt, 0.45);
      this.px = resolved.x;
      this.pz = resolved.z;

      const targetYaw = Math.atan2(wx, wz);
      let diff = targetYaw - this.pyaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pyaw += diff * (1 - Math.exp(-12 * dt));

      animMode = wantRun ? 'run' : 'walk';

      if (this.isGrounded) {
        this.stepAccum += dt * (wantRun ? 2.6 : 1.7);
        if (this.stepAccum >= 0.72) {
          this.stepAccum = 0;
          gameAudio.playStep(wantRun);
        }
      }
    }

    // Vertical jump & gravity
    if (!this.isGrounded || this.vy > 0) {
      this.vy -= 19.5 * dt;
      this.py += this.vy * dt;
      if (this.py <= 0) {
        this.py = 0;
        this.vy = 0;
        this.isGrounded = true;
        gameAudio.playLand();
      } else {
        animMode = 'jump';
      }
    }

    // Slight marble floor elevation inside HQ so feet sit flush on floor
    const sb = this.world.showroomBounds;
    const insideHq = this.px >= sb.minX && this.px <= sb.maxX && this.pz >= sb.minZ && this.pz <= sb.maxZ;
    const floorY = insideHq ? 0.14 : 0.0;

    this.divyanshu.root.position.set(this.px, floorY + this.py, this.pz);
    this.divyanshu.root.rotation.y = this.pyaw;
    this.divyanshu.updateAnimation(dt, animMode, this.elapsed);
  }

  private updateVehicle(dt: number): void {
    const v = this.activeVehicle!;
    let throttle = 0;
    let steer = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchInput.gas) throttle += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchInput.brake) throttle -= 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchInput.steerLeft) steer += 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchInput.steerRight) steer -= 1;

    // Also allow joystick while driving
    if (Math.abs(this.touchInput.moveY) > 0.15) throttle += this.touchInput.moveY;
    if (Math.abs(this.touchInput.moveX) > 0.15) steer -= this.touchInput.moveX;
    throttle = THREE.MathUtils.clamp(throttle, -1, 1);
    steer = THREE.MathUtils.clamp(steer, -1, 1);

    // Realistic acceleration, braking, coasting drag
    if (throttle > 0.05) {
      v.speed += v.info.accel * throttle * dt;
    } else if (throttle < -0.05) {
      if (v.speed > 1.2) {
        v.speed -= v.info.accel * 1.9 * Math.abs(throttle) * dt; // braking
      } else {
        v.speed += v.info.accel * 0.55 * throttle * dt; // reverse
      }
    } else {
      v.speed *= Math.exp(-2.1 * dt);
      if (Math.abs(v.speed) < 0.12) v.speed = 0;
    }
    v.speed = THREE.MathUtils.clamp(v.speed, -10, v.info.maxSpeed);

    // Steering tied smoothly to speed
    const targetSteer = steer * 0.55;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, targetSteer, 10, dt);
    if (Math.abs(v.speed) > 0.2) {
      const dir = v.speed >= 0 ? 1 : -1;
      const turnRate = v.info.handling * Math.min(1, Math.abs(v.speed) / 6.5);
      v.yaw += steer * turnRate * dir * dt;
    }

    const nx = v.x + Math.sin(v.yaw) * v.speed * dt;
    const nz = v.z + Math.cos(v.yaw) * v.speed * dt;
    const resolved = this.resolvePoint(nx, nz, 1.8);
    if (resolved.hit) {
      v.speed *= -0.3;
    }
    v.x = resolved.x;
    v.z = resolved.z;

    // Suspension roll & pitch
    const targetRoll = -steer * (v.speed / v.info.maxSpeed) * 0.085;
    const targetPitch = -throttle * 0.032;
    v.roll = THREE.MathUtils.damp(v.roll, targetRoll, 9, dt);
    v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, 9, dt);

    v.group.position.set(v.x, 0, v.z);
    v.group.rotation.y = v.yaw;
    v.bodyGroup.rotation.z = v.roll;
    v.bodyGroup.rotation.x = v.pitch;

    // Spin wheels & steer front pivots
    const spinDelta = (v.speed * dt) / 0.36;
    v.wheels.forEach((w) => {
      w.rotation.x += spinDelta;
    });
    v.frontWheelPivots.forEach((fp) => {
      fp.rotation.y = v.steerAngle;
    });

    // Keep player coords synced with car for minimap & zone readout
    this.px = v.x;
    this.pz = v.z;
    this.pyaw = v.yaw;

    // Subtle brake lights & dynamic FOV boost
    v.taillightMat.emissiveIntensity = throttle < -0.1 ? 2.4 : 0.45 + this.nightFactor * 0.9;
    const targetFov = 58 + (Math.abs(v.speed) / v.info.maxSpeed) * 10;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
    this.camera.updateProjectionMatrix();

    // Update engine synth sound
    gameAudio.updateEngine(true, v.speed / v.info.maxSpeed);
  }

  private updateInteractPrompt(): void {
    if (this.isSitting) {
      this.currentPrompt = { id: 'stand', kind: 'sit', label: 'Stand Up', sublabel: 'Press Jump or Interact' };
      return;
    }
    if (this.activeVehicle) {
      this.currentPrompt = null;
      return;
    }

    // Check nearby car first
    for (const v of this.vehicles) {
      const dist = Math.hypot(v.x - this.px, v.z - this.pz);
      if (dist < 4.5) {
        this.currentPrompt = {
          id: `enter-${v.info.id}`,
          kind: 'car',
          label: `Drive ${v.info.name}`,
          sublabel: v.info.modelType === 'sports' ? 'Sports Coupe' : v.info.modelType === 'convertible' ? 'Spyder Supercar' : 'Luxury Sedan',
          payload: v.info.id,
        };
        return;
      }
    }

    // Check showroom displays, wardrobe, benches, staff NPCs
    let closest: InteractPrompt | null = null;
    let closestDist = 999;
    for (const spot of this.world.interactables) {
      const dist = Math.hypot(spot.x - this.px, spot.z - this.pz);
      if (dist < spot.radius && dist < closestDist) {
        closestDist = dist;
        closest = {
          id: spot.id,
          kind: spot.kind,
          label: spot.label,
          sublabel: spot.sublabel,
          payload: spot.kind === 'sit' ? spot.id : spot.payload,
        };
      }
    }
    this.currentPrompt = closest;
  }

  private updateCamera(dt: number): void {
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      // Gently pull camera behind moving car
      this.camYaw = THREE.MathUtils.damp(this.camYaw, 0, Math.abs(v.speed) > 2 ? 1.8 : 0.4, dt);
      const dist = this.cameraMode === 'wide' ? 11.2 : this.cameraMode === 'close' ? 6.6 : 8.8;
      const h = this.cameraMode === 'wide' ? 4.2 : 2.9;
      const totalYaw = v.yaw + this.camYaw;
      _camDesired.set(
        v.x - Math.sin(totalYaw) * dist,
        h + Math.sin(this.camPitch) * 2.2,
        v.z - Math.cos(totalYaw) * dist
      );
      _camTarget.set(v.x, 1.3, v.z);
    } else {
      const sb = this.world.showroomBounds;
      const insideHq = this.px >= sb.minX && this.px <= sb.maxX && this.pz >= sb.minZ && this.pz <= sb.maxZ;
      const baseDist = insideHq ? 4.4 : this.cameraMode === 'wide' ? 8.8 : this.cameraMode === 'close' ? 4.2 : 6.4;
      const hOff = insideHq ? 2.1 : 1.75;
      _camTarget.set(this.px, hOff + this.py * 0.5, this.pz);
      _camDesired.set(
        this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * baseDist,
        Math.max(1.1, hOff + Math.sin(this.camPitch) * baseDist + 0.3),
        this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * baseDist
      );
      if (insideHq) {
        _camDesired.x = THREE.MathUtils.clamp(_camDesired.x, sb.minX + 0.8, sb.maxX - 0.8);
        _camDesired.z = THREE.MathUtils.clamp(_camDesired.z, sb.minZ + 0.8, sb.maxZ - 0.4);
        _camDesired.y = Math.min(_camDesired.y, 6.2);
      }
      // Reset FOV smoothly when on foot
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 58, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    const alpha = 1 - Math.exp(-9 * dt);
    this.camSmoothPos.lerp(_camDesired, alpha);
    this.camSmoothTarget.lerp(_camTarget, alpha);
    this.camera.position.copy(this.camSmoothPos);
    this.camera.lookAt(this.camSmoothTarget);
  }

  private formatClock(): string {
    const h = Math.floor(this.clockMinutes / 60) % 24;
    const m = Math.floor(this.clockMinutes % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  private emitHud(): void {
    this.onHudUpdate({
      phase: this.phase,
      zone: this.getCurrentZone(this.px, this.pz),
      timeLabel: this.formatClock(),
      timePreset: this.timePreset,
      weather: this.weather,
      wallet: this.wallet,
      speedKmh: this.activeVehicle ? Math.round(Math.abs(this.activeVehicle.speed) * 4.4) : 0,
      inCar: Boolean(this.activeVehicle),
      carName: this.activeVehicle?.info.name ?? '',
      isSitting: this.isSitting,
      isRunning: this.touchRunToggle || this.touchInput.run || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      muted: gameAudio.isMuted(),
      cameraMode: this.cameraMode,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.pyaw,
      prompt: this.currentPrompt,
      cars: this.vehicles.map((v) => ({
        id: v.info.id,
        x: v.x,
        z: v.z,
        yaw: v.yaw,
        name: v.info.name,
        color: v.info.color,
      })),
      npcs: this.world.npcUpdaters.map((n) => ({ id: n.id, x: n.x, z: n.z, name: n.name })),
      waypoint: this.waypoint,
      ownedFootwearIds: Array.from(this.ownedFootwearIds),
      equippedFootwearId: this.equippedFootwearId,
      customization: this.customization,
      doorOpen: this.doorOpen,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    gameAudio.updateEngine(false, 0);
    gameAudio.updateRain(false);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
