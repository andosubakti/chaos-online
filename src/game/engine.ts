import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from './audio';
import {
  animateGlbCharacter,
  applyGlbArmorVisuals,
  createGlbCharacterInstance,
  preloadRaceGlb,
  type ArmorTierMap,
  type GlbCharacterHandle,
} from './glbCharacters';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import {
  type BaseAnimatedParts,
  type BattleMechRig,
  type CharacterRig,
  createAetherstoneKeeperMesh,
  createAstralGuardianMesh,
  createBattleMechRig,
  createCharacterRig,
  createControlCoreMesh,
  createEnvironmentInstances,
  createKallianaBossMesh,
  createLootCapsuleMesh,
  createMutantRig,
  createPitBossMesh,
  createPortalGateMesh,
  createPrimeOreVeinMesh,
  createSciFiSky,
  createTargetReticleMesh,
  createTerrainMesh,
  createWeaponMesh,
  createWorldLandmarks,
  type MutantRig,
} from './meshes';
import {
  advanceQuestProgress,
  ARMOR_CATALOG,
  ARMOR_SLOTS,
  attemptArmorUpgrade,
  attemptWeaponUpgrade,
  BASE_POSITIONS,
  buyArmorFromShop,
  buyMerchantItem,
  buyWeaponFromShop,
  calculateCombatPower,
  calculateDamage,
  CLASS_CONFIGS,
  completeCoreOrbDelivery,
  CORE_POSITIONS,
  createDefaultInventory,
  createInitialCoreWarState,
  createInitialQuests,
  ELEMENTAL_ACCESSORIES,
  FACTION_CONFIGS,
  gainCharacterXp,
  gainPt,
  getArmorId,
  getCharacterJobTitle,
  getEquippedArmorTierMap,
  getEquippedArmorTotals,
  getHomeMapForFaction,
  getMilitaryRank,
  getPortalArrivalPose,
  getPortalsForMap,
  getRegionAt,
  getStarterArmorSet,
  getWeaponById,
  getWeaponTier,
  groundHeightAt,
  JOB_PROMOTE_LEVEL,
  JOB_SELECT_LEVEL,
  MAP_CONFIGS,
  normalizeEquippedArmor,
  normalizeInventory,
  refinePrimeOre,
  saveProgress,
  sellAllLootCores,
  tickCoreWar,
  WEAPON_CATALOG,
  WORLD_PLAYABLE_RADIUS,
  xpForNextLevel,
} from './rules';
import type {
  AccessoryItem,
  ClassId,
  CombatLogEntry,
  CoreWarState,
  EquippedArmorSet,
  FactionId,
  FloatingDamageNumber,
  GameScreenState,
  HudSnapshot,
  InventoryState,
  LockedTargetInfo,
  MapId,
  MinimapEntity,
  MutantArchetype,
  NearbyInteraction,
  NpcRole,
  PersistedProgress,
  PortalDef,
  ProjectedLabel,
  PtStats,
  PtType,
  PtXp,
  QuestObjective,
} from './types';

interface NpcEntity {
  id: string;
  faction: FactionId;
  role: NpcRole;
  name: string;
  title: string;
  x: number;
  z: number;
  rig: CharacterRig;
  glb?: GlbCharacterHandle;
}

interface OreVeinEntity {
  id: string;
  x: number;
  z: number;
  depleted: boolean;
  respawnTimer: number;
  group: THREE.Group;
  shards: THREE.Mesh[];
}

interface MutantEntity {
  id: string;
  archetype: MutantArchetype;
  name: string;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  alive: boolean;
  koTimer: number;
  respawnTimer: number;
  attackCd: number;
  windupTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  rig: MutantRig;
}

interface SoldierEntity {
  id: string;
  faction: FactionId;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  koTimer: number;
  respawnTimer: number;
  attackCd: number;
  hitFlashTimer: number;
  walkPhase: number;
  laneOffset: number;
  rig: CharacterRig;
  glb?: GlbCharacterHandle;
}

interface ProjectileEntity {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  radius: number;
  aoeRadius: number;
  damage: number;
  isCrit: boolean;
  owner: 'player' | 'soldier' | 'mutant' | 'turret' | 'guardian';
  faction: FactionId | 'mutant';
  ptType?: PtType;
  color: number;
  mesh: THREE.Mesh;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface WorldDamagePop {
  id: number;
  x: number;
  y: number;
  z: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

interface PitBossEntity {
  id: 'belpheron' | 'kalliana';
  name: string;
  title: string;
  accentHex: string;
  colorNum: number;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  attackCd: number;
  slamCd: number;
  hitFlashTimer: number;
  walkPhase: number;
  mesh: {
    root: THREE.Group;
    body: THREE.Group;
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    halo: THREE.Mesh;
    flashMat: THREE.MeshStandardMaterial;
  };
}

interface LootDropEntity {
  id: string;
  x: number;
  z: number;
  label: string;
  sublabel: string;
  colorHex: number;
  life: number;
  credits: number;
  batuTempa: number;
  talikFavor: number;
  primeOre: number;
  hpPotions: number;
  fpPotions: number;
  lootCores: number;
  accessory?: AccessoryItem;
  visual: { root: THREE.Group; crystal: THREE.Mesh };
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenNpc: (npc: { role: NpcRole; faction: FactionId; name: string; title: string }) => void;
  onScreenStateChange: (state: GameScreenState) => void;
}

// Reusable scratch math objects (zero per-frame GC)
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _dummyObj = new THREE.Object3D();
const _zeroScaleMat = new THREE.Matrix4().makeScale(0, 0, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class AetherisEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private mats: MaterialLibrary;
  private dirLight: THREE.DirectionalLight;
  private skyGroup: THREE.Group;
  private worldGroup = new THREE.Group();
  private currentMap: MapId = 'crag_mine';
  private mapLoadToken = 0;
  private portalCooldown = 0;
  private portalVisuals: Array<{
    def: PortalDef;
    root: THREE.Group;
    vortexRing: THREE.Mesh;
    innerDisc: THREE.Mesh;
    beaconBeam: THREE.Mesh;
  }> = [];
  private animatedBaseParts: BaseAnimatedParts = { turrets: [], gears: [], floatingCrystals: [] };
  private altarBeaconMat!: THREE.MeshStandardMaterial;
  private altarRing!: THREE.Mesh;

  // Dynamic PointLight budget (<= 6 active)
  private weaponPointLight: THREE.PointLight;
  private coreLights: Record<FactionId, THREE.PointLight>;
  private oreLight: THREE.PointLight;
  private fxLight: THREE.PointLight;
  private fxLightTimer = 0;

  // Control core meshes & Core Orb mesh
  private coreVisuals: Record<
    FactionId,
    { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh; crystalMat: THREE.MeshStandardMaterial }
  >;
  private coreOrbMesh: THREE.Group;

  // Player rigs
  private playerFaction: FactionId = 'iron';
  private playerRig!: CharacterRig;
  private battleMechRig: BattleMechRig;
  private guardianVisual: { root: THREE.Group; ring: THREE.Mesh; shards: THREE.Group };
  private buffAuraRing: THREE.Mesh;

  // World entities (rebuilt per active map)
  private npcs: NpcEntity[] = [];
  private oreVeins: OreVeinEntity[] = [];
  private mutants: MutantEntity[] = [];
  private soldiers: SoldierEntity[] = [];
  private projectiles: ProjectileEntity[] = [];

  // RF-Inspired World Entities: Aetherstone Keeper (HSK), 2 World Pit Bosses, 3D Loot Drops & Target Reticle
  private keeperVisual!: {
    root: THREE.Group;
    ringOuter: THREE.Mesh;
    ringInner: THREE.Mesh;
    coreMat: THREE.MeshStandardMaterial;
  };
  private keeperFireCd = 0;

  private pitBosses: PitBossEntity[] = [];
  private lootDrops: LootDropEntity[] = [];
  private nextLootId = 1;
  private targetReticle!: {
    root: THREE.Group;
    outerRing: THREE.Mesh;
    chevrons: THREE.Group;
    ringMat: THREE.MeshBasicMaterial;
  };
  private lockedTargetId: string | null = null;
  private autoAttack = false;
  private raycaster = new THREE.Raycaster();

  // Global RF-style War Broadcast Banner
  private warBanner: { text: string; subtext: string; accentHex: string } | null = null;
  private warBannerTimer = 0;

  // Pooled particles
  private particleCount = 160;
  private particles: ParticleSlot[] = [];
  private particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;

  // Shockwave rings pool
  private shockwaves: Array<{ mesh: THREE.Mesh; life: number; maxLife: number; maxScale: number }> = [];

  // Floating 3D damage pops
  private damagePops: WorldDamagePop[] = [];
  private nextDamageId = 1;

  // Simulation & screen state
  private screenState: GameScreenState = 'title';
  private frameId = 0;
  private disposed = false;
  private lastTimeMs = 0;
  private elapsed = 0;
  private hitstop = 0;
  private hudEmitTimer = 0;
  private saveThrottleTimer = 0;

  // Camera state (wide RF-Online free orbit: ~2 deg eye-level horizon up to ~81 deg tactical view)
  private camYaw = 0.65;
  private camPitch = 0.34;
  private camDistance = 16.5;
  private camPresetIndex = 0;
  private camCurrentPos = new THREE.Vector3(0, 14, 24);
  private camCurrentLook = new THREE.Vector3(0, 1.8, 0);
  private camTrauma = 0;
  private isDraggingCam = false;
  private dragLastX = 0;
  private dragLastY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;

  // Player state
  private classId: ClassId | null = null;
  private promoted = false;
  private px = -50;
  private pz = -37;
  private pyaw = 0;
  private walkDist = 0;
  private level = 1;
  private xp = 0;
  private hp = 340;
  private maxHp = 340;
  private energy = 120;
  private maxEnergy = 120;
  private pt: PtStats = { melee: 1, ranged: 1, force: 1, defense: 1 };
  private ptXp: PtXp = { melee: 0, ranged: 0, force: 0, defense: 0 };
  private cpt = 0;
  private coreDamageCptBucket = 0;
  private inventory: InventoryState = createDefaultInventory('iron');
  private equippedWeaponId: string = FACTION_CONFIGS.iron.starterWeaponId;
  private equippedArmor: EquippedArmorSet = getStarterArmorSet('iron', 1);
  private weaponLevel = 0;
  private armorLevel = 0;
  private equippedRing: AccessoryItem | null = null;
  private equippedAmulet: AccessoryItem | null = null;
  private kills = 0;
  private oreMined = 0;

  // Race-specific Quaternius .GLB rigged character handle
  private playerGlb: GlbCharacterHandle | null = null;
  private playerGlbRequestId = 0;

  // Faction asymmetric mechanics
  private siegeMode = false;
  private siegeFoldBlend = 0;
  private mechActive = false;
  private mechShield = 0;
  private mechMaxShield = 260;
  private guardianActive = false;
  private guardianRemaining = 0;
  private guardianPos = new THREE.Vector3();
  private guardianAttackCd = 0;
  private buffRemaining = 0;

  // Combat cooldowns & visual swings
  private attackCooldown = 0;
  private attackSwingTimer = 0;
  private playerHitFlash = 0;
  private skillCooldowns: [number, number, number] = [0, 0, 0];
  private skill4Cooldown = 0;
  private readonly skill4MaxCooldown = 18;
  private potionCooldowns: [number, number] = [0, 0];
  private miningTimer = 0;
  private miningTargetVein: OreVeinEntity | null = null;
  private nearby: NearbyInteraction | null = null;

  // Quests, Dominance, Core War, Logs
  private quests: QuestObjective[] = createInitialQuests();
  private dominance: Record<FactionId, number> = { iron: 34, terra: 33, astral: 33 };
  private coreWar: CoreWarState = createInitialCoreWarState();
  private logs: CombatLogEntry[] = [];
  private nextLogId = 1;

  // Unified input state
  private keysHeld = new Set<string>();
  private attackBuffer = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Scene & twilight Risk-of-Rain-2 / early-2000s sci-fantasy atmosphere
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x121826);
    this.scene.fog = new THREE.FogExp2(0x121826, 0.0068);

    // Studio environment reflections for metallic PBR (required on all devices)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // Camera (54 deg FOV & 420 far plane for wide RF-Online horizon & ringed-planet sky)
    this.camera = new THREE.PerspectiveCamera(54, width / Math.max(1, height), 0.5, 420);
    this.camera.position.copy(this.camCurrentPos);

    // Lighting rig: atmospheric twilight moonlight + deep violet-indigo ground bounce
    const hemiLight = new THREE.HemisphereLight(0x5269a8, 0x161226, 0.52);
    this.scene.add(hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xa6c2ff, 1.18);
    this.dirLight.position.set(-42, 68, -32);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 10;
    this.dirLight.shadow.camera.far = 180;
    const d = 48;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.025;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 0.35);
    rimLight.position.set(55, 24, 45);
    this.scene.add(rimLight);

    // Shared procedural PBR materials
    this.mats = createMaterialLibrary(this.renderer);

    // Persistent sci-fi twilight sky dome + disposable per-map world container
    this.skyGroup = createSciFiSky(this.scene);
    this.scene.add(this.worldGroup);

    // Build 3 Control Cores in Crag Basin + Core Lights (shown only on crag_mine)
    this.coreVisuals = {
      iron: createControlCoreMesh('iron', this.mats),
      terra: createControlCoreMesh('terra', this.mats),
      astral: createControlCoreMesh('astral', this.mats),
    };
    this.coreLights = {
      iron: new THREE.PointLight(0xf97316, 4.5, 22, 1.8),
      terra: new THREE.PointLight(0xfacc15, 4.5, 22, 1.8),
      astral: new THREE.PointLight(0x22d3ee, 4.5, 22, 1.8),
    };
    (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
      const pos = CORE_POSITIONS[f];
      const y = groundHeightAt(pos.x, pos.z, 'crag_mine');
      this.coreVisuals[f].group.position.set(pos.x, y, pos.z);
      this.scene.add(this.coreVisuals[f].group);

      this.coreLights[f].position.set(pos.x, y + 4.4, pos.z);
      this.scene.add(this.coreLights[f]);
    });

    // Core Orb mesh (dropped when a Control Core breaks inside Crag Basin)
    this.coreOrbMesh = new THREE.Group();
    const orbCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.9, 1),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 2.5,
        roughness: 0.1,
      }),
    );
    const orbBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.5, 16, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    orbBeam.position.y = 8;
    this.coreOrbMesh.add(orbCore, orbBeam);
    this.coreOrbMesh.visible = false;
    this.scene.add(this.coreOrbMesh);

    // Dynamic Ore Vein & FX PointLights
    this.oreLight = new THREE.PointLight(0x22d3ee, 4.0, 18, 1.8);
    this.oreLight.position.set(14, groundHeightAt(14, 12, 'crag_mine') + 2, 12);
    this.scene.add(this.oreLight);

    this.fxLight = new THREE.PointLight(0xe879f9, 0, 16, 1.8);
    this.scene.add(this.fxLight);

    // Upgraded weapon PointLight (enabled at +4..+7)
    this.weaponPointLight = new THREE.PointLight(0xfbbf24, 0, 13, 1.8);
    this.scene.add(this.weaponPointLight);

    // Penjaga Aetherstone (Holystone Keeper) above Crag Basin Altar (visible on crag_mine)
    this.keeperVisual = createAetherstoneKeeperMesh(this.mats);
    this.keeperVisual.root.position.set(0, groundHeightAt(0, 0, 'crag_mine') + 6.4, 0);
    this.scene.add(this.keeperVisual.root);

    // Ground Target Lock-On Reticle
    this.targetReticle = createTargetReticleMesh();
    this.scene.add(this.targetReticle.root);

    // Load Crag Basin initially so the title screen orbits the central mining crater
    this.loadMap('crag_mine', undefined, true);

    // Build Player rig (default iron, rebuilt on faction select), Battle Mech, Guardian, Buff Ring
    this.battleMechRig = createBattleMechRig(this.mats);
    this.battleMechRig.root.visible = false;
    this.scene.add(this.battleMechRig.root);

    this.guardianVisual = createAstralGuardianMesh(this.mats);
    this.guardianVisual.root.visible = false;
    this.scene.add(this.guardianVisual.root);

    this.buffAuraRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.4, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.buffAuraRing.rotation.x = -Math.PI / 2;
    this.buffAuraRing.visible = false;
    this.scene.add(this.buffAuraRing);

    this.buildPlayerMesh('iron', false);

    // Initialize Projectile Pool (48)
    const projGeo = new THREE.SphereGeometry(0.32, 8, 6);
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        radius: 0.6,
        aoeRadius: 0,
        damage: 10,
        isCrit: false,
        owner: 'player',
        faction: 'iron',
        color: 0xf97316,
        mesh,
      });
    }

    // Initialize Pooled Particles (InstancedMesh)
    const partGeo = new THREE.OctahedronGeometry(0.22, 0);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, this.particleCount);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 1,
        color: new THREE.Color(0xffffff),
      });
      this.particleMesh.setMatrixAt(i, _zeroScaleMat);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);

    // Pre-warm shaders on hardware GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind input & resize listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    // Start loop
    this.lastTimeMs = performance.now();
    this.addLog('Selamat datang di Planet Aetheris. Pilih faksi untuk memulai pertempuran.', 'info');
    this.scheduleNextFrame();
  }

  private buildPlayerMesh(faction: FactionId, loadGlb = true): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerGlb = null;
    this.playerRig = createCharacterRig(faction, this.mats, { isPlayer: true, scale: 1.08 });
    this.scene.add(this.playerRig.root);
    this.applyEquippedWeaponMesh();
    this.applyWeaponGlow();

    if (!loadGlb) return;

    const reqId = ++this.playerGlbRequestId;
    const targetRig = this.playerRig;
    const armorTiers = getEquippedArmorTierMap(this.equippedArmor, faction);
    void createGlbCharacterInstance(faction, {
      variant: 'primary',
      scaleMultiplier: 1.04,
      isPlayer: true,
      armorTiers,
    })
      .then((handle) => {
        if (this.disposed || reqId !== this.playerGlbRequestId || this.playerRig !== targetRig) {
          return;
        }
        this.playerGlb = handle;
        targetRig.bodyGroup.visible = false;
        targetRig.root.add(handle.group);

        // Preserve Iron Dominion's deployable Siege Shoulder Cannon on the GLB character's back
        if (faction === 'iron' && targetRig.siegeCannonGroup) {
          targetRig.siegeCannonGroup.position.set(0.34, 0.32, 0.04);
          handle.backAnchor.add(targetRig.siegeCannonGroup);
        }

        this.applyEquippedWeaponMesh();
        this.applyWeaponGlow();

        // After player's race GLB is live, stream NPCs & soldiers prioritizing this faction first
        void this.upgradeWorldCharactersToGlb(faction, this.mapLoadToken);
      })
      .catch(() => {
        // Fallback smoothly keeps the procedural rig visible
      });
  }

  private groundY(x: number, z: number): number {
    return groundHeightAt(x, z, this.currentMap);
  }

  private clearWorldGroup(): void {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    this.npcs = [];
    this.oreVeins = [];
    this.mutants = [];
    this.soldiers = [];
    this.pitBosses = [];
    this.lootDrops = [];
    this.portalVisuals = [];
    this.damagePops = [];
    this.lockedTargetId = null;
    this.autoAttack = false;
    this.miningTargetVein = null;
    this.miningTimer = 0;
    this.nearby = null;
    if (this.targetReticle) {
      this.targetReticle.root.visible = false;
    }
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private loadMap(mapId: MapId, arrivalFrom?: MapId, skipPlayerSnap = false): void {
    const token = ++this.mapLoadToken;
    this.clearWorldGroup();
    this.currentMap = mapId;
    const mapCfg = MAP_CONFIGS[mapId];
    const isCrag = mapId === 'crag_mine';

    // Update sky/fog mood per zone biome
    this.scene.background = new THREE.Color(mapCfg.bgHex);
    this.scene.fog = new THREE.FogExp2(mapCfg.fogHex, mapCfg.fogDensity);

    // If player leaves Crag Basin while carrying Core Orb, drop it safely in Crag Basin
    if (!isCrag && this.coreWar.orbActive && this.coreWar.orbCarrierId === 'player') {
      this.coreWar.orbCarrierId = null;
      this.coreWar.orbCarrierFaction = null;
      this.coreWar.orbX = 0;
      this.coreWar.orbZ = 14;
      this.addLog('Core Orb terjatuh kembali di Crag Basin saat kamu meninggalkan zona.', 'war');
    }

    // Build terrain, map-specific landmarks, instanced flora/rocks, and 3 edge portal gates
    const terrain = createTerrainMesh(this.mats, mapId);
    this.worldGroup.add(terrain);

    const landmarks = createWorldLandmarks(this.worldGroup, this.mats, mapId);
    this.animatedBaseParts = landmarks.animated;
    this.altarBeaconMat = landmarks.altarBeaconMat;
    this.altarRing = landmarks.altarRing;
    createEnvironmentInstances(this.worldGroup, this.mats, mapId);

    for (const portal of getPortalsForMap(mapId)) {
      const gate = createPortalGateMesh(portal, this.mats, mapId);
      this.worldGroup.add(gate.root);
      this.portalVisuals.push({
        def: portal,
        root: gate.root,
        vortexRing: gate.vortexRing,
        innerDisc: gate.innerDisc,
        beaconBeam: gate.beaconBeam,
      });
    }

    // Toggle Crag Basin-only Control Cores, Keeper, and Ore light
    (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
      this.coreVisuals[f].group.visible = isCrag;
      this.coreLights[f].visible = isCrag;
    });
    this.keeperVisual.root.visible = isCrag;
    this.oreLight.visible = isCrag;
    if (!isCrag) {
      this.coreOrbMesh.visible = false;
    }

    // Spawn zone-specific entities into this.worldGroup
    if (isCrag) {
      this.spawnOreVeins();
    }
    this.spawnBaseNpcs(mapId);
    this.spawnMutants(mapId);
    this.spawnSoldiers(mapId);
    this.spawnPitBosses(mapId);

    if (!skipPlayerSnap) {
      const pose = arrivalFrom
        ? getPortalArrivalPose(mapId, arrivalFrom)
        : mapCfg.defaultSpawn;
      this.px = pose.x;
      this.pz = pose.z;
      this.pyaw = pose.yaw;
      this.camYaw = pose.yaw + Math.PI;
      this.siegeMode = false;
      this.portalCooldown = arrivalFrom ? 2.6 : 1.2;

      const py = this.groundY(this.px, this.pz);
      if (this.playerRig) {
        this.playerRig.root.position.set(this.px, py, this.pz);
        this.playerRig.root.rotation.y = this.pyaw;
      }
      const lookY = py + 1.8;
      const initCamX = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDistance;
      const initCamZ = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDistance;
      const initCamY = Math.max(
        lookY + Math.sin(this.camPitch) * this.camDistance,
        this.groundY(initCamX, initCamZ) + 1.15,
      );
      this.camCurrentLook.set(this.px, lookY, this.pz);
      this.camCurrentPos.set(initCamX, initCamY, initCamZ);

      if (arrivalFrom) {
        this.spawnShockwave(this.px, py + 0.35, this.pz, new THREE.Color(mapCfg.accentHex).getHex(), 7.5, 0.55);
        this.spawnParticleBurst(this.px, py + 1.6, this.pz, new THREE.Color(mapCfg.accentHex).getHex(), 26, 6.5);
        this.triggerWarBanner(mapCfg.shortName.toUpperCase(), mapCfg.subtitle, mapCfg.accentHex, 4.4);
      }
    }

    if (this.screenState === 'playing') {
      void this.upgradeWorldCharactersToGlb(this.playerFaction, token);
    }
  }

  public enterPortal(portalId: string): void {
    if (this.screenState !== 'playing') return;
    const portal = getPortalsForMap(this.currentMap).find((p) => p.id === portalId);
    if (!portal) return;

    const fromMap = this.currentMap;
    soundEngine.playWarHorn();
    this.loadMap(portal.targetMap, fromMap, false);
    this.addLog(`Berpindah melalui portal ke ${MAP_CONFIGS[portal.targetMap].name}.`, 'info');
    this.persistNow();
    this.emitHudSnapshot();
  }

  private async upgradeWorldCharactersToGlb(priorityFaction: FactionId, loadToken = this.mapLoadToken): Promise<void> {
    const order: FactionId[] = [
      priorityFaction,
      ...(['iron', 'terra', 'astral'] as FactionId[]).filter((f) => f !== priorityFaction),
    ];

    // Max-tier Archon Legendary armor (Lv.5) for all Base NPCs & Elite Squad Leaders!
    const maxArchonTiers: ArmorTierMap = { helm: 3, upper: 3, lower: 3, gloves: 3, boots: 3 };
    const veteranSoldierTiers: ArmorTierMap = { helm: 2, upper: 2, lower: 2, gloves: 2, boots: 2 };

    for (const faction of order) {
      if (this.disposed || loadToken !== this.mapLoadToken) return;
      try {
        await preloadRaceGlb(faction, 'primary');
      } catch {
        continue;
      }
      if (this.disposed || loadToken !== this.mapLoadToken) return;

      // Upgrade Base NPCs of this faction — ALL wear Max-Tier Archon Legendary Armor!
      for (const npc of this.npcs) {
        if (npc.faction !== faction || npc.glb) continue;
        const variant: 'primary' | 'alt' =
          npc.role === 'commander' || npc.role === 'blacksmith' ? 'primary' : 'alt';
        try {
          const handle = await createGlbCharacterInstance(faction, {
            variant,
            scaleMultiplier: 1.05,
            armorTiers: maxArchonTiers,
          });
          if (this.disposed || loadToken !== this.mapLoadToken || npc.glb) continue;
          const ind = npc.rig.bodyGroup.getObjectByName('npc_indicator');
          if (ind) npc.rig.root.add(ind);
          npc.rig.bodyGroup.visible = false;
          npc.rig.root.add(handle.group);
          if (npc.role === 'commander' || npc.role === 'blacksmith') {
            const wType =
              faction === 'iron' ? 'axe' : faction === 'terra' ? 'sword' : 'staff';
            handle.weaponAnchor.add(createWeaponMesh(wType, this.mats, npc.rig.weaponGlowMat));
          }
          npc.glb = handle;
        } catch {
          // Keep procedural fallback for this NPC
        }
      }

      // Upgrade Soldiers of this faction (Elite Captains wear Tier 3 Archon, Veterans wear Tier 2 Intense)
      let sIdx = 0;
      for (const s of this.soldiers) {
        if (s.faction !== faction) continue;
        const idx = sIdx++;
        if (s.glb) continue;
        const variant: 'primary' | 'alt' = idx % 2 === 0 ? 'primary' : 'alt';
        try {
          const handle = await createGlbCharacterInstance(faction, {
            variant,
            scaleMultiplier: idx % 2 === 0 ? 0.98 : 0.94,
            armorTiers: idx % 2 === 0 ? maxArchonTiers : veteranSoldierTiers,
          });
          if (this.disposed || loadToken !== this.mapLoadToken || s.glb) continue;
          s.rig.bodyGroup.visible = false;
          s.rig.root.add(handle.group);
          const wType =
            faction === 'iron'
              ? idx % 2 === 0
                ? 'launcher'
                : 'gun'
              : faction === 'terra'
                ? idx % 2 === 0
                  ? 'gun'
                  : 'sword'
                : idx % 2 === 0
                  ? 'staff'
                  : 'bow';
          handle.weaponAnchor.add(createWeaponMesh(wType, this.mats, s.rig.weaponGlowMat));
          s.glb = handle;
        } catch {
          // Keep procedural fallback for this soldier
        }
      }
    }
  }

  private applyEquippedWeaponMesh(): void {
    if (!this.playerRig) return;
    const mount = this.playerGlb ? this.playerGlb.weaponAnchor : this.playerRig.weaponMount;
    if (!mount) return;

    // Clear both anchors so there is never a duplicate weapon
    if (this.playerRig.weaponMount) {
      while (this.playerRig.weaponMount.children.length > 0) {
        this.playerRig.weaponMount.remove(this.playerRig.weaponMount.children[0]);
      }
    }
    if (this.playerGlb) {
      while (this.playerGlb.weaponAnchor.children.length > 0) {
        this.playerGlb.weaponAnchor.remove(this.playerGlb.weaponAnchor.children[0]);
      }
    }

    const weapon = getWeaponById(this.equippedWeaponId, this.playerFaction);
    const mesh = createWeaponMesh(weapon.type, this.mats, this.playerRig.weaponGlowMat);
    mount.add(mesh);
  }

  private applyWeaponGlow(): void {
    const tier = getWeaponTier(this.weaponLevel);
    const weapon = getWeaponById(this.equippedWeaponId, this.playerFaction);
    const baseColor = this.weaponLevel === 0 ? new THREE.Color(weapon.accentHex).getHex() : tier.auraColorNum;
    this.playerRig.weaponGlowMat.color.setHex(baseColor);
    this.playerRig.weaponGlowMat.emissive.setHex(baseColor);
    this.playerRig.weaponGlowMat.emissiveIntensity =
      this.weaponLevel === 0 ? 0.45 : 0.78 + this.weaponLevel * 0.35;

    if (tier.hasPointLight) {
      this.weaponPointLight.color.setHex(tier.auraColorNum);
      this.weaponPointLight.intensity = 2.6 + (this.weaponLevel - 3) * 0.9;
    } else {
      this.weaponPointLight.intensity = 0;
    }
  }

  private spawnOreVeins(): void {
    const veinPositions = [
      { x: -12, z: 8 },
      { x: 13, z: 8 },
      { x: 0, z: -17 },
      { x: -24, z: 4 },
      { x: 24, z: 4 },
      { x: -12, z: -28 },
      { x: 12, z: -28 },
      { x: -20, z: 22 },
      { x: 20, z: 22 },
      { x: -38, z: 8 },
      { x: 38, z: 8 },
      { x: 0, z: -38 },
    ];
    veinPositions.forEach((pos, idx) => {
      const visual = createPrimeOreVeinMesh(this.mats);
      const y = this.groundY(pos.x, pos.z);
      visual.group.position.set(pos.x, y, pos.z);
      this.worldGroup.add(visual.group);
      this.oreVeins.push({
        id: `ore_${idx}`,
        x: pos.x,
        z: pos.z,
        depleted: false,
        respawnTimer: 0,
        group: visual.group,
        shards: visual.shards,
      });
    });
  }

  private spawnBaseNpcs(mapId: MapId): void {
    const mapCfg = MAP_CONFIGS[mapId];
    if (!mapCfg.ownerFaction || !mapCfg.hqPos) return;

    const faction = mapCfg.ownerFaction;
    const base = mapCfg.hqPos;
    const roles: Array<{ role: NpcRole; name: string; title: string; dx: number; dz: number }> = [
      { role: 'commander', name: 'Komandan Bangsa', title: 'Misi, Promosi & Kronik', dx: -6.8, dz: -12.6 },
      { role: 'refiner', name: 'Ahli Tambang', title: 'Pemurni Ore → Talik', dx: -3.2, dz: -15.4 },
      { role: 'blacksmith', name: 'Pandai Besi', title: 'Tempa Senjata & Zirah', dx: 3.2, dz: -15.4 },
      { role: 'merchant', name: 'Pedagang Logistik', title: 'Ramuan & Rampasan', dx: 6.8, dz: -12.6 },
    ];

    roles.forEach((r) => {
      const x = base.x + r.dx;
      const z = base.z + r.dz;
      const rig = createCharacterRig(faction, this.mats, { scale: 1.06, npcRole: r.role });
      rig.root.position.set(x, this.groundY(x, z), z);
      // Face South toward player spawn on the HQ deck
      rig.root.rotation.y = Math.atan2(base.x - x, base.z - 6 - z);
      this.worldGroup.add(rig.root);
      this.npcs.push({
        id: `${faction}_${r.role}`,
        faction,
        role: r.role,
        name: r.name,
        title: r.title,
        x,
        z,
        rig,
      });
    });
  }

  private spawnMutants(mapId: MapId): void {
    const hqSpecs: Array<{ x: number; z: number; archetype: MutantArchetype }> = [
      { x: -34, z: -12, archetype: 'stalker' },
      { x: 34, z: -12, archetype: 'spitter' },
      { x: -24, z: -38, archetype: 'stalker' },
      { x: 24, z: -38, archetype: 'brute' },
      { x: -56, z: -30, archetype: 'spitter' },
      { x: 56, z: -30, archetype: 'stalker' },
      { x: -78, z: 12, archetype: 'brute' },
      { x: 78, z: 12, archetype: 'spitter' },
      { x: -52, z: -76, archetype: 'stalker' },
      { x: 52, z: -76, archetype: 'brute' },
      { x: -16, z: -84, archetype: 'spitter' },
      { x: 18, z: -84, archetype: 'stalker' },
      { x: -86, z: -48, archetype: 'brute' },
      { x: 86, z: -48, archetype: 'spitter' },
      { x: -64, z: 54, archetype: 'stalker' },
      { x: 64, z: 54, archetype: 'brute' },
    ];

    const cragSpecs: Array<{ x: number; z: number; archetype: MutantArchetype }> = [
      { x: -66, z: -10, archetype: 'stalker' },
      { x: -72, z: 24, archetype: 'spitter' },
      { x: -46, z: 58, archetype: 'brute' },
      { x: -24, z: 82, archetype: 'stalker' },
      { x: 38, z: 68, archetype: 'spitter' },
      { x: 72, z: 28, archetype: 'stalker' },
      { x: 76, z: -14, archetype: 'brute' },
      { x: 36, z: -78, archetype: 'spitter' },
      { x: -36, z: -78, archetype: 'stalker' },
      { x: 0, z: -94, archetype: 'brute' },
      { x: -84, z: -42, archetype: 'stalker' },
      { x: 84, z: -42, archetype: 'spitter' },
      { x: -56, z: 86, archetype: 'brute' },
      { x: 56, z: 86, archetype: 'stalker' },
    ];

    const specs = mapId === 'crag_mine' ? cragSpecs : hqSpecs;
    const prefix =
      mapId === 'iron_hq'
        ? 'Basalt'
        : mapId === 'terra_hq'
          ? 'Ngarai'
          : mapId === 'astral_hq'
            ? 'Aether'
            : 'Cartella';
    const names: Record<MutantArchetype, string> = {
      stalker: `${prefix} Stalker`,
      spitter: `${prefix} Spitter`,
      brute: `${prefix} Brute`,
    };

    specs.forEach((s, idx) => {
      const rig = createMutantRig(s.archetype, this.mats);
      const y = this.groundY(s.x, s.z);
      rig.root.position.set(s.x, y, s.z);
      this.worldGroup.add(rig.root);

      const scaleBoost = mapId === 'crag_mine' ? 1.15 : 1.0;
      const maxHp = Math.round((s.archetype === 'brute' ? 210 : s.archetype === 'spitter' ? 115 : 130) * scaleBoost);
      const attack = Math.round((s.archetype === 'brute' ? 28 : s.archetype === 'spitter' ? 18 : 16) * scaleBoost);
      const speed = s.archetype === 'stalker' ? 6.8 : s.archetype === 'spitter' ? 5.2 : 4.4;

      this.mutants.push({
        id: `mutant_${idx}`,
        archetype: s.archetype,
        name: names[s.archetype],
        x: s.x,
        z: s.z,
        homeX: s.x,
        homeZ: s.z,
        yaw: Math.random() * Math.PI * 2,
        hp: maxHp,
        maxHp,
        attack,
        defense: s.archetype === 'brute' ? 14 : 6,
        speed,
        alive: true,
        koTimer: 0,
        respawnTimer: 0,
        attackCd: 0.6 + Math.random(),
        windupTimer: 0,
        hitFlashTimer: 0,
        walkPhase: Math.random() * 6,
        rig,
      });
    });
  }

  private spawnSoldiers(mapId: MapId): void {
    const mapCfg = MAP_CONFIGS[mapId];
    if (mapId === 'crag_mine') {
      const outposts: Record<FactionId, { x: number; z: number }> = {
        iron: { x: -64, z: -44 },
        terra: { x: 64, z: -44 },
        astral: { x: 0, z: 74 },
      };
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((faction) => {
        const outpost = outposts[faction];
        for (let i = 0; i < 4; i++) {
          const rig = createCharacterRig(faction, this.mats, { scale: 0.96 });
          const laneOffset = (i - 1.5) * 4.2;
          const startT = 0.22 + i * 0.14;
          const sx = outpost.x * (1 - startT) + laneOffset * 0.65;
          const sz = outpost.z * (1 - startT) + laneOffset * 0.65;
          rig.root.position.set(sx, this.groundY(sx, sz), sz);
          this.worldGroup.add(rig.root);

          const maxHp = faction === 'iron' ? 200 : faction === 'terra' ? 175 : 155;
          this.soldiers.push({
            id: `soldier_${faction}_${i}`,
            faction,
            x: sx,
            z: sz,
            yaw: Math.atan2(-sx, -sz),
            hp: maxHp,
            maxHp,
            alive: true,
            koTimer: 0,
            respawnTimer: 0,
            attackCd: Math.random() * 1.2,
            hitFlashTimer: 0,
            walkPhase: Math.random() * 6,
            laneOffset,
            rig,
          });
        }
      });
      return;
    }

    // HQ maps: 4 Patrol Guards defending the outer road perimeter of the faction's home sector
    if (!mapCfg.ownerFaction || !mapCfg.hqPos) return;
    const faction = mapCfg.ownerFaction;
    const patrolSpots = [
      { x: -16, z: 8 },
      { x: 16, z: 8 },
      { x: -24, z: -18 },
      { x: 24, z: -18 },
    ];
    patrolSpots.forEach((pt, i) => {
      const rig = createCharacterRig(faction, this.mats, { scale: 0.96 });
      rig.root.position.set(pt.x, this.groundY(pt.x, pt.z), pt.z);
      this.worldGroup.add(rig.root);
      const maxHp = faction === 'iron' ? 210 : faction === 'terra' ? 185 : 165;
      this.soldiers.push({
        id: `guard_${faction}_${i}`,
        faction,
        x: pt.x,
        z: pt.z,
        yaw: Math.PI,
        hp: maxHp,
        maxHp,
        alive: true,
        koTimer: 0,
        respawnTimer: 0,
        attackCd: Math.random() * 1.0,
        hitFlashTimer: 0,
        walkPhase: Math.random() * 6,
        laneOffset: (i - 1.5) * 6,
        rig,
      });
    });
  }

  private spawnPitBosses(mapId: MapId): void {
    if (mapId === 'crag_mine') {
      const belMesh = createPitBossMesh(this.mats);
      belMesh.root.position.set(0, this.groundY(0, -68), -68);
      this.worldGroup.add(belMesh.root);

      const kalMesh = createKallianaBossMesh(this.mats);
      kalMesh.root.position.set(-58, this.groundY(-58, 46), 46);
      this.worldGroup.add(kalMesh.root);

      this.pitBosses = [
        {
          id: 'belpheron',
          name: 'PIT BOSS: BELPHERON',
          title: 'Penjaga Kapsul Talik · Crag Utara',
          accentHex: '#f43f5e',
          colorNum: 0xf43f5e,
          x: 0,
          z: -68,
          homeX: 0,
          homeZ: -68,
          yaw: 0,
          hp: 950,
          maxHp: 950,
          alive: true,
          respawnTimer: 0,
          attackCd: 1.5,
          slamCd: 4.5,
          hitFlashTimer: 0,
          walkPhase: 0,
          mesh: belMesh,
        },
        {
          id: 'kalliana',
          name: 'PIT BOSS: KALLIANA',
          title: 'Ratu Aether · Kawah Barat Daya',
          accentHex: '#c084fc',
          colorNum: 0xa855f7,
          x: -58,
          z: 46,
          homeX: -58,
          homeZ: 46,
          yaw: 0.8,
          hp: 820,
          maxHp: 820,
          alive: true,
          respawnTimer: 0,
          attackCd: 1.2,
          slamCd: 4.0,
          hitFlashTimer: 0,
          walkPhase: 0,
          mesh: kalMesh,
        },
      ];
      return;
    }

    // Each HQ map also has a Sector Mini-Boss deep in its northern hunting valley
    const bx = mapId === 'iron_hq' ? -36 : mapId === 'terra_hq' ? 36 : 0;
    const bz = -68;
    const isKalliana = mapId === 'astral_hq';
    const mesh = isKalliana ? createKallianaBossMesh(this.mats) : createPitBossMesh(this.mats);
    mesh.root.position.set(bx, this.groundY(bx, bz), bz);
    this.worldGroup.add(mesh.root);

    this.pitBosses = [
      {
        id: isKalliana ? 'kalliana' : 'belpheron',
        name:
          mapId === 'iron_hq'
            ? 'ELIT SEKTOR: TITAN BASALT'
            : mapId === 'terra_hq'
              ? 'ELIT SEKTOR: GOLEM NGARAI'
              : 'ELIT SEKTOR: KALLIANA AETHER',
        title: `Penjaga Lembah ${MAP_CONFIGS[mapId].shortName}`,
        accentHex: isKalliana ? '#c084fc' : '#f43f5e',
        colorNum: isKalliana ? 0xa855f7 : 0xf43f5e,
        x: bx,
        z: bz,
        homeX: bx,
        homeZ: bz,
        yaw: 0,
        hp: 620,
        maxHp: 620,
        alive: true,
        respawnTimer: 0,
        attackCd: 1.6,
        slamCd: 4.8,
        hitFlashTimer: 0,
        walkPhase: 0,
        mesh,
      },
    ];
  }

  // --- Public Game Lifecycle API ---

  public startGame(
    faction: FactionId,
    saved?: PersistedProgress | null,
    mapOverride?: MapId | null,
    nearPortal = false,
  ): void {
    this.playerFaction = faction;
    const cfg = FACTION_CONFIGS[faction];

    if (saved && saved.faction === faction) {
      this.level = saved.level;
      this.xp = saved.xp;
      // Enforce Lv.3 job gating cleanly on saved progress too
      this.classId =
        this.level >= JOB_SELECT_LEVEL &&
        saved.classId &&
        CLASS_CONFIGS[saved.classId]?.faction === faction
          ? saved.classId
          : null;
      this.promoted = Boolean(saved.promoted && this.classId && this.level >= JOB_PROMOTE_LEVEL);
      this.pt = { ...saved.pt };
      this.ptXp = { ...saved.ptXp };
      this.cpt = saved.cpt ?? 0;
      this.inventory = normalizeInventory(saved.inventory, faction);
      this.equippedWeaponId =
        saved.equippedWeaponId && WEAPON_CATALOG[saved.equippedWeaponId]
          ? saved.equippedWeaponId
          : cfg.starterWeaponId;
      if (!this.inventory.weapons.includes(this.equippedWeaponId)) {
        this.inventory.weapons = [this.equippedWeaponId, ...this.inventory.weapons];
      }
      this.equippedArmor = normalizeEquippedArmor(saved.equippedArmor, faction);
      for (const slot of ARMOR_SLOTS) {
        const aid = this.equippedArmor[slot];
        if (!this.inventory.armors.includes(aid)) {
          this.inventory.armors = [...this.inventory.armors, aid];
        }
      }
      this.weaponLevel = saved.weaponLevel;
      this.armorLevel = saved.armorLevel ?? 0;
      this.equippedRing = saved.equippedRing ?? null;
      this.equippedAmulet = saved.equippedAmulet ?? null;
      this.kills = saved.kills;
      this.oreMined = saved.oreMined;
      this.dominance = { ...saved.dominance };
    } else {
      this.classId = null; // Start as Rekrut at Lv.1, pick Job at Lv.3
      this.promoted = false;
      this.level = 1;
      this.xp = 0;
      this.pt = { melee: 1, ranged: 1, force: 1, defense: 1 };
      this.ptXp = { melee: 0, ranged: 0, force: 0, defense: 0 };
      this.cpt = 0;
      this.inventory = createDefaultInventory(faction);
      this.equippedWeaponId = cfg.starterWeaponId;
      this.equippedArmor = getStarterArmorSet(faction, 1); // Lv.1 Recruit Armor set!
      this.weaponLevel = 0;
      this.armorLevel = 0;
      this.equippedRing = null;
      this.equippedAmulet = null;
      this.kills = 0;
      this.oreMined = 0;
      this.dominance = { iron: 34, terra: 33, astral: 33 };
    }

    this.screenState = 'playing';
    document.body.dataset.state = 'playing';
    this.callbacks.onScreenStateChange('playing');

    this.buildPlayerMesh(faction);
    this.recomputeMaxVitals(true);

    const targetMap: MapId =
      mapOverride && MAP_CONFIGS[mapOverride]
        ? mapOverride
        : saved?.faction === faction && saved.currentMap && MAP_CONFIGS[saved.currentMap]
          ? saved.currentMap
          : getHomeMapForFaction(faction);

    this.camPitch = 0.34;
    this.camDistance = 16.5;
    this.camPresetIndex = 0;
    this.siegeMode = false;
    this.mechActive = false;
    this.battleMechRig.root.visible = false;
    this.playerRig.root.visible = true;
    this.guardianActive = false;
    this.guardianRemaining = 0;
    this.guardianVisual.root.visible = false;
    this.buffRemaining = 0;
    this.skillCooldowns = [0, 0, 0];
    this.skill4Cooldown = 0;
    this.potionCooldowns = [0, 0];
    this.keysHeld.clear();

    this.loadMap(targetMap, undefined, false);

    if (nearPortal) {
      const portal = getPortalsForMap(targetMap)[0];
      if (portal) {
        const len = Math.hypot(portal.x, portal.z) || 1;
        this.px = portal.x - (portal.x / len) * 6.4;
        this.pz = portal.z - (portal.z / len) * 6.4;
        this.pyaw = Math.atan2(portal.x - this.px, portal.z - this.pz);
        this.camYaw = this.pyaw + Math.PI;
        this.portalCooldown = 0;
        const py = this.groundY(this.px, this.pz);
        this.playerRig.root.position.set(this.px, py, this.pz);
        this.playerRig.root.rotation.y = this.pyaw;
        const lookY = py + 2.2;
        const initCamX = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDistance;
        const initCamZ = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDistance;
        const initCamY = Math.max(
          lookY + Math.sin(this.camPitch) * this.camDistance,
          this.groundY(initCamX, initCamZ) + 1.25,
        );
        this.camera.position.set(initCamX, initCamY, initCamZ);
        this.camera.lookAt(portal.x, this.groundY(portal.x, portal.z) + 3.4, portal.z);
      }
    }

    const title = getCharacterJobTitle(this.playerFaction, this.classId, this.promoted);
    this.addLog(
      `Bergabung dengan ${cfg.name} sebagai ${title} di ${MAP_CONFIGS[targetMap].name}. Tekan [M] untuk melihat Peta 4 Zona & lokasi Portal!`,
      'info',
    );
    this.emitHudSnapshot();
  }

  public setScreenState(state: GameScreenState): void {
    this.screenState = state;
    document.body.dataset.state = state;
    if (state !== 'playing') {
      this.keysHeld.clear();
      this.isDraggingCam = false;
    }
    this.callbacks.onScreenStateChange(state);
    this.emitHudSnapshot();
  }

  public respawnPlayer(): void {
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const homeMap = getHomeMapForFaction(this.playerFaction);
    this.siegeMode = false;
    this.mechActive = false;
    this.battleMechRig.root.visible = false;
    this.playerRig.root.visible = true;
    this.recomputeMaxVitals(true);
    this.screenState = 'playing';
    document.body.dataset.state = 'playing';
    this.callbacks.onScreenStateChange('playing');

    if (this.currentMap !== homeMap) {
      this.loadMap(homeMap, undefined, false);
    } else {
      this.px = cfg.spawnPos.x;
      this.pz = cfg.spawnPos.z;
      this.pyaw = cfg.spawnFacing;
    }
    this.addLog(`Bangkit kembali di ${cfg.baseName}.`, 'info');
    this.emitHudSnapshot();
  }

  public teleportToBase(): void {
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const homeMap = getHomeMapForFaction(this.playerFaction);
    this.siegeMode = false;
    if (this.currentMap !== homeMap) {
      this.loadMap(homeMap, undefined, false);
    } else {
      this.px = cfg.spawnPos.x;
      this.pz = cfg.spawnPos.z;
      this.pyaw = cfg.spawnFacing;
    }
    this.addLog(`Kembali cepat ke ${cfg.baseName}.`, 'info');
    this.persistNow();
    this.emitHudSnapshot();
  }

  public toggleMute(): boolean {
    const muted = soundEngine.toggleMute();
    this.emitHudSnapshot();
    return muted;
  }

  // --- NPC Actions ---

  public acceptQuest(questId: string): void {
    this.quests = this.quests.map((q) =>
      q.id === questId && q.status === 'available' ? { ...q, status: 'active' } : q,
    );
    const q = this.quests.find((item) => item.id === questId);
    if (q) this.addLog(`Misi diterima: ${q.title}`, 'reward');
    this.emitHudSnapshot();
  }

  public claimQuest(questId: string): void {
    const q = this.quests.find((item) => item.id === questId && item.status === 'completed');
    if (!q) return;
    this.quests = this.quests.map((item) =>
      item.id === questId ? { ...item, status: 'claimed' } : item,
    );
    this.inventory = {
      ...this.inventory,
      primeOre: this.inventory.primeOre + q.rewardOre,
      batuTempa: this.inventory.batuTempa + q.rewardBatuTempa,
      credits: this.inventory.credits + q.rewardCredits,
    };
    this.awardXp(q.rewardXp);
    if (q.rewardCpt) this.awardCpt(q.rewardCpt);
    soundEngine.playUpgradeResult(true);
    this.addLog(
      `Hadiah misi "${q.title}" diklaim (+${q.rewardXp} XP, +${q.rewardCredits} ${FACTION_CONFIGS[this.playerFaction].currencyName}, +${q.rewardBatuTempa} Talik Ignis).`,
      'reward',
    );
    this.persistNow();
    this.emitHudSnapshot();
  }

  public selectJob(chosenClassId: ClassId): { ok: boolean; message: string } {
    if (this.classId) {
      return { ok: false, message: 'Anda sudah memilih Job pertama!' };
    }
    if (this.level < JOB_SELECT_LEVEL) {
      return {
        ok: false,
        message: `Capai Level ${JOB_SELECT_LEVEL} terlebih dahulu untuk memilih Job!`,
      };
    }
    const cls = CLASS_CONFIGS[chosenClassId];
    if (!cls || cls.faction !== this.playerFaction) {
      return { ok: false, message: 'Job tersebut tidak sesuai dengan bangsamu.' };
    }
    this.classId = chosenClassId;
    this.recomputeMaxVitals(true);
    const py = this.groundY(this.px, this.pz);
    soundEngine.playWarHorn();
    this.spawnShockwave(this.px, py + 0.3, this.pz, 0x22d3ee, 8.5, 0.65);
    this.spawnParticleBurst(this.px, py + 1.8, this.pz, 0x22d3ee, 32, 7.5);
    this.addLog(
      `PILIH JOB BERHASIL! Kini menjadi ${cls.name} — Ultimate [4] ${cls.ultimateName} terbuka!`,
      'reward',
    );
    this.triggerWarBanner(
      `JOB DIPILIH: ${cls.name.toUpperCase()}!`,
      `Skill Ultimate [4] "${cls.ultimateName}" & bonus atribut kelas kini aktif!`,
      FACTION_CONFIGS[this.playerFaction].accentHex,
      6.5,
    );
    this.persistNow();
    this.emitHudSnapshot();
    return {
      ok: true,
      message: `Selamat! Anda resmi memilih Job ${cls.name} dan membuka Ultimate [4] ${cls.ultimateName}!`,
    };
  }

  public promoteClass(): { ok: boolean; message: string } {
    if (!this.classId) {
      return {
        ok: false,
        message: `Pilih Job pertama di Level ${JOB_SELECT_LEVEL} terlebih dahulu sebelum Promosi Elit!`,
      };
    }
    if (this.promoted) {
      return { ok: false, message: 'Anda sudah menyelesaikan Promosi Kelas Elit!' };
    }
    if (this.level < JOB_PROMOTE_LEVEL) {
      return {
        ok: false,
        message: `Capai Level ${JOB_PROMOTE_LEVEL} terlebih dahulu untuk Promosi Kelas Elit.`,
      };
    }
    this.promoted = true;
    this.recomputeMaxVitals(true);
    const cls = CLASS_CONFIGS[this.classId];
    const py = this.groundY(this.px, this.pz);
    soundEngine.playWarHorn();
    this.spawnShockwave(this.px, py + 0.3, this.pz, 0xfacc15, 9, 0.7);
    this.spawnParticleBurst(this.px, py + 1.8, this.pz, 0xfacc15, 36, 8);
    this.addLog(`PROMOSI KELAS BERHASIL! Gelar baru: ${cls.promotedName} (+15% ATK, DEF & HP)!`, 'reward');
    this.triggerWarBanner(
      `PROMOSI KELAS: ${cls.promotedName.toUpperCase()}!`,
      'Kekuatan penuh kelas elit terbuka (+15% seluruh atribut tempur).',
      '#facc15',
      6.5,
    );
    this.persistNow();
    this.emitHudSnapshot();
    return { ok: true, message: `Selamat! Anda resmi dipromosikan menjadi ${cls.promotedName}!` };
  }

  public equipWeapon(weaponId: string): { ok: boolean; message: string } {
    const weapon = WEAPON_CATALOG[weaponId];
    if (!weapon) return { ok: false, message: 'Senjata tidak ditemukan.' };
    if (!this.inventory.weapons.includes(weaponId)) {
      return { ok: false, message: 'Senjata belum dimiliki di dalam Tas.' };
    }
    if (this.level < weapon.minLevel) {
      return {
        ok: false,
        message: `${weapon.name} memerlukan minimal Level ${weapon.minLevel}!`,
      };
    }
    if (weapon.factionOnly && weapon.factionOnly !== this.playerFaction) {
      return {
        ok: false,
        message: `${weapon.name} khusus untuk bangsa ${FACTION_CONFIGS[weapon.factionOnly].name}.`,
      };
    }
    this.equippedWeaponId = weaponId;
    this.applyEquippedWeaponMesh();
    this.applyWeaponGlow();
    soundEngine.playMineChime();
    this.addLog(`Memasang senjata: ${weapon.name} (${weapon.typeLabel}).`, 'reward');
    this.persistNow();
    this.emitHudSnapshot();
    return { ok: true, message: `${weapon.name} berhasil dipasang!` };
  }

  public buyWeapon(weaponId: string): { ok: boolean; message: string } {
    const res = buyWeaponFromShop(this.inventory, weaponId);
    if (res.ok) {
      this.inventory = res.inventory;
      soundEngine.playMineChime();
      this.addLog(res.message, 'reward');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return { ok: res.ok, message: res.message };
  }

  public equipArmor(armorId: string): { ok: boolean; message: string } {
    const armor = ARMOR_CATALOG[armorId];
    if (!armor) return { ok: false, message: 'Zirah tidak ditemukan.' };
    if (!this.inventory.armors.includes(armorId)) {
      return { ok: false, message: 'Zirah belum dimiliki di dalam Inventory.' };
    }
    if (armor.faction !== this.playerFaction) {
      return {
        ok: false,
        message: `${armor.name} khusus untuk bangsa ${FACTION_CONFIGS[armor.faction].name}.`,
      };
    }
    if (this.level < armor.minLevel) {
      return {
        ok: false,
        message: `${armor.name} memerlukan minimal Level ${armor.minLevel}!`,
      };
    }
    this.equippedArmor = {
      ...this.equippedArmor,
      [armor.slot]: armorId,
    };
    if (this.playerGlb) {
      applyGlbArmorVisuals(
        this.playerGlb,
        getEquippedArmorTierMap(this.equippedArmor, this.playerFaction),
      );
    }
    this.recomputeMaxVitals(false);
    soundEngine.playMineChime();
    const totals = getEquippedArmorTotals(this.equippedArmor, this.playerFaction);
    this.addLog(
      `Memasang ${armor.name} (${armor.slotLabel} · ${armor.tierLabel}).${totals.setBonusLabel ? ` ${totals.setBonusLabel}!` : ''}`,
      'reward',
    );
    this.persistNow();
    this.emitHudSnapshot();
    return { ok: true, message: `${armor.name} berhasil dipasang!` };
  }

  public buyArmor(armorId: string): { ok: boolean; message: string } {
    const res = buyArmorFromShop(this.inventory, armorId, this.playerFaction);
    if (res.ok) {
      this.inventory = res.inventory;
      soundEngine.playMineChime();
      this.addLog(res.message, 'reward');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return { ok: res.ok, message: res.message };
  }

  public refineOre(
    batches = 1,
    talikKind: 'ignis' | 'favor' = 'ignis',
  ): { ok: boolean; message: string } {
    const res = refinePrimeOre(this.inventory, batches, talikKind);
    if (res.ok) {
      this.inventory = res.inventory;
      soundEngine.playMineChime();
      this.addLog(res.message, 'reward');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return { ok: res.ok, message: res.message };
  }

  public upgradeWeapon(
    useStabilizer = false,
  ): { ok: boolean; outcome: string; message: string; newLevel: number } {
    const res = attemptWeaponUpgrade(this.weaponLevel, this.inventory, Math.random, useStabilizer);
    if (res.ok) {
      this.inventory = res.inventory;
      this.weaponLevel = res.newWeaponLevel;
      this.applyWeaponGlow();
      const succeeded = res.outcome === 'success';
      soundEngine.playUpgradeResult(succeeded);
      this.spawnParticleBurst(
        this.px,
        this.groundY(this.px, this.pz) + 1.5,
        this.pz,
        succeeded ? getWeaponTier(this.weaponLevel).auraColorNum : 0xef4444,
        24,
        6,
      );
      this.addLog(res.message, succeeded ? 'reward' : 'warning');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return {
      ok: res.ok,
      outcome: res.outcome,
      message: res.message,
      newLevel: this.weaponLevel,
    };
  }

  public upgradeArmor(
    useStabilizer = false,
  ): { ok: boolean; outcome: string; message: string; newLevel: number } {
    const res = attemptArmorUpgrade(this.armorLevel, this.inventory, Math.random, useStabilizer);
    if (res.ok) {
      this.inventory = res.inventory;
      this.armorLevel = res.newWeaponLevel;
      this.recomputeMaxVitals(false);
      const succeeded = res.outcome === 'success';
      soundEngine.playUpgradeResult(succeeded);
      this.spawnParticleBurst(
        this.px,
        this.groundY(this.px, this.pz) + 1.5,
        this.pz,
        succeeded ? 0x38bdf8 : 0xef4444,
        24,
        6,
      );
      this.addLog(res.message, succeeded ? 'reward' : 'warning');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return {
      ok: res.ok,
      outcome: res.outcome,
      message: res.message,
      newLevel: this.armorLevel,
    };
  }

  public equipAccessory(itemId: string | null, slot: 'ring' | 'amulet'): void {
    if (!itemId) {
      if (slot === 'ring') this.equippedRing = null;
      else this.equippedAmulet = null;
      this.addLog(`Melepas aksesoris slot ${slot === 'ring' ? 'Cincin' : 'Amulet'}.`, 'info');
    } else {
      const found = this.inventory.accessories.find((a) => a.id === itemId && a.slot === slot);
      if (!found) return;
      if (slot === 'ring') this.equippedRing = found;
      else this.equippedAmulet = found;
      soundEngine.playMineChime();
      this.addLog(`Memasang ${found.name} (${found.desc}).`, 'reward');
    }
    this.recomputeMaxVitals(false);
    this.persistNow();
    this.emitHudSnapshot();
  }

  public buyItem(
    item: 'hpPotion' | 'fpPotion' | 'stabilizer',
    qty = 1,
  ): { ok: boolean; message: string } {
    const res = buyMerchantItem(this.inventory, item, qty);
    if (res.ok) {
      this.inventory = res.inventory;
      soundEngine.playMineChime();
      this.addLog(res.message, 'reward');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return { ok: res.ok, message: res.message };
  }

  public sellLoot(): { ok: boolean; message: string } {
    const res = sellAllLootCores(this.inventory);
    if (res.ok) {
      this.inventory = res.inventory;
      soundEngine.playMineChime();
      this.addLog(res.message, 'reward');
      this.persistNow();
      this.emitHudSnapshot();
    }
    return { ok: res.ok, message: res.message };
  }

  public usePotion(kind: 'hp' | 'fp'): void {
    if (this.screenState !== 'playing' || this.hp <= 0) return;
    const idx = kind === 'hp' ? 0 : 1;
    if (this.potionCooldowns[idx] > 0) return;

    const py = this.groundY(this.px, this.pz);
    if (kind === 'hp') {
      if (this.inventory.hpPotions <= 0) {
        this.addLog('Ramuan HP habis! Beli di Pedagang Logistik markas.', 'warning');
        this.emitHudSnapshot();
        return;
      }
      const heal = Math.round(this.maxHp * 0.45);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.inventory = { ...this.inventory, hpPotions: this.inventory.hpPotions - 1 };
      this.potionCooldowns[0] = 4.0;
      soundEngine.playMineChime();
      this.spawnParticleBurst(this.px, py + 1.4, this.pz, 0x34d399, 14, 4.5);
      this.addDamagePop(this.px, py + 2.4, this.pz, `+${heal} HP`, '#34d399', true);
      this.addLog(`Menggunakan Ramuan HP (+${heal} HP).`, 'info');
    } else {
      if (this.inventory.fpPotions <= 0) {
        this.addLog('Ramuan Energi habis! Beli di Pedagang Logistik markas.', 'warning');
        this.emitHudSnapshot();
        return;
      }
      const restore = Math.round(this.maxEnergy * 0.55);
      this.energy = Math.min(this.maxEnergy, this.energy + restore);
      this.inventory = { ...this.inventory, fpPotions: this.inventory.fpPotions - 1 };
      this.potionCooldowns[1] = 4.0;
      soundEngine.playMineChime();
      this.spawnParticleBurst(this.px, py + 1.4, this.pz, 0x38bdf8, 14, 4.5);
      this.addDamagePop(this.px, py + 2.4, this.pz, `+${restore} FP`, '#38bdf8', true);
      this.addLog(`Menggunakan Ramuan Energi (+${restore} FP).`, 'info');
    }
    this.emitHudSnapshot();
  }

  public triggerUltimate(): void {
    if (this.screenState !== 'playing') return;
    if (!this.classId) {
      this.addLog(
        `Jurus Ultimate [4] terbuka setelah memilih Job di Level ${JOB_SELECT_LEVEL}!`,
        'warning',
      );
      this.emitHudSnapshot();
      return;
    }
    if (this.skill4Cooldown > 0) return;
    const cost = 48;
    if (this.energy < cost) {
      this.addLog('Energi tidak cukup untuk Jurus Ultimate (butuh 48 FP).', 'warning');
      this.emitHudSnapshot();
      return;
    }

    const cfg = FACTION_CONFIGS[this.playerFaction];
    const cls = CLASS_CONFIGS[this.classId];
    this.energy -= cost;
    this.skill4Cooldown = this.skill4MaxCooldown;
    const py = this.groundY(this.px, this.pz);

    soundEngine.playWarHorn();
    this.camTrauma = Math.min(1, this.camTrauma + 0.65);

    const target = this.getLockedOrNearestHostile(this.siegeMode ? 32 : 20);
    const tx = target ? target.x : this.px + Math.sin(this.pyaw) * 10;
    const tz = target ? target.z : this.pz + Math.cos(this.pyaw) * 10;
    if (target) {
      this.pyaw = Math.atan2(tx - this.px, tz - this.pz);
    }

    const dmgRes = calculateDamage({
      faction: this.playerFaction,
      classId: this.classId,
      promoted: this.promoted,
      cpt: this.cpt,
      equippedWeaponId: this.equippedWeaponId,
      equippedRing: this.equippedRing,
      equippedAmulet: this.equippedAmulet,
      level: this.level,
      pt: this.pt,
      weaponLevel: this.weaponLevel,
      skillMultiplier: 3.45,
      attackPtType: cls.preferredPt,
      targetDefense: target?.defense ?? 8,
      siegeActive: this.siegeMode,
      mechActive: this.mechActive,
      buffActive: this.buffRemaining > 0,
      warBuffActive: this.coreWar.winnerFaction === this.playerFaction,
    });

    if (this.classId === 'iron_tech' || this.classId === 'terra_psion') {
      const heal = Math.round(this.maxHp * 0.42);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      this.addDamagePop(this.px, py + 2.5, this.pz, `+${heal} HP`, '#34d399', true);
    } else if (this.classId === 'terra_driver' && this.mechActive) {
      this.mechShield = this.mechMaxShield;
      this.addDamagePop(this.px, py + 3.4, this.pz, 'Perisai MAU Penuh!', '#facc15', true);
    }

    this.spawnShockwave(tx, this.groundY(tx, tz) + 0.3, tz, cfg.emissiveNum, 10.5, 0.65);
    this.spawnParticleBurst(tx, this.groundY(tx, tz) + 1.8, tz, cfg.emissiveNum, 34, 8.5);
    this.applyPlayerAreaDamage(tx, tz, 9.5, dmgRes.damage, true, cls.preferredPt);
    this.gainPlayerPt(cls.preferredPt, 18);
    this.addLog(`ULTIMATE: ${cls.ultimateName}! Menghantam musuh di area target!`, 'combat');
    this.emitHudSnapshot();
  }

  public cycleTarget(): void {
    if (this.screenState !== 'playing') return;
    const candidates = this.collectHostileTargets(42);
    if (candidates.length === 0) {
      this.lockedTargetId = null;
      this.autoAttack = false;
      this.targetReticle.root.visible = false;
      this.addLog('Tidak ada musuh dalam jangkauan radar target.', 'info');
      this.emitHudSnapshot();
      return;
    }
    const curIdx = candidates.findIndex((c) => c.id === this.lockedTargetId);
    const next = candidates[(curIdx + 1) % candidates.length];
    this.lockedTargetId = next.id;
    soundEngine.playMineChime();
    this.addLog(`Target terkunci: ${next.name} (${Math.round(next.distance)}m).`, 'info');
    this.emitHudSnapshot();
  }

  public toggleAutoAttack(): void {
    if (this.screenState !== 'playing') return;
    if (!this.lockedTargetId) {
      this.cycleTarget();
      if (!this.lockedTargetId) return;
    }
    this.autoAttack = !this.autoAttack;
    this.addLog(
      this.autoAttack ? 'Auto-Serang AKTIF mengejar target terkunci.' : 'Auto-Serang dimatikan.',
      'info',
    );
    this.emitHudSnapshot();
  }

  private triggerWarBanner(text: string, subtext: string, accentHex: string, duration = 6.0): void {
    this.warBanner = { text, subtext, accentHex };
    this.warBannerTimer = duration;
  }

  // --- Combat & Skill Triggers ---

  public triggerAttack(): void {
    if (this.screenState !== 'playing') return;
    this.attackBuffer = 0.14;
  }

  public triggerSkill(slot: 1 | 2 | 3): void {
    if (this.screenState !== 'playing') return;
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const idx = slot - 1;
    const skill = slot === 1 ? cfg.skills.s1 : slot === 2 ? cfg.skills.s2 : cfg.skills.s3;

    // Allow toggling OFF Siege Mode or dismounting Battle Mech freely
    if (slot === 1 && this.playerFaction === 'iron' && this.siegeMode) {
      this.siegeMode = false;
      soundEngine.playSkillActivate('siege');
      this.addLog('Mode Pengepungan dinonaktifkan. Mobilitas pulih.', 'info');
      this.emitHudSnapshot();
      return;
    }
    if (slot === 1 && this.playerFaction === 'terra' && this.mechActive) {
      this.mechActive = false;
      this.battleMechRig.root.visible = false;
      this.playerRig.root.visible = true;
      soundEngine.playSkillActivate('mech');
      this.addLog('Keluar dari Battle Mech.', 'info');
      this.emitHudSnapshot();
      return;
    }

    if (this.skillCooldowns[idx] > 0) return;
    if (this.energy < skill.energyCost) {
      this.addLog(`Energi tidak cukup untuk ${skill.name}.`, 'warning');
      this.emitHudSnapshot();
      return;
    }

    this.energy -= skill.energyCost;
    this.skillCooldowns[idx] = skill.cooldown;
    const py = this.groundY(this.px, this.pz);

    if (slot === 1) {
      if (this.playerFaction === 'iron') {
        this.siegeMode = true;
        soundEngine.playSkillActivate('siege');
        this.spawnShockwave(this.px, py + 0.15, this.pz, 0xf97316, 4.5, 0.4);
        this.addLog('Mode Pengepungan AKTIF! Meriam bahu terbuka (3× jarak & AoE).', 'combat');
      } else if (this.playerFaction === 'terra') {
        this.mechActive = true;
        this.mechMaxShield = 240 + this.level * 24 + this.pt.defense * 10;
        this.mechShield = this.mechMaxShield;
        this.playerRig.root.visible = false;
        this.battleMechRig.root.visible = true;
        this.battleMechRig.root.position.set(this.px, py, this.pz);
        soundEngine.playSkillActivate('mech');
        this.spawnShockwave(this.px, py + 0.2, this.pz, 0xfacc15, 5.5, 0.45);
        this.spawnParticleBurst(this.px, py + 1.8, this.pz, 0xfacc15, 22, 6);
        this.camTrauma = Math.min(1, this.camTrauma + 0.35);
        this.addLog('Battle Mech dikerahkan! Perisai tempur penuh.', 'combat');
      } else {
        this.guardianActive = true;
        this.guardianRemaining = 24;
        this.guardianPos.set(this.px + 2.2, py + 2.4, this.pz + 1.2);
        this.guardianVisual.root.position.copy(this.guardianPos);
        this.guardianVisual.root.visible = true;
        soundEngine.playSkillActivate('guardian');
        this.spawnShockwave(this.px, py + 0.2, this.pz, 0x22d3ee, 5, 0.45);
        this.spawnParticleBurst(this.guardianPos.x, this.guardianPos.y, this.guardianPos.z, 0x22d3ee, 20, 5);
        this.addLog('Astral Guardian dipanggil untuk mengawal dan menyerang musuh!', 'combat');
      }
      this.gainPlayerPt('force', 8);
    } else if (slot === 2) {
      // Heavy Class Strike
      soundEngine.playAttack(this.playerFaction, true);
      this.attackSwingTimer = 0.35;
      this.camTrauma = Math.min(1, this.camTrauma + 0.42);
      const target = this.getLockedOrNearestHostile(this.siegeMode ? 28 : 16);
      const tx = target ? target.x : this.px + Math.sin(this.pyaw) * 9;
      const tz = target ? target.z : this.pz + Math.cos(this.pyaw) * 9;
      this.pyaw = Math.atan2(tx - this.px, tz - this.pz);

      const dmgRes = calculateDamage({
        faction: this.playerFaction,
        classId: this.classId,
        promoted: this.promoted,
        cpt: this.cpt,
        equippedWeaponId: this.equippedWeaponId,
        equippedRing: this.equippedRing,
        equippedAmulet: this.equippedAmulet,
        level: this.level,
        pt: this.pt,
        weaponLevel: this.weaponLevel,
        skillMultiplier: 2.35,
        attackPtType: getWeaponById(this.equippedWeaponId, this.playerFaction).ptType,
        targetDefense: target?.defense ?? 8,
        siegeActive: this.siegeMode,
        mechActive: this.mechActive,
        buffActive: this.buffRemaining > 0,
        warBuffActive: this.coreWar.winnerFaction === this.playerFaction,
      });

      this.spawnProjectile({
        x: this.px,
        y: py + (this.mechActive ? 2.4 : 1.5),
        z: this.pz,
        tx,
        ty: this.groundY(tx, tz) + 1.1,
        tz,
        speed: 32,
        damage: dmgRes.damage,
        isCrit: dmgRes.isCrit,
        aoeRadius: this.siegeMode ? 7.2 : 5.2,
        owner: 'player',
        faction: this.playerFaction,
        ptType: this.playerFaction === 'astral' ? 'force' : cfg.baseStats.attackPtType,
        color: cfg.emissiveNum,
      });
      this.gainPlayerPt(this.playerFaction === 'astral' ? 'force' : cfg.baseStats.attackPtType, 12);
    } else if (slot === 3) {
      this.buffRemaining = 10;
      soundEngine.playSkillActivate('buff');
      this.spawnShockwave(this.px, py + 0.2, this.pz, cfg.emissiveNum, 4.8, 0.45);
      this.spawnParticleBurst(this.px, py + 1.4, this.pz, cfg.emissiveNum, 18, 5);
      this.addLog(`${skill.name} aktif! Kecepatan & serangan +35% (10 dtk).`, 'combat');
      this.gainPlayerPt('force', 6);
    }

    this.emitHudSnapshot();
  }

  public triggerInteract(): void {
    if (this.screenState !== 'playing' || !this.nearby) return;

    if (this.nearby.kind === 'portal') {
      this.enterPortal(this.nearby.id);
      return;
    }

    if (this.nearby.kind === 'loot') {
      const idx = this.lootDrops.findIndex((d) => d.id === this.nearby!.id);
      if (idx >= 0) this.collectLootDrop(idx);
      return;
    }

    if (this.nearby.kind === 'npc') {
      const npc = this.npcs.find((n) => n.id === this.nearby!.id);
      if (npc) {
        this.keysHeld.clear();
        this.callbacks.onOpenNpc({
          role: npc.role,
          faction: npc.faction,
          name: npc.name,
          title: npc.title,
        });
      }
      return;
    }

    if (this.nearby.kind === 'ore') {
      const vein = this.oreVeins.find((v) => v.id === this.nearby!.id && !v.depleted);
      if (vein) {
        this.miningTargetVein = vein;
        this.miningTimer = 0.01;
        this.addLog('Menambang kristal Prime Ore...', 'info');
        this.emitHudSnapshot();
      }
      return;
    }

    if (
      this.currentMap === 'crag_mine' &&
      this.nearby.kind === 'orb' &&
      this.coreWar.orbActive &&
      !this.coreWar.orbCarrierId
    ) {
      this.coreWar.orbCarrierId = 'player';
      this.coreWar.orbCarrierFaction = this.playerFaction;
      soundEngine.playWarHorn();
      this.addLog('Anda membawa Core Orb! Bawa segera ke Altar Tengah Crag Basin!', 'war');
      this.emitHudSnapshot();
      return;
    }

    if (
      this.currentMap === 'crag_mine' &&
      this.nearby.kind === 'altar' &&
      this.coreWar.orbActive &&
      this.coreWar.orbCarrierId === 'player'
    ) {
      this.finishCoreOrbDelivery(this.playerFaction, true);
    }
  }

  public cycleCameraPreset(): void {
    const presets: Array<{ label: string; pitch: number; dist: number }> = [
      { label: 'Standar (Horizon)', pitch: 0.34, dist: 16.5 },
      { label: 'Dekat (Sinematik)', pitch: 0.14, dist: 9.5 },
      { label: 'Taktis Luas', pitch: 0.86, dist: 28.0 },
      { label: 'Panorama Perang Inti', pitch: 1.28, dist: 42.0 },
    ];
    this.camPresetIndex = (this.camPresetIndex + 1) % presets.length;
    const p = presets[this.camPresetIndex];
    this.camPitch = p.pitch;
    this.camDistance = p.dist;
    this.addLog(`Sudut kamera: ${p.label}`, 'info');
    this.emitHudSnapshot();
  }

  public resetCamera(): void {
    this.camPresetIndex = 0;
    this.camYaw = this.pyaw + Math.PI;
    this.camPitch = 0.34;
    this.camDistance = 16.5;
    this.addLog('Kamera dikembalikan ke belakang karakter.', 'info');
    this.emitHudSnapshot();
  }

  // --- Event Binding ---

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'Escape' || code === 'KeyP') {
      if (this.screenState === 'playing') {
        this.setScreenState('paused');
        return;
      }
      if (this.screenState === 'paused') {
        this.setScreenState('playing');
        return;
      }
    }
    if (code === 'KeyN') {
      this.toggleMute();
      return;
    }
    if (this.screenState !== 'playing') return;

    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    this.keysHeld.add(code);
    if (!e.repeat) {
      if (code === 'Space') this.triggerAttack();
      if (code === 'Digit1') this.triggerSkill(1);
      if (code === 'Digit2') this.triggerSkill(2);
      if (code === 'Digit3') this.triggerSkill(3);
      if (code === 'Digit4') this.triggerUltimate();
      if (code === 'KeyQ') this.usePotion('hp');
      if (code === 'KeyZ') this.usePotion('fp');
      if (code === 'Tab') this.cycleTarget();
      if (code === 'KeyF') this.toggleAutoAttack();
      if (code === 'KeyE') this.triggerInteract();
      if (code === 'KeyC') this.cycleCameraPreset();
      if (code === 'KeyR') this.resetCamera();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onWindowBlur = () => {
    this.keysHeld.clear();
    this.isDraggingCam = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.screenState !== 'playing') return;
    this.isDraggingCam = true;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCam || this.screenState !== 'playing') return;
    const dx = e.clientX - this.dragLastX;
    const dy = e.clientY - this.dragLastY;
    this.dragLastX = e.clientX;
    this.dragLastY = e.clientY;
    this.camYaw -= dx * 0.0085;
    // Ultra-wide RF-Online vertical orbit: ~2.3 deg eye-level horizon up to ~81 deg tactical top-down
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.007, 0.04, 1.42);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.isDraggingCam && this.screenState === 'playing' && e.button === 0) {
      const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
      if (moved < 6) {
        this.tryClickTarget(e.clientX, e.clientY);
      }
    }
    this.isDraggingCam = false;
  };

  private onWheel = (e: WheelEvent) => {
    if (this.screenState !== 'playing') return;
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.02, 5.0, 46.0);
  };

  private onContextMenu = (e: MouseEvent) => e.preventDefault();

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // --- Frame Scheduling (Software WebGL Safe) ---

  private afterDraw(cb: () => void): void {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 90);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // Camera shake & hitstop decay in real time
    this.camTrauma = Math.max(0, this.camTrauma - dt * 1.8);
    if (this.fxLightTimer > 0) {
      this.fxLightTimer = Math.max(0, this.fxLightTimer - dt);
      this.fxLight.intensity = (this.fxLightTimer / 0.35) * 6;
    }

    if (this.screenState === 'title') {
      this.updateAmbientWorld(dt);
      this.updateTitleCamera(dt);
    } else if (this.screenState === 'playing') {
      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - dt);
      } else {
        this.updatePlaying(dt);
      }
      this.updateAmbientWorld(dt);
      this.updateParticles(dt);
      this.updateShockwaves(dt);
      this.updateDamagePops(dt);
      this.updatePlayingCamera(dt);

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.12) {
        this.hudEmitTimer = 0;
        this.emitHudSnapshot();
      }
      this.saveThrottleTimer += dt;
      if (this.saveThrottleTimer >= 8) {
        this.saveThrottleTimer = 0;
        this.persistNow();
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private updateTitleCamera(dt: number): void {
    // Sweeping live world camera tour framing glowing Crag Basin cores & Prime Ore veins in upper-center viewport
    const angle = this.elapsed * 0.18 + 0.65;
    const targetPosX = Math.cos(angle) * 23;
    const targetPosZ = Math.sin(angle) * 23;
    const targetPosY = 10.5 + Math.sin(this.elapsed * 0.35) * 1.8;
    const k = 1 - Math.exp(-4.0 * dt);
    this.camCurrentPos.x += (targetPosX - this.camCurrentPos.x) * k;
    this.camCurrentPos.y += (targetPosY - this.camCurrentPos.y) * k;
    this.camCurrentPos.z += (targetPosZ - this.camCurrentPos.z) * k;
    this.camCurrentLook.set(0, -1.2, 0);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camCurrentLook);
    if (this.skyGroup) {
      this.skyGroup.position.set(this.camera.position.x, 0, this.camera.position.z);
    }
  }

  private updateAmbientWorld(dt: number): void {
    // Rotate Terra Citadel gears
    this.animatedBaseParts.gears.forEach((gear, idx) => {
      gear.rotation.z += dt * (idx % 2 === 0 ? 0.85 : -1.25);
    });

    // Bob floating Astral crystals & beacons
    this.animatedBaseParts.floatingCrystals.forEach((item) => {
      item.mesh.position.y = item.baseY + Math.sin(this.elapsed * 1.6 + item.phase) * 0.55;
      item.mesh.rotation.y += dt * 0.65;
    });

    // Spin Dimensional Portal Gates at map edges
    for (let i = 0; i < this.portalVisuals.length; i++) {
      const pv = this.portalVisuals[i];
      pv.vortexRing.rotation.z += dt * 1.45;
      const mat = pv.innerDisc.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.28 + Math.sin(this.elapsed * 3.2 + i * 1.3) * 0.1;
    }

    // Rotate NPC indicators & idle breathe on GLB NPCs
    for (const npc of this.npcs) {
      const ind = npc.rig.root.getObjectByName('npc_indicator');
      if (ind) {
        ind.rotation.y += dt * 2.1;
        ind.position.y = 2.95 + Math.sin(this.elapsed * 3 + npc.x) * 0.16;
      }
      if (npc.glb) {
        animateGlbCharacter(npc.glb, dt, false, 0, false, false, this.elapsed + npc.x * 0.1);
      }
    }

    // Rotate Control Core crystals & rings (visible on crag_mine)
    const isCrag = this.currentMap === 'crag_mine';
    (['iron', 'terra', 'astral'] as FactionId[]).forEach((f, idx) => {
      const coreData = this.coreWar.cores[f];
      const vis = this.coreVisuals[f];
      vis.group.visible = isCrag;
      vis.crystal.visible = isCrag && !coreData.destroyed;
      vis.ring.visible = isCrag && !coreData.destroyed;
      if (isCrag && !coreData.destroyed) {
        vis.crystal.rotation.y += dt * (this.coreWar.phase === 'active' ? 2.2 : 0.7);
        vis.ring.rotation.x = Math.sin(this.elapsed * 1.4 + idx) * 0.6;
        vis.ring.rotation.y -= dt * 1.4;
        vis.crystalMat.emissiveIntensity =
          this.coreWar.phase === 'active'
            ? 2.1 + Math.sin(this.elapsed * 6) * 0.5
            : 1.45;
      }
      this.coreLights[f].visible = isCrag;
      this.coreLights[f].intensity = !isCrag
        ? 0
        : coreData.destroyed
          ? 0.4
          : this.coreWar.phase === 'active'
            ? 6.2
            : 4.0;
    });

    // Rotate Central Altar ring & Penjaga Aetherstone (HSK) aligned to winner faction
    if (isCrag) {
      this.altarRing.rotation.y += dt * 1.1;
      this.altarRing.rotation.x = Math.PI * 0.18 + Math.sin(this.elapsed * 1.2) * 0.12;
      const altarColor = this.coreWar.winnerFaction
        ? FACTION_CONFIGS[this.coreWar.winnerFaction].emissiveNum
        : 0x38bdf8;
      this.altarBeaconMat.color.setHex(altarColor);
      this.altarBeaconMat.emissive.setHex(altarColor);

      if (this.keeperVisual) {
        this.keeperVisual.root.visible = true;
        this.keeperVisual.root.position.y =
          this.groundY(0, 0) + 6.4 + Math.sin(this.elapsed * 1.8) * 0.65;
        this.keeperVisual.root.rotation.y += dt * 0.6;
        this.keeperVisual.ringOuter.rotation.z += dt * 1.3;
        this.keeperVisual.ringInner.rotation.y -= dt * 1.8;
        this.keeperVisual.coreMat.color.setHex(altarColor);
        this.keeperVisual.coreMat.emissive.setHex(altarColor);
      }

      // Core Orb floating visual
      if (this.coreWar.orbActive) {
        this.coreOrbMesh.visible = true;
        const oy = this.groundY(this.coreWar.orbX, this.coreWar.orbZ);
        this.coreOrbMesh.position.set(
          this.coreWar.orbX,
          oy + (this.coreWar.orbCarrierId ? 3.5 : 1.7 + Math.sin(this.elapsed * 4) * 0.35),
          this.coreWar.orbZ,
        );
        this.coreOrbMesh.rotation.y += dt * 2.5;
      } else {
        this.coreOrbMesh.visible = false;
      }
    } else {
      this.keeperVisual.root.visible = false;
      this.coreOrbMesh.visible = false;
    }

    // Ore vein regeneration + snap oreLight to nearest active vein to player
    let nearestVein: OreVeinEntity | null = null;
    let nearestDistSq = Infinity;
    for (const vein of this.oreVeins) {
      if (vein.depleted) {
        vein.respawnTimer -= dt;
        if (vein.respawnTimer <= 0) {
          vein.depleted = false;
          vein.shards.forEach((s, i) => {
            s.material = i % 2 === 0 ? this.mats.oreCrystal : this.mats.astralMagentaCrystal;
            s.scale.setScalar(1);
          });
        }
      } else {
        const dSq = (vein.x - this.px) ** 2 + (vein.z - this.pz) ** 2;
        if (dSq < nearestDistSq) {
          nearestDistSq = dSq;
          nearestVein = vein;
        }
      }
    }
    if (nearestVein) {
      this.oreLight.visible = true;
      this.oreLight.position.set(
        nearestVein.x,
        this.groundY(nearestVein.x, nearestVein.z) + 2.1,
        nearestVein.z,
      );
      this.oreLight.intensity = 4.2 + Math.sin(this.elapsed * 3.5) * 0.7;
    } else {
      this.oreLight.visible = false;
    }
  }

  private updatePlaying(dt: number): void {
    const cfg = FACTION_CONFIGS[this.playerFaction];

    // Passive energy & base HP regeneration
    const region = getRegionAt(this.px, this.pz, this.currentMap);
    const inOwnBase =
      (this.playerFaction === 'iron' && region === 'iron_bastion') ||
      (this.playerFaction === 'terra' && region === 'terra_citadel') ||
      (this.playerFaction === 'astral' && region === 'astral_sanctuary');

    this.energy = Math.min(this.maxEnergy, this.energy + (inOwnBase ? 18 : 8.5) * dt);
    if (inOwnBase && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 28 * dt);
    }

    // Cooldowns & timers
    this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackSwingTimer = Math.max(0, this.attackSwingTimer - dt);
    this.attackBuffer = Math.max(0, this.attackBuffer - dt);
    this.buffRemaining = Math.max(0, this.buffRemaining - dt);
    this.skill4Cooldown = Math.max(0, this.skill4Cooldown - dt);
    this.potionCooldowns[0] = Math.max(0, this.potionCooldowns[0] - dt);
    this.potionCooldowns[1] = Math.max(0, this.potionCooldowns[1] - dt);
    for (let i = 0; i < 3; i++) {
      this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - dt);
    }

    // Hit flash decay on player
    if (this.playerHitFlash > 0) {
      this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
      const flashVal = this.playerHitFlash > 0 ? 0x661111 : 0x000000;
      this.playerRig.flashMaterials.forEach((m) => m.emissive.setHex(flashVal));
    }

    // Movement input (relative to camera yaw)
    let moveForward = 0;
    let moveRight = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveForward += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveForward -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveRight += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveRight -= 1;

    const cls = this.classId ? CLASS_CONFIGS[this.classId] : null;
    const equippedWeapon = getWeaponById(this.equippedWeaponId, this.playerFaction);
    let speed = cfg.baseStats.speed + (cls?.bonusSpeed ?? 0);
    if (this.buffRemaining > 0) speed *= 1.35;
    if (this.mechActive) speed *= 0.92;
    if (this.coreWar.orbCarrierId === 'player') speed *= 0.86;

    const manualInput = moveForward !== 0 || moveRight !== 0;
    let isMoving = manualInput && !this.siegeMode;
    if (manualInput && this.autoAttack) {
      this.autoAttack = false;
    }

    if (isMoving) {
      if (this.miningTargetVein) {
        this.miningTargetVein = null;
        this.miningTimer = 0;
      }

      const len = Math.hypot(moveForward, moveRight);
      const nf = moveForward / len;
      const nr = moveRight / len;
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const dirX = fwdX * nf + rightX * nr;
      const dirZ = fwdZ * nf + rightZ * nr;

      const nextX = this.px + dirX * speed * dt;
      const nextZ = this.pz + dirZ * speed * dt;
      const r = Math.hypot(nextX, nextZ);
      if (r < WORLD_PLAYABLE_RADIUS - 3) {
        this.px = nextX;
        this.pz = nextZ;
      } else {
        const clampScale = (WORLD_PLAYABLE_RADIUS - 3) / r;
        this.px = nextX * clampScale;
        this.pz = nextZ * clampScale;
      }

      const targetYaw = Math.atan2(dirX, dirZ);
      let diff = targetYaw - this.pyaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pyaw += diff * (1 - Math.exp(-14 * dt));
      this.walkDist += speed * dt;
    } else if (this.autoAttack) {
      const locked = this.resolveLockedTarget();
      if (!locked) {
        this.autoAttack = false;
      } else {
        const atkRange = this.siegeMode
          ? Math.max(equippedWeapon.range * 1.8, 19.5)
          : this.mechActive
            ? 11.5
            : equippedWeapon.range;
        const dx = locked.x - this.px;
        const dz = locked.z - this.pz;
        const d = Math.hypot(dx, dz);
        this.pyaw = Math.atan2(dx, dz);
        if (d > atkRange * 0.85 && !this.siegeMode) {
          this.px += (dx / d) * speed * dt;
          this.pz += (dz / d) * speed * dt;
          this.walkDist += speed * dt;
          isMoving = true;
        } else if (this.attackCooldown <= 0) {
          this.performPlayerBasicAttack();
        }
      }
    }

    // Update Player 3D mesh & animations
    const py = this.groundY(this.px, this.pz);
    this.playerRig.root.position.set(this.px, py, this.pz);
    this.playerRig.root.rotation.y = this.pyaw;

    if (this.playerGlb) {
      animateGlbCharacter(
        this.playerGlb,
        dt,
        isMoving,
        this.walkDist * 2.2,
        this.attackSwingTimer > 0,
        this.siegeMode,
        this.elapsed,
      );
    } else {
      const swing = isMoving ? Math.sin(this.walkDist * 2.2) * 0.65 : 0;
      this.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.leftLeg.rotation.x, swing, 14, dt);
      this.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.playerRig.rightLeg.rotation.x, -swing, 14, dt);
      this.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.x, -swing * 0.75, 14, dt);

      const attackArmTarget = this.attackSwingTimer > 0 ? -1.15 : swing * 0.65;
      this.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(
        this.playerRig.rightArm.rotation.x,
        attackArmTarget,
        18,
        dt,
      );
    }

    // Iron Dominion shoulder Siege Cannon unfold animation
    if (this.playerRig.siegeCannonGroup) {
      this.siegeFoldBlend = THREE.MathUtils.damp(
        this.siegeFoldBlend,
        this.siegeMode ? 1 : 0,
        10,
        dt,
      );
      this.playerRig.siegeCannonGroup.rotation.x = THREE.MathUtils.lerp(
        -Math.PI * 0.55,
        0,
        this.siegeFoldBlend,
      );
      this.playerRig.siegeCannonGroup.scale.setScalar(
        THREE.MathUtils.lerp(0.55, 1.12, this.siegeFoldBlend),
      );
    }

    // Terra Union Battle Mech sync & animations
    if (this.mechActive) {
      this.battleMechRig.root.position.set(this.px, py, this.pz);
      this.battleMechRig.root.rotation.y = this.pyaw;
      const mechSwing = isMoving ? Math.sin(this.walkDist * 1.45) * 0.45 : 0;
      this.battleMechRig.leftLeg.rotation.x = THREE.MathUtils.damp(
        this.battleMechRig.leftLeg.rotation.x,
        mechSwing,
        10,
        dt,
      );
      this.battleMechRig.rightLeg.rotation.x = THREE.MathUtils.damp(
        this.battleMechRig.rightLeg.rotation.x,
        -mechSwing,
        10,
        dt,
      );
      this.battleMechRig.torso.position.y = 2.85 + Math.abs(mechSwing) * 0.16;
      if (this.attackSwingTimer > 0) {
        this.battleMechRig.gatlingBarrel.rotation.z += dt * 22;
      }
    }

    // Weapon PointLight position
    if (this.weaponPointLight.intensity > 0) {
      this.weaponPointLight.position.set(
        this.px + Math.sin(this.pyaw) * 0.9,
        py + 1.5,
        this.pz + Math.cos(this.pyaw) * 0.9,
      );
    }

    // Buff Aura Ring
    if (this.buffRemaining > 0) {
      this.buffAuraRing.visible = true;
      this.buffAuraRing.position.set(this.px, py + 0.12, this.pz);
      this.buffAuraRing.rotation.z += dt * 2.5;
    } else {
      this.buffAuraRing.visible = false;
    }

    // Astral Guardian Autonomous AI
    this.updateAstralGuardian(dt);

    // Buffered basic attack execution
    if (this.attackBuffer > 0 && this.attackCooldown <= 0) {
      this.attackBuffer = 0;
      this.performPlayerBasicAttack();
    }

    // Mining progress
    if (this.miningTargetVein) {
      const dist = Math.hypot(this.miningTargetVein.x - this.px, this.miningTargetVein.z - this.pz);
      if (dist > 5.2 || this.miningTargetVein.depleted) {
        this.miningTargetVein = null;
        this.miningTimer = 0;
      } else {
        this.miningTimer += dt;
        if (Math.random() < 0.35) {
          this.spawnParticleBurst(
            this.miningTargetVein.x,
            this.groundY(this.miningTargetVein.x, this.miningTargetVein.z) + 1.2,
            this.miningTargetVein.z,
            0x22d3ee,
            3,
            3.5,
          );
        }
        if (this.miningTimer >= 1.35) {
          this.completeMining(this.miningTargetVein);
          this.miningTargetVein = null;
          this.miningTimer = 0;
        }
      }
    }

    // Auto-warp when stepping directly inside an edge portal vortex
    if (this.portalCooldown <= 0) {
      for (const pv of this.portalVisuals) {
        if (Math.hypot(pv.def.x - this.px, pv.def.z - this.pz) < 3.1) {
          this.enterPortal(pv.def.id);
          return;
        }
      }
    }

    // Core Orb position sync if player carries it inside Crag Basin
    if (this.currentMap === 'crag_mine' && this.coreWar.orbActive && this.coreWar.orbCarrierId === 'player') {
      this.coreWar.orbX = this.px;
      this.coreWar.orbZ = this.pz;
      // Auto-deliver when stepping right onto Central Altar
      if (Math.hypot(this.px, this.pz) < 6.0) {
        this.finishCoreOrbDelivery(this.playerFaction, true);
      }
    }

    // Update Global War Broadcast Banner timer
    if (this.warBannerTimer > 0) {
      this.warBannerTimer = Math.max(0, this.warBannerTimer - dt);
      if (this.warBannerTimer === 0) this.warBanner = null;
    }

    // Update Core War timer & events
    const cwTick = tickCoreWar(this.coreWar, dt);
    this.coreWar = cwTick.state;
    if (cwTick.event === 'war_started') {
      soundEngine.playWarHorn();
      this.addLog('PERANG INTI DIMULAI! Hancurkan Control Core lawan di Crag Basin!', 'war');
      this.triggerWarBanner(
        'PERANG INTI DIMULAI!',
        'Perisai Control Core terbuka — rebut gelar Pemecah Inti di Crag Basin!',
        '#f43f5e',
        7.0,
      );
      this.emitHudSnapshot();
    } else if (cwTick.event === 'war_ended_draw') {
      this.addLog('Waktu Perang Inti habis tanpa pemenang. Penjaga Aetherstone kembali netral.', 'war');
      this.emitHudSnapshot();
    }

    // Update Aetherstone Keeper (HSK), Pit Bosses, Loot Capsules, Target Reticle, Mutants, Soldiers, Turrets, Projectiles, Proximity
    this.updateAetherstoneKeeper(dt);
    this.updatePitBosses(dt);
    this.updateLootDrops(dt);
    this.updateTargetReticle(dt);
    this.updateMutants(dt);
    this.updateSoldiers(dt);
    this.updateTurrets(dt);
    this.updateProjectiles(dt);
    this.updateProximityInteraction();
  }

  private performPlayerBasicAttack(): void {
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const weapon = getWeaponById(this.equippedWeaponId, this.playerFaction);
    const rawCd = this.siegeMode ? 0.62 : weapon.attackSpeed;
    this.attackCooldown = this.buffRemaining > 0 ? Math.max(0.24, rawCd * 0.74) : rawCd;
    this.attackSwingTimer = 0.24;

    const range = this.siegeMode
      ? Math.max(weapon.range * 1.9, 19.5)
      : this.mechActive
        ? 12.0
        : weapon.range;

    const target = this.getLockedOrNearestHostile(range + 3);
    if (target) {
      this.pyaw = Math.atan2(target.x - this.px, target.z - this.pz);
    }

    const ptType: PtType = this.siegeMode
      ? 'ranged'
      : this.mechActive
        ? 'ranged'
        : weapon.ptType;

    const dmgRes = calculateDamage({
      faction: this.playerFaction,
      classId: this.classId,
      promoted: this.promoted,
      cpt: this.cpt,
      equippedWeaponId: this.equippedWeaponId,
      equippedRing: this.equippedRing,
      equippedAmulet: this.equippedAmulet,
      level: this.level,
      pt: this.pt,
      weaponLevel: this.weaponLevel,
      skillMultiplier: 1.0,
      attackPtType: ptType,
      targetDefense: target?.defense ?? 6,
      siegeActive: this.siegeMode,
      mechActive: this.mechActive,
      buffActive: this.buffRemaining > 0,
      warBuffActive: this.coreWar.winnerFaction === this.playerFaction,
    });

    soundEngine.playAttack(this.playerFaction, this.siegeMode || this.mechActive || weapon.type === 'launcher');
    const py = this.groundY(this.px, this.pz);

    const isProjectileWeapon =
      this.siegeMode ||
      this.mechActive ||
      weapon.type === 'gun' ||
      weapon.type === 'bow' ||
      weapon.type === 'launcher' ||
      weapon.type === 'staff';

    if (isProjectileWeapon) {
      const tx = target ? target.x : this.px + Math.sin(this.pyaw) * range;
      const tz = target ? target.z : this.pz + Math.cos(this.pyaw) * range;
      const tier = getWeaponTier(this.weaponLevel);
      const projColor =
        this.weaponLevel >= 1 ? tier.auraColorNum : new THREE.Color(weapon.accentHex).getHex();
      this.spawnProjectile({
        x: this.px + Math.sin(this.pyaw) * 0.8,
        y: py + (this.mechActive ? 2.2 : 1.5),
        z: this.pz + Math.cos(this.pyaw) * 0.8,
        tx,
        ty: this.groundY(tx, tz) + 1.1,
        tz,
        speed: this.siegeMode || weapon.type === 'bow' ? 36 : weapon.type === 'launcher' ? 26 : 31,
        damage: dmgRes.damage,
        isCrit: dmgRes.isCrit,
        aoeRadius: this.siegeMode ? 4.8 : (weapon.aoeRadius ?? 0),
        owner: 'player',
        faction: this.playerFaction,
        ptType,
        color: projColor,
      });
    } else {
      // Melee weapons (Sword, Axe, Spear) cleave with weapon-specific reach & radius
      const reach = Math.min(3.6, weapon.range * 0.52);
      const cleaveRadius = weapon.aoeRadius ?? 3.2;
      const hitX = this.px + Math.sin(this.pyaw) * reach;
      const hitZ = this.pz + Math.cos(this.pyaw) * reach;
      const tier = getWeaponTier(this.weaponLevel);
      const slashColor =
        this.weaponLevel >= 1 ? tier.auraColorNum : new THREE.Color(weapon.accentHex).getHex();
      this.spawnShockwave(hitX, py + 0.9, hitZ, slashColor, cleaveRadius, 0.22);
      this.applyPlayerAreaDamage(hitX, hitZ, cleaveRadius + 0.6, dmgRes.damage, dmgRes.isCrit, 'melee');
    }
  }

  private updateAstralGuardian(dt: number): void {
    if (!this.guardianActive) return;
    this.guardianRemaining -= dt;
    if (this.guardianRemaining <= 0) {
      this.guardianActive = false;
      this.guardianVisual.root.visible = false;
      this.addLog('Astral Guardian kembali ke dimensi Aether.', 'info');
      return;
    }

    const orbitAngle = this.elapsed * 1.8;
    const goalX = this.px + Math.cos(orbitAngle) * 2.6;
    const goalZ = this.pz + Math.sin(orbitAngle) * 2.6;
    const goalY = this.groundY(goalX, goalZ) + 2.4 + Math.sin(this.elapsed * 3.5) * 0.35;
    const k = 1 - Math.exp(-6 * dt);
    this.guardianPos.x += (goalX - this.guardianPos.x) * k;
    this.guardianPos.y += (goalY - this.guardianPos.y) * k;
    this.guardianPos.z += (goalZ - this.guardianPos.z) * k;

    this.guardianVisual.root.position.copy(this.guardianPos);
    this.guardianVisual.ring.rotation.z += dt * 3.2;
    this.guardianVisual.shards.rotation.y -= dt * 2.6;

    this.guardianAttackCd -= dt;
    if (this.guardianAttackCd <= 0) {
      const target = this.findNearestHostile(this.guardianPos.x, this.guardianPos.z, 17);
      if (target) {
        this.guardianAttackCd = 1.05;
        const dmgRes = calculateDamage({
          faction: 'astral',
          level: this.level,
          pt: this.pt,
          weaponLevel: this.weaponLevel,
          skillMultiplier: 0.78,
          attackPtType: 'force',
          targetDefense: target.defense,
        });
        this.spawnProjectile({
          x: this.guardianPos.x,
          y: this.guardianPos.y,
          z: this.guardianPos.z,
          tx: target.x,
          ty: this.groundY(target.x, target.z) + 1.1,
          tz: target.z,
          speed: 30,
          damage: dmgRes.damage,
          isCrit: dmgRes.isCrit,
          aoeRadius: 0,
          owner: 'guardian',
          faction: 'astral',
          ptType: 'force',
          color: 0xe879f9,
        });
      }
    }
  }

  private completeMining(vein: OreVeinEntity): void {
    vein.depleted = true;
    vein.respawnTimer = 28;
    vein.shards.forEach((s) => {
      s.material = this.mats.oreDepleted;
      s.scale.set(0.65, 0.35, 0.65);
    });

    const bonus = this.coreWar.winnerFaction === this.playerFaction ? 2 : 1;
    this.inventory = { ...this.inventory, primeOre: this.inventory.primeOre + bonus };
    this.oreMined += bonus;
    soundEngine.playMineChime();
    this.spawnParticleBurst(
      vein.x,
      this.groundY(vein.x, vein.z) + 1.3,
      vein.z,
      0x22d3ee,
      20,
      5.5,
    );
    this.addDamagePop(
      vein.x,
      this.groundY(vein.x, vein.z) + 2.2,
      vein.z,
      `+${bonus} Prime Ore`,
      '#22d3ee',
      true,
    );
    this.addLog(`Berhasil menambang +${bonus} Prime Ore!`, 'reward');
    this.advanceQuests('mine_ore', bonus);
    this.awardXp(25);
    this.persistNow();
    this.emitHudSnapshot();
  }

  private finishCoreOrbDelivery(faction: FactionId, byPlayer: boolean): void {
    this.coreWar = completeCoreOrbDelivery(this.coreWar, faction);
    // Boost winning faction dominance
    const nextDom = { ...this.dominance };
    nextDom[faction] = Math.min(72, nextDom[faction] + 12);
    const others = (['iron', 'terra', 'astral'] as FactionId[]).filter((f) => f !== faction);
    const rem = 100 - nextDom[faction];
    nextDom[others[0]] = Math.round(rem / 2);
    nextDom[others[1]] = rem - nextDom[others[0]];
    this.dominance = nextDom;

    const ay = this.groundY(0, 0);
    this.spawnShockwave(0, ay + 0.5, 0, FACTION_CONFIGS[faction].emissiveNum, 16, 0.9);
    this.spawnParticleBurst(0, ay + 3.2, 0, FACTION_CONFIGS[faction].emissiveNum, 36, 9);
    soundEngine.playWarHorn();
    this.camTrauma = Math.min(1, this.camTrauma + 0.55);

    this.addLog(
      `${FACTION_CONFIGS[faction].name} MEMENANGKAN PERANG INTI! Penjaga Aetherstone kini melindungi tambang mereka!`,
      'war',
    );
    this.triggerWarBanner(
      `PENJAGA AETHERSTONE BERPIHAK PADA ${FACTION_CONFIGS[faction].name.toUpperCase()}!`,
      'Hak Tambang Suci (+100% Prime Ore) & Perlindungan Penjaga aktif selama 75 detik.',
      FACTION_CONFIGS[faction].accentHex,
      7.5,
    );

    if (byPlayer && faction === this.playerFaction) {
      this.advanceQuests('core_deliver', 1);
      this.awardXp(220);
      this.awardCpt(120);
      this.inventory = {
        ...this.inventory,
        credits: this.inventory.credits + 250,
        batuTempa: this.inventory.batuTempa + 1,
        talikFavor: this.inventory.talikFavor + 1,
      };
      this.persistNow();
    }
    this.emitHudSnapshot();
  }

  // --- RF-Inspired Penjaga Aetherstone (Holystone Keeper) & Pit Boss Belpheron ---

  private updateAetherstoneKeeper(dt: number): void {
    if (this.currentMap !== 'crag_mine') return;
    const owner = this.coreWar.winnerFaction;
    if (!owner) return;
    this.keeperFireCd = Math.max(0, this.keeperFireCd - dt);
    if (this.keeperFireCd > 0) return;

    const ky = this.groundY(0, 0) + 6.4;
    const beamColor = FACTION_CONFIGS[owner].emissiveNum;

    // Attack rival trespasser soldiers inside Crag Basin (< 26m)
    for (const s of this.soldiers) {
      if (!s.alive || s.faction === owner) continue;
      if (Math.hypot(s.x, s.z) < 26) {
        this.keeperFireCd = 1.6;
        this.spawnProjectile({
          x: 0,
          y: ky,
          z: 0,
          tx: s.x,
          ty: this.groundY(s.x, s.z) + 1.2,
          tz: s.z,
          speed: 32,
          damage: 42,
          isCrit: false,
          aoeRadius: 0,
          owner: 'soldier',
          faction: owner,
          color: beamColor,
        });
        return;
      }
    }

    // Attack player if rival faction trespasses Crag Basin mining zone
    if (owner !== this.playerFaction && this.hp > 0 && Math.hypot(this.px, this.pz) < 24) {
      this.keeperFireCd = 2.2;
      this.spawnProjectile({
        x: 0,
        y: ky,
        z: 0,
        tx: this.px,
        ty: this.groundY(this.px, this.pz) + 1.3,
        tz: this.pz,
        speed: 28,
        damage: 26,
        isCrit: false,
        aoeRadius: 0,
        owner: 'soldier',
        faction: owner,
        color: beamColor,
      });
    }
  }

  private updatePitBosses(dt: number): void {
    for (const pb of this.pitBosses) {
      if (!pb.alive) {
        pb.respawnTimer -= dt;
        if (pb.respawnTimer <= 0) {
          pb.alive = true;
          pb.hp = pb.maxHp;
          pb.x = pb.homeX;
          pb.z = pb.homeZ;
          pb.mesh.root.visible = true;
          pb.mesh.root.position.set(pb.x, this.groundY(pb.x, pb.z), pb.z);
          this.addLog(`PERINGATAN: ${pb.name} kembali bangkit di Lembah Cartella!`, 'war');
          this.triggerWarBanner(
            `${pb.name} MUNCUL!`,
            `${pb.title} membawa Kapsul Talik & Aksesoris Elemental langka.`,
            pb.accentHex,
            6.0,
          );
        }
        continue;
      }

      pb.mesh.halo.rotation.z += dt * 1.4;
      if (pb.hitFlashTimer > 0) {
        pb.hitFlashTimer = Math.max(0, pb.hitFlashTimer - dt);
        pb.mesh.flashMat.emissive.setHex(pb.hitFlashTimer > 0 ? 0x991b1b : 0x000000);
      }
      pb.attackCd = Math.max(0, pb.attackCd - dt);
      pb.slamCd = Math.max(0, pb.slamCd - dt);

      const dPlayer = Math.hypot(this.px - pb.x, this.pz - pb.z);
      const patrolPhase = this.elapsed * (pb.id === 'kalliana' ? 0.44 : 0.32);
      let targetX = pb.homeX + Math.cos(patrolPhase) * 9.5;
      let targetZ = pb.homeZ + Math.sin(patrolPhase) * 5.5;
      let chasing = false;
      if (dPlayer < 22 && this.hp > 0) {
        targetX = this.px;
        targetZ = this.pz;
        chasing = true;
      }

      const dx = targetX - pb.x;
      const dz = targetZ - pb.z;
      const dist = Math.hypot(dx, dz);
      if (dist > (chasing ? 3.6 : 0.8)) {
        const spd = chasing ? (pb.id === 'kalliana' ? 6.4 : 5.5) : 2.8;
        pb.x += (dx / dist) * spd * dt;
        pb.z += (dz / dist) * spd * dt;
        pb.yaw = Math.atan2(dx, dz);
        pb.walkPhase += dt * 5.5;
        pb.mesh.leftArm.rotation.x = Math.sin(pb.walkPhase) * 0.45;
        pb.mesh.rightArm.rotation.x = -Math.sin(pb.walkPhase) * 0.45;
      }

      const pby = this.groundY(pb.x, pb.z);
      pb.mesh.root.position.set(pb.x, pby, pb.z);
      pb.mesh.root.rotation.y = pb.yaw;

      if (chasing && dPlayer < 4.5 && pb.attackCd <= 0) {
        pb.attackCd = pb.id === 'kalliana' ? 1.45 : 1.8;
        pb.mesh.rightArm.rotation.x = -1.2;
        this.damagePlayer(pb.id === 'kalliana' ? 34 : 38, pb.name);
      } else if (chasing && dPlayer < 13 && pb.slamCd <= 0) {
        pb.slamCd = pb.id === 'kalliana' ? 4.8 : 5.5;
        this.spawnShockwave(pb.x, pby + 0.35, pb.z, pb.colorNum, 10, 0.55);
        this.spawnParticleBurst(pb.x, pby + 1.8, pb.z, pb.colorNum, 24, 7.5);
        if (dPlayer < 9.5) {
          this.damagePlayer(
            pb.id === 'kalliana' ? 44 : 48,
            pb.id === 'kalliana' ? 'Badai Bilah Kalliana' : 'Gelombang Magma Belpheron',
          );
        }
      }
    }
  }

  private damagePitBoss(
    pb: PitBossEntity,
    amount: number,
    isCrit: boolean,
    byPlayer: boolean,
    ptType?: PtType,
  ): void {
    if (!pb || !pb.alive) return;
    pb.hp -= amount;
    pb.hitFlashTimer = 0.12;
    if (byPlayer) {
      soundEngine.playHit(true);
      this.addDamagePop(
        pb.x,
        this.groundY(pb.x, pb.z) + 4.4,
        pb.z,
        isCrit ? `${amount}!` : `${amount}`,
        isCrit ? '#fbbf24' : '#fda4af',
        isCrit,
      );
      if (ptType) this.gainPlayerPt(ptType, 9);
    }

    if (pb.hp <= 0) {
      pb.alive = false;
      pb.respawnTimer = 60;
      pb.mesh.root.visible = false;
      if (this.lockedTargetId === `pit_boss_${pb.id}`) {
        this.lockedTargetId = null;
        this.autoAttack = false;
      }
      const pby = this.groundY(pb.x, pb.z);
      this.spawnShockwave(pb.x, pby + 0.4, pb.z, pb.colorNum, 14, 0.75);
      this.spawnParticleBurst(pb.x, pby + 2.5, pb.z, 0xfacc15, 38, 9);
      soundEngine.playWarHorn();
      this.camTrauma = Math.min(1, this.camTrauma + 0.55);

      if (byPlayer) {
        this.kills += 1;
        this.awardXp(260);
        this.awardCpt(80);
        this.advanceQuests('hunt_pit_boss', 1);

        // Spawn glowing 3D Legendary Loot Capsule containing Elemental Accessory + Talik Stones!
        const dropAcc =
          pb.id === 'belpheron'
            ? ELEMENTAL_ACCESSORIES.amulet_magma
            : ELEMENTAL_ACCESSORIES.ring_kalliana;
        this.spawnLootDrop({
          x: pb.x,
          z: pb.z,
          label: `Kapsul Legendaris ${pb.id === 'belpheron' ? 'Belpheron' : 'Kalliana'}`,
          sublabel: dropAcc ? `${dropAcc.name} + Talik` : 'Talik Langka & Mata Uang',
          colorHex: 0xfacc15,
          credits: 280,
          batuTempa: pb.id === 'belpheron' ? 2 : 1,
          talikFavor: pb.id === 'kalliana' ? 2 : 1,
          primeOre: 3,
          hpPotions: 2,
          fpPotions: 2,
          lootCores: 3,
          accessory: dropAcc,
        });

        // Also award a random unowned Tier-2/Tier-3 faction armor piece from the Pit Boss!
        const candidateArmors = ARMOR_SLOTS.flatMap((slot) => [
          getArmorId(this.playerFaction, 2, slot),
          getArmorId(this.playerFaction, 3, slot),
        ]).filter((id) => !this.inventory.armors.includes(id));
        if (candidateArmors.length > 0) {
          const droppedArmorId =
            candidateArmors[Math.floor(Math.random() * candidateArmors.length)];
          this.inventory.armors = [...this.inventory.armors, droppedArmorId];
          const droppedArmor = ARMOR_CATALOG[droppedArmorId];
          if (droppedArmor) {
            this.addLog(
              `Rampasan Zirah Pit Boss: ${droppedArmor.name} (${droppedArmor.tierLabel}) masuk ke Inventory [I]!`,
              'reward',
            );
          }
        }

        this.addLog(
          `${pb.name} TUMBANG! (+80 CPT) Kapsul Rampasan Legendaris jatuh di tanah — ambil dengan [E]!`,
          'reward',
        );
        this.triggerWarBanner(
          `${pb.name} DITUMBANGKAN!`,
          `Pahlawan ${FACTION_CONFIGS[this.playerFaction].name} menjatuhkan Kapsul Aksesoris Elemental!`,
          '#facc15',
          7.0,
        );
        this.persistNow();
        this.emitHudSnapshot();
      }
    }
  }

  private spawnLootDrop(opts: {
    x: number;
    z: number;
    label: string;
    sublabel: string;
    colorHex: number;
    credits: number;
    batuTempa: number;
    talikFavor: number;
    primeOre: number;
    hpPotions: number;
    fpPotions: number;
    lootCores: number;
    accessory?: AccessoryItem;
  }): void {
    const visual = createLootCapsuleMesh(opts.colorHex);
    visual.root.position.set(opts.x, this.groundY(opts.x, opts.z), opts.z);
    this.worldGroup.add(visual.root);
    this.lootDrops.push({
      id: `loot_${this.nextLootId++}`,
      ...opts,
      life: 90,
      visual,
    });
  }

  private updateLootDrops(dt: number): void {
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const drop = this.lootDrops[i];
      drop.life -= dt;
      drop.visual.crystal.rotation.y += dt * 2.4;
      drop.visual.crystal.position.y = 0.9 + Math.sin(this.elapsed * 3.6 + i) * 0.22;
      if (drop.life <= 0) {
        this.worldGroup.remove(drop.visual.root);
        this.lootDrops.splice(i, 1);
        continue;
      }
      // Auto-loot when walking right over the glowing capsule
      if (Math.hypot(drop.x - this.px, drop.z - this.pz) < 2.4) {
        this.collectLootDrop(i);
      }
    }
  }

  private collectLootDrop(index: number): void {
    const drop = this.lootDrops[index];
    if (!drop) return;
    this.worldGroup.remove(drop.visual.root);
    this.lootDrops.splice(index, 1);

    const existingAcc = this.inventory.accessories;
    const hasAcc = drop.accessory && existingAcc.some((a) => a.id === drop.accessory!.id);
    const nextAcc = drop.accessory && !hasAcc ? [...existingAcc, drop.accessory] : existingAcc;

    this.inventory = {
      ...this.inventory,
      credits: this.inventory.credits + drop.credits,
      batuTempa: this.inventory.batuTempa + drop.batuTempa,
      talikFavor: this.inventory.talikFavor + drop.talikFavor,
      primeOre: this.inventory.primeOre + drop.primeOre,
      hpPotions: this.inventory.hpPotions + drop.hpPotions,
      fpPotions: this.inventory.fpPotions + drop.fpPotions,
      lootCores: this.inventory.lootCores + drop.lootCores,
      accessories: nextAcc,
    };
    soundEngine.playUpgradeResult(true);
    const y = this.groundY(drop.x, drop.z);
    this.spawnParticleBurst(drop.x, y + 1.1, drop.z, drop.colorHex, 20, 5.5);
    this.addDamagePop(drop.x, y + 2.2, drop.z, drop.label, '#facc15', true);
    const accNote =
      drop.accessory && !hasAcc
        ? ` + Aksesoris [${drop.accessory.name}] (buka Inventory [I] untuk pasang!)`
        : '';
    this.addLog(`Mengambil ${drop.label}!${accNote}`, 'reward');
    this.persistNow();
    this.emitHudSnapshot();
  }

  // --- Enemy Mutants AI (3 Distinct Policies) ---

  private updateMutants(dt: number): void {
    for (const m of this.mutants) {
      if (!m.alive) {
        if (m.koTimer > 0) {
          m.koTimer = Math.max(0, m.koTimer - dt);
          m.rig.body.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.48, 0, m.koTimer / 0.4);
          m.rig.body.scale.setScalar(Math.max(0.01, m.koTimer / 0.4));
          if (m.koTimer <= 0) m.rig.root.visible = false;
        } else {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.alive = true;
            m.hp = m.maxHp;
            m.x = m.homeX;
            m.z = m.homeZ;
            m.windupTimer = 0;
            m.rig.body.rotation.set(0, 0, 0);
            m.rig.body.scale.setScalar(1);
            m.rig.telegraphRing.visible = false;
            m.rig.root.visible = true;
          }
        }
        continue;
      }

      if (m.hitFlashTimer > 0) {
        m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
        m.rig.flashMat.emissive.setHex(m.hitFlashTimer > 0 ? 0x883333 : 0x000000);
      }
      m.attackCd = Math.max(0, m.attackCd - dt);

      // Find nearest target (player or any soldier within 18m)
      let targetX = m.homeX;
      let targetZ = m.homeZ;
      let targetDist = Infinity;
      let targetKind: 'none' | 'player' | 'soldier' = 'none';
      let targetSoldier: SoldierEntity | null = null;

      const dPlayer = Math.hypot(this.px - m.x, this.pz - m.z);
      if (dPlayer < 17 && this.hp > 0) {
        targetDist = dPlayer;
        targetX = this.px;
        targetZ = this.pz;
        targetKind = 'player';
      }
      for (const s of this.soldiers) {
        if (!s.alive) continue;
        const dS = Math.hypot(s.x - m.x, s.z - m.z);
        if (dS < 15 && dS < targetDist) {
          targetDist = dS;
          targetX = s.x;
          targetZ = s.z;
          targetKind = 'soldier';
          targetSoldier = s;
        }
      }

      // Brute windup slam telegraph
      if (m.windupTimer > 0) {
        m.windupTimer -= dt;
        m.rig.telegraphRing.visible = true;
        const pulse = 1 + (1 - m.windupTimer / 0.55) * 0.45;
        m.rig.telegraphRing.scale.setScalar(pulse);
        if (m.windupTimer <= 0) {
          m.rig.telegraphRing.visible = false;
          this.spawnShockwave(m.x, this.groundY(m.x, m.z) + 0.15, m.z, 0xf43f5e, 4.2, 0.35);
          if (Math.hypot(this.px - m.x, this.pz - m.z) < 4.3) {
            this.damagePlayer(m.attack * 1.45, m.name);
          }
          if (targetSoldier && Math.hypot(targetSoldier.x - m.x, targetSoldier.z - m.z) < 4.3) {
            this.damageSoldier(targetSoldier, m.attack * 1.4);
          }
          m.attackCd = 2.1;
        }
        continue;
      }

      let moving = false;
      if (targetKind !== 'none') {
        const dx = targetX - m.x;
        const dz = targetZ - m.z;
        m.yaw = Math.atan2(dx, dz);

        if (m.archetype === 'spitter') {
          // Policy 2: Kiter/Ranged — maintains ~9m distance and shoots acid orbs
          if (targetDist > 10.5) {
            m.x += (dx / targetDist) * m.speed * dt;
            m.z += (dz / targetDist) * m.speed * dt;
            moving = true;
          } else if (targetDist < 6.0) {
            m.x -= (dx / targetDist) * m.speed * 0.75 * dt;
            m.z -= (dz / targetDist) * m.speed * 0.75 * dt;
            moving = true;
          }
          if (m.attackCd <= 0 && targetDist < 14) {
            m.attackCd = 1.9;
            this.spawnProjectile({
              x: m.x,
              y: this.groundY(m.x, m.z) + 1.1,
              z: m.z,
              tx: targetX,
              ty: this.groundY(targetX, targetZ) + 1.0,
              tz: targetZ,
              speed: 17,
              damage: m.attack,
              isCrit: false,
              aoeRadius: 0,
              owner: 'mutant',
              faction: 'mutant',
              color: 0x34d399,
            });
          }
        } else if (m.archetype === 'brute') {
          // Policy 3: Hulking Charger with telegraphed AoE slam
          if (targetDist > 3.1) {
            m.x += (dx / targetDist) * m.speed * dt;
            m.z += (dz / targetDist) * m.speed * dt;
            moving = true;
          } else if (m.attackCd <= 0) {
            m.windupTimer = 0.55;
            m.rig.telegraphRing.visible = true;
          }
        } else {
          // Policy 1: Fast flanking Stalker chaser
          if (targetDist > 2.3) {
            const strafe = Math.sin(this.elapsed * 2.5 + m.homeX) * 0.32;
            const dirX = dx / targetDist - (dz / targetDist) * strafe;
            const dirZ = dz / targetDist + (dx / targetDist) * strafe;
            const dLen = Math.hypot(dirX, dirZ) || 1;
            m.x += (dirX / dLen) * m.speed * dt;
            m.z += (dirZ / dLen) * m.speed * dt;
            moving = true;
          } else if (m.attackCd <= 0) {
            m.attackCd = 1.25;
            if (targetKind === 'player') this.damagePlayer(m.attack, m.name);
            else if (targetSoldier) this.damageSoldier(targetSoldier, m.attack);
          }
        }
      } else {
        // Patrol near home point
        const patrolX = m.homeX + Math.cos(this.elapsed * 0.45 + m.homeZ) * 4.5;
        const patrolZ = m.homeZ + Math.sin(this.elapsed * 0.45 + m.homeX) * 4.5;
        const pdx = patrolX - m.x;
        const pdz = patrolZ - m.z;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.6) {
          m.x += (pdx / pd) * m.speed * 0.45 * dt;
          m.z += (pdz / pd) * m.speed * 0.45 * dt;
          m.yaw = Math.atan2(pdx, pdz);
          moving = true;
        }
      }

      const my = this.groundY(m.x, m.z);
      m.rig.root.position.set(m.x, my, m.z);
      m.rig.root.rotation.y = m.yaw;
      if (moving) {
        m.walkPhase += dt * 9;
        m.rig.limbs.forEach((limb, idx) => {
          limb.rotation.x = Math.sin(m.walkPhase + idx * Math.PI) * 0.55;
        });
      }
    }
  }

  // --- Autonomous 3-Faction Soldiers AI ---

  private updateSoldiers(dt: number): void {
    for (const s of this.soldiers) {
      if (!s.alive) {
        if (s.koTimer > 0) {
          s.koTimer = Math.max(0, s.koTimer - dt);
          const fallPitch = THREE.MathUtils.lerp(Math.PI * 0.48, 0, s.koTimer / 0.35);
          if (s.glb) s.glb.group.rotation.x = fallPitch;
          else s.rig.bodyGroup.rotation.x = fallPitch;
          if (s.koTimer <= 0) s.rig.root.visible = false;
        } else {
          s.respawnTimer -= dt;
          if (s.respawnTimer <= 0) {
            const cragOutposts: Record<FactionId, { x: number; z: number }> = {
              iron: { x: -64, z: -44 },
              terra: { x: 64, z: -44 },
              astral: { x: 0, z: 74 },
            };
            const spawnHub =
              this.currentMap === 'crag_mine' ? cragOutposts[s.faction] : BASE_POSITIONS[s.faction];
            s.alive = true;
            s.hp = s.maxHp;
            s.x = spawnHub.x * 0.85 + s.laneOffset;
            s.z = spawnHub.z * 0.85 + s.laneOffset * 0.4;
            s.rig.bodyGroup.rotation.set(0, 0, 0);
            if (s.glb) s.glb.group.rotation.set(0, 0, 0);
            s.rig.root.visible = true;
          }
        }
        continue;
      }

      if (s.hitFlashTimer > 0) {
        s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
        const fCol = s.hitFlashTimer > 0 ? 0x772222 : 0x000000;
        s.rig.flashMaterials.forEach((m) => m.emissive.setHex(fCol));
      }
      s.attackCd = Math.max(0, s.attackCd - dt);

      const isCrag = this.currentMap === 'crag_mine';

      // If this soldier carries the Core Orb inside Crag Basin, march straight to Central Altar!
      if (isCrag && this.coreWar.orbActive && this.coreWar.orbCarrierId === s.id) {
        const dAltar = Math.hypot(s.x, s.z);
        if (dAltar < 5.0) {
          this.finishCoreOrbDelivery(s.faction, false);
        } else {
          const speed = 6.0;
          s.x += (-s.x / dAltar) * speed * dt;
          s.z += (-s.z / dAltar) * speed * dt;
          s.yaw = Math.atan2(-s.x, -s.z);
          this.coreWar.orbX = s.x;
          this.coreWar.orbZ = s.z;
          this.syncSoldierVisual(s, true, dt);
        }
        continue;
      }

      // If Core Orb is dropped on the ground in Crag Basin and close, race to pick it up
      if (isCrag && this.coreWar.orbActive && !this.coreWar.orbCarrierId) {
        const dOrb = Math.hypot(this.coreWar.orbX - s.x, this.coreWar.orbZ - s.z);
        if (dOrb < 28) {
          if (dOrb < 2.2) {
            this.coreWar.orbCarrierId = s.id;
            this.coreWar.orbCarrierFaction = s.faction;
            this.addLog(
              `Prajurit ${FACTION_CONFIGS[s.faction].name} mengambil Core Orb!`,
              'war',
            );
          } else {
            s.x += ((this.coreWar.orbX - s.x) / dOrb) * 6.8 * dt;
            s.z += ((this.coreWar.orbZ - s.z) / dOrb) * 6.8 * dt;
            s.yaw = Math.atan2(this.coreWar.orbX - s.x, this.coreWar.orbZ - s.z);
            this.syncSoldierVisual(s, true, dt);
          }
          continue;
        }
      }

      // Default patrol waypoint (Crag Basin center on crag_mine, or perimeter road outside HQ on HQ maps)
      let tx = isCrag ? s.laneOffset * 2.8 : s.laneOffset * 2.6;
      let tz = isCrag ? s.laneOffset * 1.8 : -4 + Math.sin(this.elapsed * 0.25 + s.laneOffset) * 18;
      let targetDist = Infinity;
      let hasEnemy = false;

      for (const other of this.soldiers) {
        if (!other.alive || other.faction === s.faction) continue;
        const d = Math.hypot(other.x - s.x, other.z - s.z);
        if (d < 18 && d < targetDist) {
          targetDist = d;
          tx = other.x;
          tz = other.z;
          hasEnemy = true;
        }
      }

      if (!hasEnemy) {
        for (const m of this.mutants) {
          if (!m.alive) continue;
          const d = Math.hypot(m.x - s.x, m.z - s.z);
          if (d < 16 && d < targetDist) {
            targetDist = d;
            tx = m.x;
            tz = m.z;
            hasEnemy = true;
          }
        }
      }

      // Rival soldiers engage the player if close
      if (!hasEnemy && s.faction !== this.playerFaction && this.hp > 0) {
        const dP = Math.hypot(this.px - s.x, this.pz - s.z);
        if (dP < 14) {
          targetDist = dP;
          tx = this.px;
          tz = this.pz;
          hasEnemy = true;
        }
      }

      // During Core War inside Crag Basin, attack enemy Control Cores
      if (isCrag && !hasEnemy && this.coreWar.phase === 'active') {
        (['iron', 'terra', 'astral'] as FactionId[]).forEach((cf) => {
          if (cf === s.faction || this.coreWar.cores[cf].destroyed) return;
          const c = this.coreWar.cores[cf];
          const d = Math.hypot(c.x - s.x, c.z - s.z);
          if (d < 34 && d < targetDist) {
            targetDist = d;
            tx = c.x;
            tz = c.z;
            hasEnemy = true;
          }
        });
      }

      let moving = false;
      const dx = tx - s.x;
      const dz = tz - s.z;
      const dist = Math.hypot(dx, dz) || 1;
      s.yaw = Math.atan2(dx, dz);

      if (hasEnemy) {
        if (dist > 8.5) {
          s.x += (dx / dist) * 6.2 * dt;
          s.z += (dz / dist) * 6.2 * dt;
          moving = true;
        }
        if (dist < 13 && s.attackCd <= 0) {
          s.attackCd = 1.35 + Math.random() * 0.45;
          this.spawnProjectile({
            x: s.x,
            y: this.groundY(s.x, s.z) + 1.4,
            z: s.z,
            tx,
            ty: this.groundY(tx, tz) + 1.2,
            tz,
            speed: 24,
            damage: 16,
            isCrit: false,
            aoeRadius: 0,
            owner: 'soldier',
            faction: s.faction,
            color: FACTION_CONFIGS[s.faction].emissiveNum,
          });
        }
      } else {
        // Patrol / march toward Crag Basin rim
        if (dist > 4) {
          s.x += (dx / dist) * 5.8 * dt;
          s.z += (dz / dist) * 5.8 * dt;
          moving = true;
        }
      }

      this.syncSoldierVisual(s, moving, dt);
    }
  }

  private syncSoldierVisual(s: SoldierEntity, moving: boolean, dt: number): void {
    s.rig.root.position.set(s.x, this.groundY(s.x, s.z), s.z);
    s.rig.root.rotation.y = s.yaw;
    if (moving) {
      s.walkPhase += dt * 9;
    }
    if (s.glb) {
      animateGlbCharacter(
        s.glb,
        dt,
        moving,
        s.walkPhase,
        s.attackCd > 1.05,
        false,
        this.elapsed + s.laneOffset,
      );
      return;
    }
    if (moving) {
      const sw = Math.sin(s.walkPhase) * 0.55;
      s.rig.leftLeg.rotation.x = sw;
      s.rig.rightLeg.rotation.x = -sw;
      s.rig.leftArm.rotation.x = -sw * 0.6;
      s.rig.rightArm.rotation.x = sw * 0.6;
    } else {
      s.rig.leftLeg.rotation.x = THREE.MathUtils.damp(s.rig.leftLeg.rotation.x, 0, 10, dt);
      s.rig.rightLeg.rotation.x = THREE.MathUtils.damp(s.rig.rightLeg.rotation.x, 0, 10, dt);
    }
  }

  private updateTurrets(dt: number): void {
    for (const t of this.animatedBaseParts.turrets) {
      t.head.rotation.y += dt * 0.55;
    }
  }

  // --- Projectiles & Damage Resolution ---

  private spawnProjectile(opts: {
    x: number;
    y: number;
    z: number;
    tx: number;
    ty: number;
    tz: number;
    speed: number;
    damage: number;
    isCrit: boolean;
    aoeRadius: number;
    owner: ProjectileEntity['owner'];
    faction: FactionId | 'mutant';
    ptType?: PtType;
    color: number;
  }): void {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    const dx = opts.tx - opts.x;
    const dy = opts.ty - opts.y;
    const dz = opts.tz - opts.z;
    const len = Math.hypot(dx, dy, dz) || 1;
    slot.active = true;
    slot.x = opts.x;
    slot.y = opts.y;
    slot.z = opts.z;
    slot.vx = (dx / len) * opts.speed;
    slot.vy = (dy / len) * opts.speed;
    slot.vz = (dz / len) * opts.speed;
    slot.life = 1.6;
    slot.aoeRadius = opts.aoeRadius;
    slot.damage = opts.damage;
    slot.isCrit = opts.isCrit;
    slot.owner = opts.owner;
    slot.faction = opts.faction;
    slot.ptType = opts.ptType;
    slot.color = opts.color;
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(opts.color);
    slot.mesh.scale.setScalar(opts.aoeRadius > 0 ? 1.55 : 1.0);
    slot.mesh.position.set(opts.x, opts.y, opts.z);
    slot.mesh.visible = true;

    if (opts.owner === 'player' && opts.aoeRadius > 0) {
      this.fxLight.color.setHex(opts.color);
      this.fxLight.position.set(opts.x, opts.y, opts.z);
      this.fxLightTimer = 0.35;
    }
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);

      if (p.owner === 'player' && p.aoeRadius > 0) {
        this.fxLight.position.set(p.x, p.y, p.z);
      }

      const groundY = this.groundY(p.x, p.z);
      let hit = p.life <= 0 || p.y <= groundY + 0.15;

      if (!hit) {
        if (p.owner === 'player' || p.owner === 'guardian') {
          // Check mutants
          for (const m of this.mutants) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - p.x, m.z - p.z) < 1.8) {
              hit = true;
              if (p.aoeRadius <= 0) {
                this.damageMutant(m, p.damage, p.isCrit, true, p.ptType);
              }
              break;
            }
          }
          // Check Pit Bosses (Belpheron & Kalliana)
          if (!hit) {
            for (const pb of this.pitBosses) {
              if (pb.alive && Math.hypot(pb.x - p.x, pb.z - p.z) < 2.8) {
                hit = true;
                if (p.aoeRadius <= 0) {
                  this.damagePitBoss(pb, p.damage, p.isCrit, true, p.ptType);
                }
                break;
              }
            }
          }
          // Check enemy soldiers
          if (!hit) {
            for (const s of this.soldiers) {
              if (!s.alive || s.faction === this.playerFaction) continue;
              if (Math.hypot(s.x - p.x, s.z - p.z) < 1.5) {
                hit = true;
                if (p.aoeRadius <= 0) {
                  this.damageSoldier(s, p.damage, true, p.isCrit, p.ptType);
                }
                break;
              }
            }
          }
          // Check enemy Control Cores when Core War is active in Crag Basin
          if (!hit && this.currentMap === 'crag_mine' && this.coreWar.phase === 'active') {
            (['iron', 'terra', 'astral'] as FactionId[]).forEach((cf) => {
              if (hit || cf === this.playerFaction || this.coreWar.cores[cf].destroyed) return;
              const c = this.coreWar.cores[cf];
              if (Math.hypot(c.x - p.x, c.z - p.z) < 3.4) {
                hit = true;
                if (p.aoeRadius <= 0) {
                  this.damageControlCore(cf, p.damage, true, p.ptType);
                }
              }
            });
          }
        } else if (p.owner === 'mutant') {
          if (Math.hypot(this.px - p.x, this.pz - p.z) < 1.5) {
            hit = true;
            this.damagePlayer(p.damage, 'Cartella Spitter');
          } else {
            for (const s of this.soldiers) {
              if (s.alive && Math.hypot(s.x - p.x, s.z - p.z) < 1.4) {
                hit = true;
                this.damageSoldier(s, p.damage);
                break;
              }
            }
          }
        } else if (p.owner === 'soldier') {
          if (p.faction !== this.playerFaction && Math.hypot(this.px - p.x, this.pz - p.z) < 1.4) {
            hit = true;
            this.damagePlayer(p.damage, `Prajurit ${FACTION_CONFIGS[p.faction as FactionId].name}`);
          }
          if (!hit) {
            for (const other of this.soldiers) {
              if (other.alive && other.faction !== p.faction && Math.hypot(other.x - p.x, other.z - p.z) < 1.4) {
                hit = true;
                this.damageSoldier(other, p.damage);
                break;
              }
            }
          }
          if (!hit) {
            for (const m of this.mutants) {
              if (m.alive && Math.hypot(m.x - p.x, m.z - p.z) < 1.7) {
                hit = true;
                this.damageMutant(m, p.damage, false, false);
                break;
              }
            }
          }
          if (!hit && this.currentMap === 'crag_mine' && this.coreWar.phase === 'active') {
            (['iron', 'terra', 'astral'] as FactionId[]).forEach((cf) => {
              if (hit || cf === p.faction || this.coreWar.cores[cf].destroyed) return;
              const c = this.coreWar.cores[cf];
              if (Math.hypot(c.x - p.x, c.z - p.z) < 3.4) {
                hit = true;
                this.damageControlCore(cf, p.damage, false);
              }
            });
          }
        }
      }

      if (hit) {
        p.active = false;
        p.mesh.visible = false;
        if (p.aoeRadius > 0 && (p.owner === 'player' || p.owner === 'guardian')) {
          this.spawnShockwave(p.x, groundY + 0.2, p.z, p.color, p.aoeRadius, 0.35);
          this.spawnParticleBurst(p.x, p.y, p.z, p.color, 18, 6.5);
          this.applyPlayerAreaDamage(p.x, p.z, p.aoeRadius, p.damage, p.isCrit, p.ptType ?? 'ranged');
          this.fxLight.color.setHex(p.color);
          this.fxLight.position.set(p.x, p.y + 0.8, p.z);
          this.fxLightTimer = 0.35;
        } else {
          this.spawnParticleBurst(p.x, p.y, p.z, p.color, 6, 3.8);
        }
      }
    }
  }

  private applyPlayerAreaDamage(
    cx: number,
    cz: number,
    radius: number,
    damage: number,
    isCrit: boolean,
    ptType: PtType,
  ): void {
    for (const m of this.mutants) {
      if (m.alive && Math.hypot(m.x - cx, m.z - cz) <= radius) {
        this.damageMutant(m, damage, isCrit, true, ptType);
      }
    }
    for (const pb of this.pitBosses) {
      if (pb.alive && Math.hypot(pb.x - cx, pb.z - cz) <= radius + 1.8) {
        this.damagePitBoss(pb, damage, isCrit, true, ptType);
      }
    }
    for (const s of this.soldiers) {
      if (s.alive && s.faction !== this.playerFaction && Math.hypot(s.x - cx, s.z - cz) <= radius) {
        this.damageSoldier(s, damage, true, isCrit, ptType);
      }
    }
    if (this.currentMap === 'crag_mine' && this.coreWar.phase === 'active') {
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((cf) => {
        if (cf === this.playerFaction || this.coreWar.cores[cf].destroyed) return;
        const c = this.coreWar.cores[cf];
        if (Math.hypot(c.x - cx, c.z - cz) <= radius + 2.2) {
          this.damageControlCore(cf, damage, true, ptType);
        }
      });
    }
  }

  private damageMutant(
    m: MutantEntity,
    amount: number,
    isCrit: boolean,
    byPlayer: boolean,
    ptType?: PtType,
  ): void {
    m.hp -= amount;
    m.hitFlashTimer = 0.1;
    if (byPlayer) {
      soundEngine.playHit(isCrit || amount > 50);
      this.addDamagePop(
        m.x,
        this.groundY(m.x, m.z) + 2.1,
        m.z,
        isCrit ? `${amount}!` : `${amount}`,
        isCrit ? '#fbbf24' : '#f8fafc',
        isCrit,
      );
      if (ptType) this.gainPlayerPt(ptType, 5);
    }

    if (m.hp <= 0) {
      m.alive = false;
      m.koTimer = 0.4;
      m.respawnTimer = 18;
      m.rig.telegraphRing.visible = false;
      this.spawnParticleBurst(m.x, this.groundY(m.x, m.z) + 1.2, m.z, 0xa3e635, 16, 5.5);
      if (byPlayer) {
        this.hitstop = 0.045;
        this.camTrauma = Math.min(1, this.camTrauma + 0.25);
        this.kills += 1;
        const xpGain = m.archetype === 'brute' ? 75 : 44;
        const credGain = m.archetype === 'brute' ? 55 : 30;
        this.inventory = {
          ...this.inventory,
          credits: this.inventory.credits + credGain,
          lootCores: this.inventory.lootCores + 1,
        };
        this.awardXp(xpGain);
        this.advanceQuests('hunt_mutants', 1);
        this.addLog(`Mengalahkan ${m.name} (+${xpGain} XP, +${credGain} ${FACTION_CONFIGS[this.playerFaction].currencyName}, +1 Inti Monster).`, 'combat');

        if (m.archetype === 'brute' && Math.random() < 0.55) {
          const dropAcc = Math.random() < 0.45 ? ELEMENTAL_ACCESSORIES.ring_cartella : undefined;
          this.spawnLootDrop({
            x: m.x,
            z: m.z,
            label: dropAcc ? `Kapsul ${dropAcc.name}` : 'Kapsul Rampasan Brute',
            sublabel: dropAcc ? dropAcc.desc : '+1 Talik Favor & Ramuan HP',
            colorHex: dropAcc ? 0x38bdf8 : 0x34d399,
            credits: 45,
            batuTempa: 0,
            talikFavor: 1,
            primeOre: 1,
            hpPotions: 1,
            fpPotions: 0,
            lootCores: 1,
            accessory: dropAcc,
          });
        }
      }
      if (this.lockedTargetId === m.id) {
        this.lockedTargetId = null;
        this.autoAttack = false;
      }
    }
  }

  private damageSoldier(
    s: SoldierEntity,
    amount: number,
    byPlayer = false,
    isCrit = false,
    ptType?: PtType,
  ): void {
    s.hp -= amount;
    s.hitFlashTimer = 0.1;
    if (byPlayer) {
      soundEngine.playHit(isCrit);
      this.addDamagePop(
        s.x,
        this.groundY(s.x, s.z) + 2.2,
        s.z,
        isCrit ? `${amount}!` : `${amount}`,
        isCrit ? '#fbbf24' : '#e2e8f0',
        isCrit,
      );
      if (ptType) this.gainPlayerPt(ptType, 6);
    }
    if (s.hp <= 0) {
      s.alive = false;
      s.koTimer = 0.35;
      s.respawnTimer = 14;
      // Drop Core Orb if this soldier carried it
      if (this.coreWar.orbActive && this.coreWar.orbCarrierId === s.id) {
        this.coreWar.orbCarrierId = null;
        this.coreWar.orbCarrierFaction = null;
        this.coreWar.orbX = s.x;
        this.coreWar.orbZ = s.z;
        this.addLog('Pembawa Core Orb tumbang! Core Orb terjatuh di medan perang!', 'war');
      }
      this.spawnParticleBurst(
        s.x,
        this.groundY(s.x, s.z) + 1.2,
        s.z,
        FACTION_CONFIGS[s.faction].emissiveNum,
        14,
        5,
      );
      if (byPlayer) {
        this.kills += 1;
        this.inventory = { ...this.inventory, credits: this.inventory.credits + 45 };
        this.awardXp(55);
        this.awardCpt(15);
        this.addLog(
          `Menumbangkan prajurit ${FACTION_CONFIGS[s.faction].name} (+55 XP, +15 CPT, +45 ${FACTION_CONFIGS[this.playerFaction].currencyName}).`,
          'combat',
        );
      }
      if (this.lockedTargetId === s.id) {
        this.lockedTargetId = null;
        this.autoAttack = false;
      }
    }
  }

  private damageControlCore(
    faction: FactionId,
    amount: number,
    byPlayer: boolean,
    ptType?: PtType,
  ): void {
    const core = this.coreWar.cores[faction];
    if (core.destroyed || this.coreWar.phase !== 'active') return;
    core.hp = Math.max(0, core.hp - amount);
    if (byPlayer) {
      soundEngine.playHit(true);
      this.addDamagePop(
        core.x,
        this.groundY(core.x, core.z) + 4.8,
        core.z,
        `-${amount}`,
        '#38bdf8',
        true,
      );
      this.advanceQuests('core_damage', amount);
      this.coreDamageCptBucket += amount;
      if (this.coreDamageCptBucket >= 300) {
        const chunks = Math.floor(this.coreDamageCptBucket / 300);
        this.coreDamageCptBucket -= chunks * 300;
        this.awardCpt(chunks * 25);
      }
      if (ptType) this.gainPlayerPt(ptType, 8);
    }

    if (core.hp <= 0) {
      core.destroyed = true;
      const cy = this.groundY(core.x, core.z);
      this.spawnShockwave(core.x, cy + 0.5, core.z, FACTION_CONFIGS[faction].emissiveNum, 12, 0.7);
      this.spawnParticleBurst(core.x, cy + 3.5, core.z, FACTION_CONFIGS[faction].emissiveNum, 32, 8);
      soundEngine.playWarHorn();
      this.camTrauma = Math.min(1, this.camTrauma + 0.5);

      // Spawn Core Orb if not already spawned
      if (!this.coreWar.orbActive) {
        this.coreWar.orbActive = true;
        this.coreWar.orbX = core.x;
        this.coreWar.orbZ = core.z;
        this.coreWar.orbCarrierId = null;
        this.coreWar.orbCarrierFaction = null;
        this.addLog(
          `PEMECAH INTI! Control Core ${FACTION_CONFIGS[faction].name} HANCUR! Ambil Core Orb dengan [E] dan bawa ke Altar Tengah!`,
          'war',
        );
        this.triggerWarBanner(
          `CONTROL CORE ${FACTION_CONFIGS[faction].name.toUpperCase()} HANCUR!`,
          'Core Orb terjatuh di Crag Basin — bawa ke Altar Tengah untuk memanggil Penjaga Aetherstone!',
          '#22d3ee',
          6.5,
        );
      }
      this.emitHudSnapshot();
    }
  }

  private damagePlayer(rawAmount: number, sourceName: string): void {
    if (this.screenState !== 'playing' || this.hp <= 0) return;
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const cls = this.classId ? CLASS_CONFIGS[this.classId] : null;
    const aTier = getWeaponTier(this.armorLevel);
    const armorStats = getEquippedArmorTotals(this.equippedArmor, this.playerFaction);
    const rank = getMilitaryRank(this.cpt);
    const accDef = (this.equippedRing?.defFlat ?? 0) + (this.equippedAmulet?.defFlat ?? 0);
    const promoMult = this.promoted ? 1.15 : 1.0;
    const totalDef =
      (cfg.baseStats.defense +
        (cls?.bonusDefense ?? 0) +
        this.level * 1.8 +
        this.pt.defense * 2.1 +
        armorStats.totalDef +
        aTier.armorDefenseBonus +
        accDef) *
      (1 + rank.defBonusPct) *
      promoMult;
    const reduced = Math.max(3, Math.round(rawAmount * (1 - totalDef / (totalDef + 95))));

    // Taking hits increases Defense PT!
    this.gainPlayerPt('defense', 7);
    this.playerHitFlash = 0.14;
    this.camTrauma = Math.min(1, this.camTrauma + 0.22);

    if (this.mechActive && this.mechShield > 0) {
      this.mechShield = Math.max(0, this.mechShield - reduced);
      this.addDamagePop(
        this.px,
        this.groundY(this.px, this.pz) + 3.4,
        this.pz,
        `-${reduced} Perisai`,
        '#facc15',
      );
      if (this.mechShield <= 0) {
        this.mechActive = false;
        this.battleMechRig.root.visible = false;
        this.playerRig.root.visible = true;
        this.spawnParticleBurst(this.px, this.groundY(this.px, this.pz) + 2, this.pz, 0xfacc15, 22, 6);
        this.addLog('Perisai Battle Mech hancur! Pilot keluar secara darurat.', 'warning');
      }
      return;
    }

    this.hp = Math.max(0, this.hp - reduced);
    this.addDamagePop(
      this.px,
      this.groundY(this.px, this.pz) + 2.3,
      this.pz,
      `-${reduced}`,
      '#fb7185',
    );

    if (this.hp <= 0) {
      this.autoAttack = false;
      if (this.coreWar.orbActive && this.coreWar.orbCarrierId === 'player') {
        this.coreWar.orbCarrierId = null;
        this.coreWar.orbCarrierFaction = null;
        this.coreWar.orbX = this.px;
        this.coreWar.orbZ = this.pz;
      }
      this.addLog(`Anda tumbang oleh serangan ${sourceName}.`, 'warning');
      this.setScreenState('gameover');
    }
  }

  // --- Progression & Quest Helpers ---

  private recomputeMaxVitals(fullHeal = false): void {
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const cls = this.classId ? CLASS_CONFIGS[this.classId] : null;
    const aTier = getWeaponTier(this.armorLevel);
    const armorStats = getEquippedArmorTotals(this.equippedArmor, this.playerFaction);
    const promoMult = this.promoted ? 1.15 : 1.0;
    this.maxHp = Math.round(
      (cfg.baseStats.maxHp +
        (cls?.bonusHp ?? 0) +
        armorStats.totalHp +
        aTier.armorHpBonus +
        (this.level - 1) * 28 +
        (this.pt.defense - 1) * 12) *
        promoMult,
    );
    this.maxEnergy = Math.round(
      (cfg.baseStats.maxEnergy +
        (cls?.bonusEnergy ?? 0) +
        armorStats.totalEnergy +
        (this.level - 1) * 12 +
        (this.pt.force - 1) * 8) *
        promoMult,
    );
    if (fullHeal) {
      this.hp = this.maxHp;
      this.energy = this.maxEnergy;
    } else {
      this.hp = Math.min(this.maxHp, this.hp);
      this.energy = Math.min(this.maxEnergy, this.energy);
    }
  }

  private awardCpt(amount: number): void {
    const prevRank = getMilitaryRank(this.cpt);
    this.cpt += Math.max(0, Math.round(amount));
    const nextRank = getMilitaryRank(this.cpt);
    if (nextRank.id !== prevRank.id) {
      soundEngine.playWarHorn();
      this.addLog(`NAIK PANGKAT MILITER! Sekarang berpangkat ${nextRank.name} (${this.cpt} CPT)!`, 'reward');
      this.triggerWarBanner(
        `NAIK PANGKAT: ${nextRank.name.toUpperCase()}!`,
        `Bonus Pasif +${Math.round(nextRank.atkBonusPct * 100)}% ATK & +${Math.round(nextRank.defBonusPct * 100)}% DEF aktif!`,
        nextRank.badgeColor,
        6.0,
      );
    }
  }

  private awardXp(amount: number): void {
    const prevLevel = this.level;
    const res = gainCharacterXp(this.level, this.xp, amount);
    this.level = res.level;
    this.xp = res.xp;
    if (res.leveledUp) {
      this.recomputeMaxVitals(true);
      soundEngine.playUpgradeResult(true);
      const py = this.groundY(this.px, this.pz);
      this.spawnShockwave(this.px, py + 0.2, this.pz, 0x38bdf8, 6, 0.55);
      this.spawnParticleBurst(this.px, py + 1.5, this.pz, 0xfacc15, 26, 6.5);
      this.addLog(`NAIK LEVEL! Sekarang Level ${this.level}. HP & Energi pulih penuh!`, 'reward');
      if (prevLevel < JOB_SELECT_LEVEL && this.level >= JOB_SELECT_LEVEL && !this.classId) {
        this.addLog(
          `LEVEL ${JOB_SELECT_LEVEL} TERCAPAI! Tekan [J] atau temui Komandan Bangsa untuk PILIH JOB pertamamu!`,
          'war',
        );
        this.triggerWarBanner(
          `PILIH JOB TERBUKA (LV.${JOB_SELECT_LEVEL})!`,
          'Tekan tombol Pilih Job [J] atau temui Komandan Bangsa untuk membuka Ultimate [4].',
          '#22d3ee',
          7.0,
        );
      }
      if (prevLevel < JOB_PROMOTE_LEVEL && this.level >= JOB_PROMOTE_LEVEL && !this.promoted) {
        this.addLog(
          `Level ${JOB_PROMOTE_LEVEL} tercapai! Tekan [J] atau temui Komandan Bangsa untuk PROMOSI KELAS ELIT!`,
          'war',
        );
      }
      this.persistNow();
    }
  }

  private gainPlayerPt(type: PtType, amount: number): void {
    const res = gainPt(this.pt, this.ptXp, type, amount);
    this.pt = res.pt;
    this.ptXp = res.ptXp;
    if (res.leveledUp) {
      this.recomputeMaxVitals(false);
      const label =
        type === 'melee'
          ? 'Melee PT'
          : type === 'ranged'
            ? 'Ranged PT'
            : type === 'force'
              ? 'Force PT'
              : 'Defense PT';
      this.addLog(`${label} meningkat ke Lv.${this.pt[type]}!`, 'reward');
    }
  }

  private advanceQuests(kind: QuestObjective['kind'], amount: number): void {
    const res = advanceQuestProgress(this.quests, kind, amount);
    this.quests = res.quests;
    for (const q of res.newlyCompleted) {
      this.addLog(`Misi selesai: "${q.title}"! Lapor ke Komandan Bangsa untuk klaim hadiah.`, 'reward');
    }
  }

  // --- Proximity & RF Target Lock-On Helpers ---

  private collectHostileTargets(
    maxRange: number,
  ): Array<LockedTargetInfo & { x: number; z: number; defense: number; radius: number }> {
    const out: Array<LockedTargetInfo & { x: number; z: number; defense: number; radius: number }> = [];
    for (const pb of this.pitBosses) {
      if (!pb.alive) continue;
      const d = Math.hypot(pb.x - this.px, pb.z - this.pz);
      if (d <= maxRange) {
        out.push({
          id: `pit_boss_${pb.id}`,
          kind: 'pit_boss',
          name: pb.name,
          title: pb.title,
          hp: Math.round(pb.hp),
          maxHp: pb.maxHp,
          distance: d,
          color: pb.accentHex,
          isBoss: true,
          x: pb.x,
          z: pb.z,
          defense: 18,
          radius: 2.3,
        });
      }
    }
    for (const m of this.mutants) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - this.px, m.z - this.pz);
      if (d <= maxRange) {
        out.push({
          id: m.id,
          kind: 'mutant',
          name: m.name,
          title: m.archetype === 'brute' ? 'Mutant Elit' : 'Mutant Lembah Cartella',
          hp: Math.round(m.hp),
          maxHp: m.maxHp,
          distance: d,
          color: '#f43f5e',
          x: m.x,
          z: m.z,
          defense: m.defense,
          radius: m.archetype === 'brute' ? 1.5 : 1.0,
        });
      }
    }
    for (const s of this.soldiers) {
      if (!s.alive || s.faction === this.playerFaction) continue;
      const d = Math.hypot(s.x - this.px, s.z - this.pz);
      if (d <= maxRange) {
        out.push({
          id: s.id,
          kind: 'soldier',
          name: `Prajurit ${FACTION_CONFIGS[s.faction].name}`,
          title: 'Pasukan Faksi Lawan',
          hp: Math.round(s.hp),
          maxHp: s.maxHp,
          distance: d,
          color: FACTION_CONFIGS[s.faction].accentHex,
          x: s.x,
          z: s.z,
          defense: 10,
          radius: 1.0,
        });
      }
    }
    if (this.currentMap === 'crag_mine' && this.coreWar.phase === 'active') {
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((cf) => {
        if (cf === this.playerFaction || this.coreWar.cores[cf].destroyed) return;
        const c = this.coreWar.cores[cf];
        const d = Math.hypot(c.x - this.px, c.z - this.pz);
        if (d <= maxRange) {
          out.push({
            id: `core_${cf}`,
            kind: 'core',
            name: `Control Core ${FACTION_CONFIGS[cf].name}`,
            title: 'Target Perang Inti',
            hp: Math.round(c.hp),
            maxHp: c.maxHp,
            distance: d,
            color: FACTION_CONFIGS[cf].accentHex,
            isBoss: true,
            x: c.x,
            z: c.z,
            defense: 12,
            radius: 2.6,
          });
        }
      });
    }
    out.sort((a, b) => a.distance - b.distance);
    return out;
  }

  private resolveLockedTarget():
    | (LockedTargetInfo & { x: number; z: number; defense: number; radius: number })
    | null {
    if (!this.lockedTargetId) return null;
    const found = this.collectHostileTargets(64).find((t) => t.id === this.lockedTargetId);
    if (!found) {
      this.lockedTargetId = null;
      return null;
    }
    return found;
  }

  private getLockedOrNearestHostile(
    maxRange: number,
  ): { x: number; z: number; defense: number } | null {
    const locked = this.resolveLockedTarget();
    if (locked && locked.distance <= maxRange) {
      return { x: locked.x, z: locked.z, defense: locked.defense };
    }
    return this.findNearestHostile(this.px, this.pz, maxRange);
  }

  private tryClickTarget(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const ray = this.raycaster.ray;

    const candidates = this.collectHostileTargets(55);
    let bestId: string | null = null;
    let bestScore = Infinity;
    for (const c of candidates) {
      _v3A.set(c.x, this.groundY(c.x, c.z) + (c.isBoss ? 2.4 : 1.2), c.z);
      const distToRay = ray.distanceToPoint(_v3A);
      const pickRadius = c.radius + 1.35;
      if (distToRay < pickRadius && distToRay < bestScore) {
        bestScore = distToRay;
        bestId = c.id;
      }
    }
    if (bestId) {
      this.lockedTargetId = bestId;
      soundEngine.playMineChime();
      this.emitHudSnapshot();
    }
  }

  private updateTargetReticle(dt: number): void {
    const locked = this.resolveLockedTarget();
    if (!locked) {
      this.targetReticle.root.visible = false;
      return;
    }
    this.targetReticle.root.visible = true;
    const y = this.groundY(locked.x, locked.z);
    this.targetReticle.root.position.set(locked.x, y, locked.z);
    this.targetReticle.root.scale.setScalar(locked.radius);
    this.targetReticle.chevrons.rotation.y += dt * 1.9;
    this.targetReticle.ringMat.color.set(locked.color);
  }

  private findNearestHostile(
    x: number,
    z: number,
    maxRange: number,
  ): { x: number; z: number; defense: number } | null {
    let best: { x: number; z: number; defense: number } | null = null;
    let bestD = maxRange;

    for (const m of this.mutants) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < bestD) {
        bestD = d;
        best = { x: m.x, z: m.z, defense: m.defense };
      }
    }
    for (const pb of this.pitBosses) {
      if (!pb.alive) continue;
      const dPb = Math.hypot(pb.x - x, pb.z - z);
      if (dPb < bestD) {
        bestD = dPb;
        best = { x: pb.x, z: pb.z, defense: 18 };
      }
    }
    for (const s of this.soldiers) {
      if (!s.alive || s.faction === this.playerFaction) continue;
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < bestD) {
        bestD = d;
        best = { x: s.x, z: s.z, defense: 10 };
      }
    }
    if (this.currentMap === 'crag_mine' && this.coreWar.phase === 'active') {
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((cf) => {
        if (cf === this.playerFaction || this.coreWar.cores[cf].destroyed) return;
        const c = this.coreWar.cores[cf];
        const d = Math.hypot(c.x - x, c.z - z);
        if (d < bestD + 2) {
          bestD = d;
          best = { x: c.x, z: c.z, defense: 12 };
        }
      });
    }
    return best;
  }

  private updateProximityInteraction(): void {
    // 0. Check Edge Dimensional Portals
    for (const pv of this.portalVisuals) {
      if (Math.hypot(pv.def.x - this.px, pv.def.z - this.pz) < 8.5) {
        this.nearby = {
          kind: 'portal',
          id: pv.def.id,
          label: pv.def.label,
          sublabel: 'Tekan [E] atau masuk gerbang untuk berpindah map',
          targetMap: pv.def.targetMap,
        };
        return;
      }
    }

    // 1. Check 3D Loot Capsule drops
    for (const drop of this.lootDrops) {
      if (Math.hypot(drop.x - this.px, drop.z - this.pz) < 5.0) {
        this.nearby = {
          kind: 'loot',
          id: drop.id,
          label: `Ambil: ${drop.label}`,
          sublabel: drop.sublabel,
        };
        return;
      }
    }

    // 2. Check Core Orb pickup (Crag Basin only)
    if (this.currentMap === 'crag_mine' && this.coreWar.orbActive && !this.coreWar.orbCarrierId) {
      if (Math.hypot(this.coreWar.orbX - this.px, this.coreWar.orbZ - this.pz) < 4.5) {
        this.nearby = {
          kind: 'orb',
          id: 'core_orb',
          label: 'Ambil Core Orb',
          sublabel: 'Antar ke Altar Tengah Crag Basin',
        };
        return;
      }
    }

    // 3. Check Central Altar delivery (Crag Basin only)
    if (this.currentMap === 'crag_mine' && this.coreWar.orbActive && this.coreWar.orbCarrierId === 'player') {
      if (Math.hypot(this.px, this.pz) < 7.5) {
        this.nearby = {
          kind: 'altar',
          id: 'central_altar',
          label: 'Serahkan Core Orb di Altar Tengah',
          sublabel: 'Menangkan Perang Inti untuk bangsamu',
        };
        return;
      }
    }

    // 4. Check Base NPCs (friendly faction base)
    for (const npc of this.npcs) {
      if (npc.faction !== this.playerFaction) continue;
      if (Math.hypot(npc.x - this.px, npc.z - this.pz) < 4.8) {
        this.nearby = {
          kind: 'npc',
          id: npc.id,
          label: `Bicara: ${npc.name}`,
          sublabel: npc.title,
          npcRole: npc.role,
          faction: npc.faction,
        };
        return;
      }
    }

    // 5. Check Mineable Prime Ore Veins
    for (const vein of this.oreVeins) {
      if (vein.depleted) continue;
      if (Math.hypot(vein.x - this.px, vein.z - this.pz) < 4.6) {
        this.nearby = {
          kind: 'ore',
          id: vein.id,
          label: 'Tambang Kristal Prime Ore',
          sublabel: 'Bahan baku Batu Talik',
        };
        return;
      }
    }

    this.nearby = null;
  }

  // --- Camera, Particles, Shockwaves, Damage Pops ---

  private updatePlayingCamera(dt: number): void {
    const py = this.groundY(this.px, this.pz);
    const lookY = py + (this.mechActive ? 2.75 : 1.8);
    const k = 1 - Math.exp(-9.5 * dt);

    const desiredLookX = this.px;
    const desiredLookZ = this.pz;
    this.camCurrentLook.x += (desiredLookX - this.camCurrentLook.x) * k;
    this.camCurrentLook.y += (lookY - this.camCurrentLook.y) * k;
    this.camCurrentLook.z += (desiredLookZ - this.camCurrentLook.z) * k;

    const desiredPosX = this.camCurrentLook.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDistance;
    const desiredPosZ = this.camCurrentLook.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDistance;
    // Terrain-clearance guard so low RF-Online horizon angles never clip underground
    const minTerrainY = this.groundY(desiredPosX, desiredPosZ) + 1.15;
    const desiredPosY = Math.max(
      this.camCurrentLook.y + Math.sin(this.camPitch) * this.camDistance,
      minTerrainY,
    );

    this.camCurrentPos.x += (desiredPosX - this.camCurrentPos.x) * k;
    this.camCurrentPos.y += (desiredPosY - this.camCurrentPos.y) * k;
    this.camCurrentPos.z += (desiredPosZ - this.camCurrentPos.z) * k;

    const shake = this.camTrauma * this.camTrauma * 0.55;
    this.camera.position.set(
      this.camCurrentPos.x + (Math.random() - 0.5) * shake,
      this.camCurrentPos.y + (Math.random() - 0.5) * shake,
      this.camCurrentPos.z + (Math.random() - 0.5) * shake,
    );
    this.camera.lookAt(this.camCurrentLook);

    // Anchor sci-fi sky dome & ringed planet around camera XZ so they remain infinitely distant
    if (this.skyGroup) {
      this.skyGroup.position.set(this.camera.position.x, 0, this.camera.position.z);
    }

    // Keep shadow frustum centered around player for crisp shadows everywhere
    if (!this.isSoftwareGl) {
      this.dirLight.position.set(this.px - 36, py + 58, this.pz - 28);
      this.dirLight.target.position.set(this.px, py, this.pz);
      this.dirLight.target.updateMatrixWorld();
    }
  }

  private spawnParticleBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particleCount;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.6;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.vx = Math.cos(theta) * Math.sin(phi) * spd;
      p.vy = Math.cos(phi) * spd + 1.5;
      p.vz = Math.sin(theta) * Math.sin(phi) * spd;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.scale = 0.65 + Math.random() * 0.7;
      p.color.setHex(colorHex);
    }
  }

  private updateParticles(dt: number): void {
    let anyActive = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.particleMesh.setMatrixAt(i, _zeroScaleMat);
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      _dummyObj.position.set(p.x, p.y, p.z);
      _dummyObj.rotation.set(p.life * 6, p.life * 4, 0);
      _dummyObj.scale.setScalar(p.scale * ratio);
      _dummyObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummyObj.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private spawnShockwave(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    maxScale: number,
    maxLife: number,
  ): void {
    const geo = new THREE.RingGeometry(0.65, 1.0, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: maxLife, maxLife, maxScale });
  }

  private updateShockwaves(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const t = 1 - sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(0.4 + t * sw.maxScale);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.8;
      }
    }
  }

  private addDamagePop(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    isCrit = false,
  ): void {
    this.damagePops.push({
      id: this.nextDamageId++,
      x,
      y,
      z,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      isCrit,
    });
    if (this.damagePops.length > 18) this.damagePops.shift();
  }

  private updateDamagePops(dt: number): void {
    for (let i = this.damagePops.length - 1; i >= 0; i--) {
      const pop = this.damagePops[i];
      pop.life -= dt;
      pop.y += dt * 1.8;
      if (pop.life <= 0) this.damagePops.splice(i, 1);
    }
  }

  private addLog(text: string, tone: CombatLogEntry['tone']): void {
    const now = new Date();
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    this.logs.unshift({
      id: this.nextLogId++,
      time: `${mm}:${ss}`,
      text,
      tone,
    });
    if (this.logs.length > 24) this.logs.pop();
  }

  private persistNow(): void {
    saveProgress({
      faction: this.playerFaction,
      currentMap: this.currentMap,
      classId: this.classId,
      promoted: this.promoted,
      level: this.level,
      xp: this.xp,
      pt: this.pt,
      ptXp: this.ptXp,
      cpt: this.cpt,
      inventory: this.inventory,
      equippedWeaponId: this.equippedWeaponId,
      equippedArmor: this.equippedArmor,
      weaponLevel: this.weaponLevel,
      armorLevel: this.armorLevel,
      equippedRing: this.equippedRing,
      equippedAmulet: this.equippedAmulet,
      kills: this.kills,
      oreMined: this.oreMined,
      dominance: this.dominance,
    });
  }

  // --- World-to-Screen Projection & HUD Snapshot ---

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number } | null {
    _v3A.set(wx, wy, wz);
    _v3A.project(this.camera);
    if (_v3A.z < -1 || _v3A.z > 1) return null;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const sx = (_v3A.x * 0.5 + 0.5) * width;
    const sy = (-_v3A.y * 0.5 + 0.5) * height;
    if (sx < -60 || sx > width + 60 || sy < -40 || sy > height + 40) return null;
    return { x: sx, y: sy };
  }

  private emitHudSnapshot(): void {
    const cfg = FACTION_CONFIGS[this.playerFaction];
    const mapCfg = MAP_CONFIGS[this.currentMap];
    const isCrag = this.currentMap === 'crag_mine';
    const region = getRegionAt(this.px, this.pz, this.currentMap);
    const regionNames: Record<typeof region, string> = {
      iron_bastion: 'Markas Iron Bastion',
      terra_citadel: 'Markas Terra Citadel',
      astral_sanctuary: 'Markas Astral Sanctuary',
      mid_wilds:
        this.currentMap === 'iron_hq'
          ? 'Lembah Basalt'
          : this.currentMap === 'terra_hq'
            ? 'Ngarai Federasi'
            : this.currentMap === 'astral_hq'
              ? 'Lembah Kristal Aether'
              : 'Lingkar Luar Crag Basin',
      crag_basin: 'Kawah Tambang Crag Basin',
    };

    // Build minimap entities for the active map
    const minimapEntities: MinimapEntity[] = [
      ...getPortalsForMap(this.currentMap).map((p) => ({
        x: p.x,
        z: p.z,
        kind: 'portal' as const,
        label: p.shortLabel,
        accentHex: p.accentHex,
      })),
      ...this.npcs.map((n) => ({ x: n.x, z: n.z, kind: 'npc' as const, faction: n.faction })),
      ...this.oreVeins.map((v) => ({
        x: v.x,
        z: v.z,
        kind: 'ore' as const,
        depleted: v.depleted,
      })),
      ...this.mutants
        .filter((m) => m.alive)
        .map((m) => ({ x: m.x, z: m.z, kind: 'mutant' as const })),
      ...this.soldiers
        .filter((s) => s.alive)
        .map((s) => ({ x: s.x, z: s.z, kind: 'soldier' as const, faction: s.faction })),
    ];
    if (isCrag) {
      minimapEntities.push({ x: 0, z: 0, kind: 'altar' });
      minimapEntities.push({
        x: 0,
        z: 0,
        kind: 'keeper',
        faction: this.coreWar.winnerFaction ?? undefined,
      });
      (['iron', 'terra', 'astral'] as FactionId[])
        .filter((f) => !this.coreWar.cores[f].destroyed)
        .forEach((f) => {
          minimapEntities.push({
            x: this.coreWar.cores[f].x,
            z: this.coreWar.cores[f].z,
            kind: 'core',
            faction: f,
          });
        });
      if (this.coreWar.orbActive) {
        minimapEntities.push({ x: this.coreWar.orbX, z: this.coreWar.orbZ, kind: 'orb' });
      }
    }
    for (const pb of this.pitBosses) {
      if (pb.alive) {
        minimapEntities.push({ x: pb.x, z: pb.z, kind: 'pit_boss' });
      }
    }
    for (const drop of this.lootDrops) {
      minimapEntities.push({ x: drop.x, z: drop.z, kind: 'loot' });
    }

    // Build 3D projected labels
    const labels: ProjectedLabel[] = [];
    if (this.screenState === 'playing') {
      // Edge Portal Gate floating labels (visible up to 78m away so players spot portals easily!)
      for (const pv of this.portalVisuals) {
        const dp = Math.hypot(pv.def.x - this.px, pv.def.z - this.pz);
        if (dp > 78) continue;
        const scr = this.projectToScreen(pv.def.x, this.groundY(pv.def.x, pv.def.z) + 11.4, pv.def.z);
        if (scr) {
          labels.push({
            id: `portal_${pv.def.id}`,
            x: scr.x,
            y: scr.y,
            name: `PORTAL → ${pv.def.shortLabel.toUpperCase()}`,
            sublabel: `${pv.def.directionLabel} · ${Math.round(dp)}m`,
            color: pv.def.accentHex,
            isBossOrCore: true,
          });
        }
      }
      for (const npc of this.npcs) {
        if (Math.hypot(npc.x - this.px, npc.z - this.pz) > 28) continue;
        const scr = this.projectToScreen(npc.x, this.groundY(npc.x, npc.z) + 3.4, npc.z);
        if (scr) {
          labels.push({
            id: npc.id,
            x: scr.x,
            y: scr.y,
            name: npc.name,
            sublabel: npc.title,
            color:
              npc.role === 'commander'
                ? '#facc15'
                : npc.role === 'refiner'
                  ? '#22d3ee'
                  : npc.role === 'merchant'
                    ? '#34d399'
                    : '#fb923c',
          });
        }
      }
      for (const drop of this.lootDrops) {
        if (Math.hypot(drop.x - this.px, drop.z - this.pz) > 26) continue;
        const scr = this.projectToScreen(drop.x, this.groundY(drop.x, drop.z) + 2.3, drop.z);
        if (scr) {
          labels.push({
            id: drop.id,
            x: scr.x,
            y: scr.y,
            name: drop.label,
            sublabel: '[E] Ambil Rampasan',
            color: '#facc15',
          });
        }
      }
      for (const pb of this.pitBosses) {
        if (!pb.alive || Math.hypot(pb.x - this.px, pb.z - this.pz) >= 48) continue;
        const scr = this.projectToScreen(pb.x, this.groundY(pb.x, pb.z) + 5.6, pb.z);
        if (scr) {
          labels.push({
            id: `pit_boss_${pb.id}`,
            x: scr.x,
            y: scr.y,
            name: pb.name,
            sublabel: pb.title,
            hpRatio: pb.hp / pb.maxHp,
            color: pb.accentHex,
            isBossOrCore: true,
          });
        }
      }
      if (isCrag && Math.hypot(this.px, this.pz) < 48) {
        const scr = this.projectToScreen(0, this.groundY(0, 0) + 9.8, 0);
        if (scr) {
          const owner = this.coreWar.winnerFaction;
          labels.push({
            id: 'aetherstone_keeper',
            x: scr.x,
            y: scr.y,
            name: 'Penjaga Aetherstone',
            sublabel: owner ? `Pelindung ${FACTION_CONFIGS[owner].name}` : 'Netral · Altar Perang Inti',
            color: owner ? FACTION_CONFIGS[owner].accentHex : '#38bdf8',
            isBossOrCore: true,
          });
        }
      }
      for (const m of this.mutants) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - this.px, m.z - this.pz) > 26) continue;
        const scr = this.projectToScreen(m.x, this.groundY(m.x, m.z) + (m.archetype === 'brute' ? 3.2 : 2.1), m.z);
        if (scr) {
          labels.push({
            id: m.id,
            x: scr.x,
            y: scr.y,
            name: m.name,
            hpRatio: m.hp / m.maxHp,
            color: '#f43f5e',
          });
        }
      }
      if (isCrag) {
        (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
          const c = this.coreWar.cores[f];
          if (c.destroyed || Math.hypot(c.x - this.px, c.z - this.pz) > 42) return;
          const scr = this.projectToScreen(c.x, this.groundY(c.x, c.z) + 6.4, c.z);
          if (scr) {
            labels.push({
              id: `core_${f}`,
              x: scr.x,
              y: scr.y,
              name: `Core ${FACTION_CONFIGS[f].name}`,
              sublabel: this.coreWar.phase === 'active' ? 'Rentan!' : 'Terlindungi',
              hpRatio: c.hp / c.maxHp,
              color: FACTION_CONFIGS[f].accentHex,
              isBossOrCore: true,
            });
          }
        });
      }
    }

    const damageNumbers: FloatingDamageNumber[] = [];
    for (const pop of this.damagePops) {
      const scr = this.projectToScreen(pop.x, pop.y, pop.z);
      if (scr) {
        damageNumbers.push({
          id: pop.id,
          x: scr.x,
          y: scr.y,
          text: pop.text,
          color: pop.color,
          life: pop.life / pop.maxLife,
          isCrit: pop.isCrit,
        });
      }
    }

    const lockedResolved = this.resolveLockedTarget();
    const lockedTarget: LockedTargetInfo | null = lockedResolved
      ? {
          id: lockedResolved.id,
          kind: lockedResolved.kind,
          name: lockedResolved.name,
          title: lockedResolved.title,
          hp: lockedResolved.hp,
          maxHp: lockedResolved.maxHp,
          distance: lockedResolved.distance,
          color: lockedResolved.color,
          isBoss: lockedResolved.isBoss,
        }
      : null;

    this.callbacks.onHudUpdate({
      faction: this.playerFaction,
      classId: this.classId,
      promoted: this.promoted,
      currentMap: this.currentMap,
      currentMapName: mapCfg.shortName,
      region,
      regionName: regionNames[region],
      level: this.level,
      xp: this.xp,
      xpToNext: xpForNextLevel(this.level),
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      energy: Math.round(this.energy),
      maxEnergy: Math.round(this.maxEnergy),
      pt: { ...this.pt },
      cpt: this.cpt,
      rank: getMilitaryRank(this.cpt),
      inventory: {
        ...this.inventory,
        weapons: [...this.inventory.weapons],
        armors: [...this.inventory.armors],
        accessories: [...this.inventory.accessories],
      },
      equippedWeaponId: this.equippedWeaponId,
      equippedArmor: { ...this.equippedArmor },
      weaponLevel: this.weaponLevel,
      armorLevel: this.armorLevel,
      equippedRing: this.equippedRing,
      equippedAmulet: this.equippedAmulet,
      kills: this.kills,
      oreMined: this.oreMined,
      siegeMode: this.siegeMode,
      mechActive: this.mechActive,
      mechShield: Math.round(this.mechShield),
      mechMaxShield: Math.round(this.mechMaxShield),
      guardianActive: this.guardianActive,
      guardianRemaining: Math.max(0, this.guardianRemaining),
      buffRemaining: Math.max(0, this.buffRemaining),
      carryingOrb: this.coreWar.orbActive && this.coreWar.orbCarrierId === 'player',
      autoAttack: this.autoAttack,
      lockedTarget,
      skillCooldowns: [...this.skillCooldowns] as [number, number, number],
      skillMaxCooldowns: [cfg.skills.s1.cooldown, cfg.skills.s2.cooldown, cfg.skills.s3.cooldown],
      skill4Cooldown: this.skill4Cooldown,
      skill4MaxCooldown: this.skill4MaxCooldown,
      potionCooldowns: [...this.potionCooldowns] as [number, number],
      attackCooldown: this.attackCooldown,
      dominance: { ...this.dominance },
      coreWar: {
        ...this.coreWar,
        cores: {
          iron: { ...this.coreWar.cores.iron },
          terra: { ...this.coreWar.cores.terra },
          astral: { ...this.coreWar.cores.astral },
        },
      },
      nearby: this.nearby,
      quests: this.quests,
      logs: [...this.logs],
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.pyaw,
      minimapEntities,
      labels,
      damageNumbers,
      combatPower: calculateCombatPower(
        this.playerFaction,
        this.level,
        this.pt,
        this.weaponLevel,
        this.coreWar.winnerFaction === this.playerFaction,
        {
          classId: this.classId,
          promoted: this.promoted,
          armorLevel: this.armorLevel,
          equippedArmor: this.equippedArmor,
          cpt: this.cpt,
          equippedWeaponId: this.equippedWeaponId,
          equippedRing: this.equippedRing,
          equippedAmulet: this.equippedAmulet,
        },
      ),
      isMuted: soundEngine.muted,
      miningProgress: this.miningTargetVein ? Math.min(1, this.miningTimer / 1.35) : 0,
      keeperFaction: this.coreWar.winnerFaction,
      pitBossAlive: this.pitBosses.some((pb) => pb.alive),
      warBanner: this.warBanner,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('contextmenu', this.onContextMenu);
    this.mats.dispose();
    this.renderer.dispose();
  }
}

// Keep unused scratch ref cleanly referenced to avoid lint issues
void _v3B;
