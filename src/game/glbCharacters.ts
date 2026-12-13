import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { ArmorSlot, ArmorTier, FactionId } from './types';

export interface BoneRestEntry {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
}

export type ArmorTierMap = Record<ArmorSlot, ArmorTier>;

export interface GlbCharacterHandle {
  faction: FactionId;
  url: string;
  isFemaleBody: boolean;
  group: THREE.Group;
  model: THREE.Object3D;
  modelScale: number;
  baseModelY: number;
  weaponAnchor: THREE.Group;
  backAnchor: THREE.Group;
  /** Dynamic per-slot bone-mounted armor groups for live Lv.1 -> Lv.5 armor swapping */
  armorSlotNodes: Record<ArmorSlot, THREE.Group[]>;
  equippedTiers: ArmorTierMap;
  /** Optional Tier-3 animated accents (Astral spinning arcane halo, wing pulse) */
  arcaneHaloOuter?: THREE.Object3D;
  arcaneHaloInner?: THREE.Object3D;
  bones: {
    pelvis?: BoneRestEntry;
    spine_01?: BoneRestEntry;
    spine_02?: BoneRestEntry;
    spine_03?: BoneRestEntry;
    head?: BoneRestEntry;
    upperarm_l?: BoneRestEntry;
    lowerarm_l?: BoneRestEntry;
    upperarm_r?: BoneRestEntry;
    lowerarm_r?: BoneRestEntry;
    hand_r?: BoneRestEntry;
    thigh_l?: BoneRestEntry;
    calf_l?: BoneRestEntry;
    thigh_r?: BoneRestEntry;
    calf_r?: BoneRestEntry;
  };
  pose: {
    moveBlend: number;
    attackBlend: number;
    siegeBlend: number;
  };
}

/**
 * Distinct race-to-GLB mapping:
 * - Iron Dominion (Robot Cyborg): Heavy Orc frame converted to metallic cyber-chassis
 * - Terra Union (Manusia Biasa): Humanoid frame (horns removed) in human tactical/commander gear
 * - Astral Order (Manusia Sihir): Humanoid frame (horns removed) in arcane sorcerer/archon regalia
 */
const RACE_GLB_ASSETS: Record<
  FactionId,
  { primary: string; alt: string; targetHeight: number; accentHex: number }
> = {
  iron: {
    primary: '/src/assets/models/Orc_Male.glb',
    alt: '/src/assets/models/Orc_Female.glb',
    targetHeight: 2.46,
    accentHex: 0xf97316,
  },
  terra: {
    primary: '/src/assets/models/Elf_Male.glb',
    alt: '/src/assets/models/Elf_Female.glb',
    targetHeight: 2.28,
    accentHex: 0xeab308,
  },
  astral: {
    primary: '/src/assets/models/Elf_Female.glb',
    alt: '/src/assets/models/Elf_Male.glb',
    targetHeight: 2.26,
    accentHex: 0x22d3ee,
  },
};

const gltfLoader = new GLTFLoader();
const gltfCache = new Map<string, Promise<GLTF>>();

// Shared cached PBR outfit materials across Tiers 1 (Recruit), 2 (Intense), and 3 (Archon Relic)
const outfitMats = {
  // --- IRON DOMINION (Robot Cyborg) ---
  ironRecruitPlate: new THREE.MeshStandardMaterial({
    color: 0x333c4a,
    metalness: 0.72,
    roughness: 0.52,
    envMapIntensity: 0.7,
  }),
  ironRecruitTrim: new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    metalness: 0.65,
    roughness: 0.58,
    envMapIntensity: 0.6,
  }),
  ironRecruitOptic: new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 1.15,
    metalness: 0.3,
    roughness: 0.25,
  }),
  cyborgSteel: new THREE.MeshStandardMaterial({
    color: 0x4b5c73,
    metalness: 0.88,
    roughness: 0.24,
    envMapIntensity: 1.05,
  }),
  cyborgDarkArmor: new THREE.MeshStandardMaterial({
    color: 0x222c3c,
    metalness: 0.85,
    roughness: 0.32,
    envMapIntensity: 0.9,
  }),
  cyborgObsidian: new THREE.MeshStandardMaterial({
    color: 0x141b27,
    metalness: 0.92,
    roughness: 0.2,
    envMapIntensity: 1.15,
  }),
  cyborgChrome: new THREE.MeshStandardMaterial({
    color: 0xd1dce8,
    metalness: 0.96,
    roughness: 0.14,
    envMapIntensity: 1.25,
  }),
  cyborgGlow: new THREE.MeshStandardMaterial({
    color: 0xff7a24,
    emissive: 0xff5200,
    emissiveIntensity: 2.5,
    metalness: 0.3,
    roughness: 0.18,
  }),
  cyborgArchonPlasma: new THREE.MeshStandardMaterial({
    color: 0xffa040,
    emissive: 0xff3c00,
    emissiveIntensity: 3.1,
    metalness: 0.25,
    roughness: 0.14,
  }),

  // --- TERRA UNION (Manusia Biasa — Cadet -> Captain -> Golden Legion Commander) ---
  terraCadetCloth: new THREE.MeshStandardMaterial({
    color: 0x3b4856,
    metalness: 0.08,
    roughness: 0.86,
    envMapIntensity: 0.4,
  }),
  terraCadetPants: new THREE.MeshStandardMaterial({
    color: 0x252c38,
    metalness: 0.06,
    roughness: 0.88,
    envMapIntensity: 0.35,
  }),
  terraJacket: new THREE.MeshStandardMaterial({
    color: 0x293d5c,
    metalness: 0.2,
    roughness: 0.68,
    envMapIntensity: 0.6,
  }),
  terraJacketTrim: new THREE.MeshStandardMaterial({
    color: 0x1c283d,
    metalness: 0.22,
    roughness: 0.72,
    envMapIntensity: 0.55,
  }),
  terraPants: new THREE.MeshStandardMaterial({
    color: 0x212938,
    metalness: 0.14,
    roughness: 0.8,
    envMapIntensity: 0.45,
  }),
  terraBrass: new THREE.MeshStandardMaterial({
    color: 0xdca94a,
    metalness: 0.82,
    roughness: 0.26,
    envMapIntensity: 0.9,
  }),
  terraLeather: new THREE.MeshStandardMaterial({
    color: 0x573b27,
    metalness: 0.12,
    roughness: 0.76,
    envMapIntensity: 0.48,
  }),
  terraPearlArmor: new THREE.MeshStandardMaterial({
    color: 0xe6edf7,
    metalness: 0.68,
    roughness: 0.24,
    envMapIntensity: 1.05,
  }),
  terraRoyalGold: new THREE.MeshStandardMaterial({
    color: 0xf7c948,
    metalness: 0.92,
    roughness: 0.18,
    envMapIntensity: 1.2,
  }),
  terraVisorGlow: new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 1.85,
    metalness: 0.4,
    roughness: 0.18,
  }),
  terraHoloCyan: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.3,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  }),

  // --- ASTRAL ORDER (Manusia Sihir — Novice -> Priest -> Celestial Archon) ---
  astralNoviceCloth: new THREE.MeshStandardMaterial({
    color: 0x262447,
    metalness: 0.08,
    roughness: 0.82,
    envMapIntensity: 0.4,
    side: THREE.DoubleSide,
  }),
  astralNoviceTrim: new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.35,
    roughness: 0.55,
    envMapIntensity: 0.5,
  }),
  astralRobe: new THREE.MeshStandardMaterial({
    color: 0x2f1e63,
    metalness: 0.24,
    roughness: 0.54,
    envMapIntensity: 0.7,
    side: THREE.DoubleSide,
  }),
  astralCape: new THREE.MeshStandardMaterial({
    color: 0x3e2680,
    metalness: 0.22,
    roughness: 0.58,
    envMapIntensity: 0.68,
    side: THREE.DoubleSide,
  }),
  astralArchonWhite: new THREE.MeshStandardMaterial({
    color: 0xede9fe,
    metalness: 0.38,
    roughness: 0.32,
    envMapIntensity: 0.95,
    side: THREE.DoubleSide,
  }),
  astralGold: new THREE.MeshStandardMaterial({
    color: 0xf0d27a,
    metalness: 0.88,
    roughness: 0.2,
    envMapIntensity: 1.05,
  }),
  astralCyanGlow: new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x22d3ee,
    emissiveIntensity: 2.4,
    metalness: 0.25,
    roughness: 0.14,
  }),
  astralMagentaGlow: new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xc026d3,
    emissiveIntensity: 2.05,
    metalness: 0.25,
    roughness: 0.16,
  }),
  astralWingEnergy: new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 2.1,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  }),
};

const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _tmpBox = new THREE.Box3();
const _tmpSize = new THREE.Vector3();

export function getRaceGlbUrl(faction: FactionId, variant: 'primary' | 'alt' = 'primary'): string {
  return RACE_GLB_ASSETS[faction][variant];
}

export async function preloadRaceGlb(
  faction: FactionId,
  variant: 'primary' | 'alt' = 'primary',
): Promise<void> {
  await loadCachedGltf(RACE_GLB_ASSETS[faction][variant]);
}

function loadCachedGltf(url: string): Promise<GLTF> {
  let pending = gltfCache.get(url);
  if (!pending) {
    THREE.Cache.enabled = true;
    pending = gltfLoader.loadAsync(url).catch((err) => {
      gltfCache.delete(url);
      throw err;
    });
    gltfCache.set(url, pending);
  }
  return pending;
}

function styleGlbMeshesForRace(clone: THREE.Object3D, faction: FactionId): void {
  clone.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    const name = mesh.name || '';
    const isHorns = /horn/i.test(name);
    const isHair = /hair/i.test(name);
    const isEyes = /eye/i.test(name);

    if (isHorns) {
      mesh.visible = false;
      return;
    }
    if (faction === 'iron' && isHair) {
      mesh.visible = false;
      return;
    }

    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;

    const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const clonedMats = srcMats.map((raw) => {
      const m = (raw as THREE.MeshStandardMaterial).clone();
      const matName = m.name || '';

      if (faction === 'iron') {
        if (isEyes || /eye/i.test(matName)) {
          m.color.setHex(0xff7a24);
          m.emissive.setHex(0xff4d00);
          m.emissiveIntensity = 2.5;
          m.roughness = 0.2;
        } else {
          // Strip green orc diffuse map so body is pure metallic cybernetic alloy
          m.map = null;
          m.color.setHex(0x47576e);
          m.metalness = 0.88;
          m.roughness = 0.26;
          m.emissive.setHex(0x1a0d05);
          m.emissiveIntensity = 0.28;
          m.envMapIntensity = 1.05;
          m.needsUpdate = true;
        }
      } else if (faction === 'terra') {
        if (isHair || /hair/i.test(matName)) {
          m.color.setHex(0x4d3423);
          m.roughness = 0.82;
          m.metalness = 0.04;
          m.envMapIntensity = 0.4;
        } else if (isEyes || /eye/i.test(matName)) {
          m.color.setHex(0x3b4d63);
          m.roughness = 0.25;
        } else {
          m.color.setHex(0xf6d8bf);
          m.roughness = 0.7;
          m.metalness = 0.04;
          m.envMapIntensity = 0.5;
        }
      } else {
        // Astral Order: Manusia Sihir
        if (isHair || /hair/i.test(matName)) {
          m.map = null;
          m.color.setHex(0xe4deff);
          m.emissive.setHex(0x5b21b6);
          m.emissiveIntensity = 0.34;
          m.roughness = 0.48;
          m.metalness = 0.18;
          m.needsUpdate = true;
        } else if (isEyes || /eye/i.test(matName)) {
          m.color.setHex(0x22d3ee);
          m.emissive.setHex(0x22d3ee);
          m.emissiveIntensity = 2.2;
          m.roughness = 0.16;
        } else {
          m.color.setHex(0xf3ebff);
          m.roughness = 0.62;
          m.metalness = 0.05;
          m.envMapIntensity = 0.55;
        }
      }
      return m;
    });

    mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
  });
}

function addPiece(
  slotList: THREE.Group[],
  bone: THREE.Object3D | undefined,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  rot?: [number, number, number],
  scale?: [number, number, number],
): THREE.Mesh | null {
  if (!bone) return null;
  let container = slotList.find((g) => g.parent === bone);
  if (!container) {
    container = new THREE.Group();
    bone.add(container);
    slotList.push(container);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  container.add(mesh);
  return mesh;
}

function clearArmorSlot(handle: GlbCharacterHandle, slot: ArmorSlot): void {
  const nodes = handle.armorSlotNodes[slot];
  for (const grp of nodes) {
    grp.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.geometry) {
        m.geometry.dispose();
      }
    });
    grp.parent?.remove(grp);
  }
  handle.armorSlotNodes[slot] = [];
  if (slot === 'upper') {
    handle.arcaneHaloOuter = undefined;
    handle.arcaneHaloInner = undefined;
  }
}

/**
 * Rebuilds the 3D bone-mounted armor meshes for all 5 slots (helm, upper, lower, gloves, boots)
 * according to each slot's equipped tier (1 = Lv.1 Rekrut, 2 = Lv.3 Intense, 3 = Lv.5 Archon Relic).
 */
export function applyGlbArmorVisuals(
  handle: GlbCharacterHandle,
  tiers: ArmorTierMap,
): void {
  handle.equippedTiers = { ...tiers };
  const b = handle.bones;
  const wScale = handle.isFemaleBody ? 0.86 : 1.0;

  (['helm', 'upper', 'lower', 'gloves', 'boots'] as ArmorSlot[]).forEach((slot) => {
    clearArmorSlot(handle, slot);
  });

  if (handle.faction === 'iron') {
    buildIronArmor(handle, b, wScale, tiers);
  } else if (handle.faction === 'terra') {
    buildTerraArmor(handle, b, wScale, tiers);
  } else {
    buildAstralArmor(handle, b, wScale, tiers);
  }
}

// ============================================================================
// 1. IRON DOMINION (ROBOT CYBORG): Tier 1 Rekrut -> Tier 2 Vanguard -> Tier 3 Archon Titan
// ============================================================================
function buildIronArmor(
  handle: GlbCharacterHandle,
  b: GlbCharacterHandle['bones'],
  wScale: number,
  t: ArmorTierMap,
): void {
  // --- HELM ---
  const helmNodes = handle.armorSlotNodes.helm;
  if (b.head) {
    if (t.helm === 1) {
      // Lv.1 Rekrut: Simple matte dark-iron cyber skullcap + slim dim-amber visor
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.122 * wScale, 0.13 * wScale, 0.19, 10),
        outfitMats.ironRecruitPlate,
        [0, 0.12, 0.005],
        undefined,
        [1.0, 1.0, 1.08],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.SphereGeometry(0.126 * wScale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        outfitMats.ironRecruitTrim,
        [0, 0.19, 0.005],
        undefined,
        [1.0, 0.68, 1.08],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.128 * wScale, 0.128 * wScale, 0.036, 12, 1, false, -Math.PI * 0.3, Math.PI * 0.6),
        outfitMats.ironRecruitOptic,
        [0, 0.135, 0.02],
      );
    } else if (t.helm === 2) {
      // Lv.3 Intense: Brushed titanium Vanguard helmet + glowing orange wrap visor + crest + antenna
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.126 * wScale, 0.136 * wScale, 0.21, 10),
        outfitMats.cyborgSteel,
        [0, 0.12, 0.005],
        undefined,
        [1.0, 1.0, 1.12],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.SphereGeometry(0.134 * wScale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        outfitMats.cyborgSteel,
        [0, 0.19, 0.005],
        undefined,
        [1.0, 0.72, 1.12],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.055, 0.07, 0.27),
        outfitMats.cyborgChrome,
        [0, 0.25, -0.005],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.134 * wScale, 0.134 * wScale, 0.056, 12, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
        outfitMats.cyborgGlow,
        [0, 0.135, 0.025],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.17 * wScale, 0.085, 0.16),
        outfitMats.cyborgDarkArmor,
        [0, 0.045, 0.075],
        [0.14, 0, 0],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.011, 0.014, 0.24, 6),
        outfitMats.cyborgChrome,
        [0.135 * wScale, 0.26, -0.03],
        [-0.22, 0, -0.14],
      );
    } else {
      // Lv.5 Archon Relic: Obsidian & Chrome Crowned Cyborg Commander Helmet + V-Crest Horns + Blazing Visor
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.132 * wScale, 0.144 * wScale, 0.22, 10),
        outfitMats.cyborgObsidian,
        [0, 0.125, 0.005],
        undefined,
        [1.04, 1.0, 1.15],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.SphereGeometry(0.142 * wScale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        outfitMats.cyborgChrome,
        [0, 0.2, 0.005],
        undefined,
        [1.04, 0.75, 1.15],
      );
      // Center chrome dorsal crest + blazing plasma strip
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.062, 0.1, 0.31),
        outfitMats.cyborgChrome,
        [0, 0.27, -0.01],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.024, 0.05, 0.28),
        outfitMats.cyborgArchonPlasma,
        [0, 0.32, -0.01],
      );
      // Swept V-Crest Cyber Commander Horns + Dual Antennae
      for (const side of [-1, 1]) {
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.BoxGeometry(0.032, 0.24, 0.05),
          outfitMats.cyborgChrome,
          [side * 0.12 * wScale, 0.28, 0.06],
          [-0.25, 0, -side * 0.45],
        );
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10),
          outfitMats.cyborgChrome,
          [side * 0.14 * wScale, 0.115, 0],
          [0, 0, Math.PI / 2],
        );
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.CylinderGeometry(0.025, 0.025, 0.072, 8),
          outfitMats.cyborgArchonPlasma,
          [side * 0.145 * wScale, 0.115, 0],
          [0, 0, Math.PI / 2],
        );
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.CylinderGeometry(0.01, 0.014, 0.28, 6),
          outfitMats.cyborgChrome,
          [side * 0.145 * wScale, 0.28, -0.04],
          [-0.28, 0, -side * 0.18],
        );
      }
      // Armored brow + blazing wrap-around plasma visor + mandible jaw
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.26 * wScale, 0.048, 0.17),
        outfitMats.cyborgChrome,
        [0, 0.19, 0.095],
        [0.18, 0, 0],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.142 * wScale, 0.142 * wScale, 0.066, 12, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
        outfitMats.cyborgArchonPlasma,
        [0, 0.135, 0.03],
      );
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.19 * wScale, 0.09, 0.17),
        outfitMats.cyborgObsidian,
        [0, 0.045, 0.08],
        [0.14, 0, 0],
      );
    }
  }

  // --- UPPER (Chest + Shoulders + Back Pack) ---
  const upperNodes = handle.armorSlotNodes.upper;
  const plateMat =
    t.upper === 1
      ? outfitMats.ironRecruitPlate
      : t.upper === 2
        ? outfitMats.cyborgSteel
        : outfitMats.cyborgObsidian;
  const trimMat =
    t.upper === 1
      ? outfitMats.ironRecruitTrim
      : t.upper === 2
        ? outfitMats.cyborgDarkArmor
        : outfitMats.cyborgChrome;

  if (b.spine_01) {
    addPiece(
      upperNodes,
      b.spine_01.bone,
      new THREE.CylinderGeometry(0.17 * wScale, 0.16 * wScale, 0.21, 8),
      outfitMats.cyborgDarkArmor,
      [0, 0.05, 0],
      undefined,
      [1.14, 1, 0.85],
    );
  }
  if (b.spine_02) {
    const chestW = t.upper === 1 ? 0.35 : t.upper === 2 ? 0.39 : 0.44;
    addPiece(
      upperNodes,
      b.spine_02.bone,
      new THREE.BoxGeometry(chestW * wScale, 0.33, t.upper === 3 ? 0.3 : 0.26),
      plateMat,
      [0, 0.11, 0.01],
    );
    if (t.upper >= 2) {
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.BoxGeometry(0.32 * wScale, 0.22, 0.08),
        trimMat,
        [0, 0.14, 0.14],
      );
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.TorusGeometry(t.upper === 3 ? 0.075 : 0.062, 0.015, 6, 14),
        outfitMats.cyborgChrome,
        [0, 0.15, 0.185],
      );
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.CylinderGeometry(t.upper === 3 ? 0.062 : 0.05, t.upper === 3 ? 0.062 : 0.05, 0.045, 12),
        t.upper === 3 ? outfitMats.cyborgArchonPlasma : outfitMats.cyborgGlow,
        [0, 0.15, 0.175],
        [Math.PI / 2, 0, 0],
      );
    }
    if (t.upper === 3) {
      // Glowing plasma chest rib vents
      for (const side of [-1, 1]) {
        addPiece(
          upperNodes,
          b.spine_02.bone,
          new THREE.BoxGeometry(0.08 * wScale, 0.025, 0.05),
          outfitMats.cyborgArchonPlasma,
          [side * 0.14 * wScale, 0.17, 0.165],
        );
        addPiece(
          upperNodes,
          b.spine_02.bone,
          new THREE.BoxGeometry(0.07 * wScale, 0.025, 0.05),
          outfitMats.cyborgArchonPlasma,
          [side * 0.13 * wScale, 0.11, 0.165],
        );
      }
    }
  }
  if (b.spine_03) {
    addPiece(
      upperNodes,
      b.spine_03.bone,
      new THREE.BoxGeometry((t.upper === 1 ? 0.37 : t.upper === 2 ? 0.42 : 0.47) * wScale, 0.15, 0.25),
      plateMat,
      [0, 0.08, 0],
    );
    if (t.upper >= 2) {
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.BoxGeometry(0.38 * wScale, 0.05, 0.27),
        outfitMats.cyborgChrome,
        [0, 0.16, -0.01],
      );
      // Twin Reactor Back Packs (Tier 2 standard, Tier 3 colossal winged plasma thrusters!)
      for (const side of [-1, 1]) {
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(t.upper === 3 ? 0.14 : 0.115, t.upper === 3 ? 0.34 : 0.26, t.upper === 3 ? 0.18 : 0.14),
          t.upper === 3 ? outfitMats.cyborgObsidian : outfitMats.cyborgDarkArmor,
          [side * (t.upper === 3 ? 0.14 : 0.115) * wScale, 0.05, -0.18],
        );
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.CylinderGeometry(0.036, 0.05, 0.09, 8),
          t.upper === 3 ? outfitMats.cyborgArchonPlasma : outfitMats.cyborgGlow,
          [side * (t.upper === 3 ? 0.14 : 0.115) * wScale, t.upper === 3 ? -0.14 : -0.1, -0.18],
        );
        if (t.upper === 3) {
          // Swept-back titanium & plasma stabilizer fins (super iconic max-level cyborg silhouette!)
          addPiece(
            upperNodes,
            b.spine_03.bone,
            new THREE.BoxGeometry(0.045, 0.56, 0.18),
            outfitMats.cyborgChrome,
            [side * 0.27 * wScale, 0.2, -0.24],
            [-0.25, side * 0.2, -side * 0.48],
          );
          addPiece(
            upperNodes,
            b.spine_03.bone,
            new THREE.BoxGeometry(0.025, 0.48, 0.055),
            outfitMats.cyborgArchonPlasma,
            [side * 0.29 * wScale, 0.22, -0.32],
            [-0.25, side * 0.2, -side * 0.48],
          );
        }
      }
    }
  }

  // Shoulders & Upper Arms
  for (const [idx, arm] of [b.upperarm_l, b.upperarm_r].entries()) {
    if (!arm) continue;
    const side = idx === 0 ? 1 : -1;
    if (t.upper === 1) {
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.CylinderGeometry(0.088 * wScale, 0.075 * wScale, 0.24, 8),
        outfitMats.ironRecruitPlate,
        [0, 0.1, 0],
      );
    } else if (t.upper === 2) {
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.22, 0.2, 0.23),
        outfitMats.cyborgSteel,
        [0, 0.05, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.232, 0.04, 0.242),
        outfitMats.cyborgGlow,
        [0, 0.04, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.CylinderGeometry(0.082 * wScale, 0.075 * wScale, 0.22, 8),
        outfitMats.cyborgDarkArmor,
        [0, 0.18, 0],
      );
    } else {
      // Tier 3 Colossal Layered Chrome & Plasma Pauldrons with upward energy pylon
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.28, 0.24, 0.28),
        outfitMats.cyborgObsidian,
        [0, 0.04, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.3, 0.06, 0.3),
        outfitMats.cyborgChrome,
        [0, -0.02, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.295, 0.045, 0.295),
        outfitMats.cyborgArchonPlasma,
        [0, 0.05, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.ConeGeometry(0.07, 0.26, 4),
        outfitMats.cyborgChrome,
        [0, -0.14, 0],
        [Math.PI, side * 0.2, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.CylinderGeometry(0.09 * wScale, 0.08 * wScale, 0.24, 8),
        outfitMats.cyborgSteel,
        [0, 0.19, 0],
      );
    }
  }

  // --- LOWER (Pelvis + Thighs) ---
  const lowerNodes = handle.armorSlotNodes.lower;
  if (b.pelvis) {
    addPiece(
      lowerNodes,
      b.pelvis.bone,
      new THREE.BoxGeometry((t.lower === 3 ? 0.41 : 0.36) * wScale, 0.17, 0.26),
      t.lower === 1 ? outfitMats.ironRecruitTrim : outfitMats.cyborgObsidian,
      [0, 0.01, 0],
    );
    if (t.lower >= 2) {
      addPiece(
        lowerNodes,
        b.pelvis.bone,
        new THREE.BoxGeometry(0.12, 0.095, 0.065),
        t.lower === 3 ? outfitMats.cyborgArchonPlasma : outfitMats.cyborgGlow,
        [0, 0.01, 0.125],
      );
    }
    if (t.lower === 3) {
      for (const side of [-1, 1]) {
        addPiece(
          lowerNodes,
          b.pelvis.bone,
          new THREE.BoxGeometry(0.08, 0.28, 0.24),
          outfitMats.cyborgChrome,
          [side * 0.22 * wScale, -0.08, 0],
          [0, 0, -side * 0.15],
        );
      }
    }
  }
  for (const thigh of [b.thigh_l, b.thigh_r]) {
    if (!thigh) continue;
    addPiece(
      lowerNodes,
      thigh.bone,
      new THREE.CylinderGeometry((t.lower === 3 ? 0.118 : 0.104) * wScale, 0.094 * wScale, 0.37, 8),
      t.lower === 1 ? outfitMats.ironRecruitPlate : t.lower === 2 ? outfitMats.cyborgDarkArmor : outfitMats.cyborgObsidian,
      [0, 0.21, 0],
    );
    if (t.lower === 3) {
      addPiece(
        lowerNodes,
        thigh.bone,
        new THREE.CylinderGeometry(0.122 * wScale, 0.122 * wScale, 0.055, 8),
        outfitMats.cyborgChrome,
        [0, 0.16, 0],
      );
    }
  }

  // --- GLOVES (Forearms) ---
  const gloveNodes = handle.armorSlotNodes.gloves;
  for (const forearm of [b.lowerarm_l, b.lowerarm_r]) {
    if (!forearm) continue;
    addPiece(
      gloveNodes,
      forearm.bone,
      new THREE.CylinderGeometry((t.gloves === 3 ? 0.088 : 0.076) * wScale, (t.gloves === 3 ? 0.096 : 0.084) * wScale, 0.24, 8),
      t.gloves === 1 ? outfitMats.ironRecruitTrim : t.gloves === 2 ? outfitMats.cyborgSteel : outfitMats.cyborgObsidian,
      [0, 0.14, 0],
    );
    if (t.gloves >= 2) {
      addPiece(
        gloveNodes,
        forearm.bone,
        new THREE.CylinderGeometry(0.096 * wScale, 0.096 * wScale, 0.045, 8),
        outfitMats.cyborgChrome,
        [0, 0.23, 0],
      );
    }
    if (t.gloves === 3) {
      addPiece(
        gloveNodes,
        forearm.bone,
        new THREE.BoxGeometry(0.04, 0.22, 0.04),
        outfitMats.cyborgArchonPlasma,
        [0, 0.14, 0.09 * wScale],
      );
    }
  }

  // --- BOOTS (Calves + Feet) ---
  const bootNodes = handle.armorSlotNodes.boots;
  for (const calf of [b.calf_l, b.calf_r]) {
    if (!calf) continue;
    addPiece(
      bootNodes,
      calf.bone,
      new THREE.CylinderGeometry((t.boots === 3 ? 0.106 : 0.095) * wScale, 0.088 * wScale, 0.42, 8),
      t.boots === 1 ? outfitMats.ironRecruitPlate : t.boots === 2 ? outfitMats.cyborgSteel : outfitMats.cyborgObsidian,
      [0, 0.24, 0],
    );
    addPiece(
      bootNodes,
      calf.bone,
      new THREE.BoxGeometry(0.14 * wScale, 0.095, 0.22),
      t.boots === 3 ? outfitMats.cyborgChrome : outfitMats.cyborgDarkArmor,
      [0, 0.44, -0.04],
    );
    if (t.boots >= 2) {
      addPiece(
        bootNodes,
        calf.bone,
        new THREE.BoxGeometry(0.042, 0.28, 0.042),
        t.boots === 3 ? outfitMats.cyborgArchonPlasma : outfitMats.cyborgGlow,
        [0, 0.22, -0.092 * wScale],
      );
    }
    if (t.boots === 3) {
      addPiece(
        bootNodes,
        calf.bone,
        new THREE.BoxGeometry(0.125 * wScale, 0.1, 0.06),
        outfitMats.cyborgChrome,
        [0, 0.04, -0.095 * wScale],
      );
    }
  }
}

// ============================================================================
// 2. TERRA UNION (MANUSIA BIASA): Tier 1 Cadet -> Tier 2 Captain -> Tier 3 Golden Legion
// ============================================================================
function buildTerraArmor(
  handle: GlbCharacterHandle,
  b: GlbCharacterHandle['bones'],
  wScale: number,
  t: ArmorTierMap,
): void {
  // --- HELM (Always covers elf ears so character reads 100% human!) ---
  const helmNodes = handle.armorSlotNodes.helm;
  if (b.head) {
    const earMat =
      t.helm === 1
        ? outfitMats.terraCadetPants
        : t.helm === 2
          ? outfitMats.terraBrass
          : outfitMats.terraRoyalGold;
    for (const side of [-1, 1]) {
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.056, 0.056, 0.052, 10),
        earMat,
        [side * 0.115 * wScale, 0.095, -0.005],
        [0, 0, Math.PI / 2],
      );
      if (t.helm >= 2) {
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8),
          t.helm === 3 ? outfitMats.terraHoloCyan : outfitMats.terraVisorGlow,
          [side * 0.118 * wScale, 0.095, -0.005],
          [0, 0, Math.PI / 2],
        );
      }
    }
    addPiece(
      helmNodes,
      b.head.bone,
      new THREE.TorusGeometry(0.12 * wScale, t.helm === 3 ? 0.02 : 0.015, 6, 16, Math.PI),
      t.helm === 3 ? outfitMats.terraRoyalGold : outfitMats.terraPants,
      [0, 0.11, -0.005],
    );
    if (t.helm === 3) {
      // Translucent Cyan Tactical Holo-Visor + Golden Commander Crest Wings!
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.CylinderGeometry(0.128 * wScale, 0.128 * wScale, 0.055, 14, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
        outfitMats.terraHoloCyan,
        [0, 0.125, 0.018],
      );
      for (const side of [-1, 1]) {
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.BoxGeometry(0.02, 0.12, 0.08),
          outfitMats.terraRoyalGold,
          [side * 0.13 * wScale, 0.17, -0.02],
          [-0.4, 0, -side * 0.3],
        );
      }
    }
  }

  // --- UPPER (Full-coverage torso from waist to collar + sleeves + Tier 2/3 Jetpack Wings!) ---
  const upperNodes = handle.armorSlotNodes.upper;
  const jacketMat =
    t.upper === 1
      ? outfitMats.terraCadetCloth
      : t.upper === 2
        ? outfitMats.terraJacket
        : outfitMats.terraPearlArmor;
  const yokeMat =
    t.upper === 1
      ? outfitMats.terraCadetPants
      : t.upper === 2
        ? outfitMats.terraJacketTrim
        : outfitMats.terraJacket;

  if (b.spine_01) {
    addPiece(
      upperNodes,
      b.spine_01.bone,
      new THREE.CylinderGeometry(0.18 * wScale, 0.165 * wScale, 0.24, 12),
      jacketMat,
      [0, 0.06, 0],
      undefined,
      [1.14, 1, 0.86],
    );
  }
  if (b.spine_02) {
    addPiece(
      upperNodes,
      b.spine_02.bone,
      new THREE.CylinderGeometry(0.215 * wScale, 0.18 * wScale, 0.28, 12),
      jacketMat,
      [0, 0.1, 0],
      undefined,
      [1.16, 1, 0.86],
    );
    if (t.upper === 2) {
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.BoxGeometry(0.24 * wScale, 0.16, 0.055),
        outfitMats.terraBrass,
        [0, 0.13, 0.155 * wScale],
      );
    } else if (t.upper === 3) {
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.BoxGeometry(0.29 * wScale, 0.2, 0.075),
        outfitMats.terraRoyalGold,
        [0, 0.135, 0.16 * wScale],
      );
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.OctahedronGeometry(0.048, 0),
        outfitMats.terraHoloCyan,
        [0, 0.145, 0.205 * wScale],
      );
    }
  }
  if (b.spine_03) {
    // Full upper torso coverage (zero bare shoulders/back at every tier!)
    addPiece(
      upperNodes,
      b.spine_03.bone,
      new THREE.CylinderGeometry(0.165 * wScale, 0.225 * wScale, 0.22, 12),
      jacketMat,
      [0, 0.07, 0],
      undefined,
      [1.22, 1, 0.86],
    );
    addPiece(
      upperNodes,
      b.spine_03.bone,
      new THREE.BoxGeometry(0.42 * wScale, 0.11, 0.22 * wScale),
      yokeMat,
      [0, 0.11, -0.005],
    );
    addPiece(
      upperNodes,
      b.spine_03.bone,
      new THREE.CylinderGeometry(
        (t.upper === 3 ? 0.145 : 0.11) * wScale,
        (t.upper === 3 ? 0.165 : 0.13) * wScale,
        t.upper === 3 ? 0.13 : 0.085,
        12,
      ),
      t.upper === 3 ? outfitMats.terraRoyalGold : outfitMats.terraCadetPants,
      [0, t.upper === 3 ? 0.205 : 0.19, 0],
    );

    if (t.upper === 2) {
      for (const side of [-1, 1]) {
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(0.11 * wScale, 0.026, 0.08),
          outfitMats.terraBrass,
          [side * 0.175 * wScale, 0.17, 0],
          [0, 0, -side * 0.15],
        );
      }
      // Tier 2 Brass Pilot Jetpack
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.BoxGeometry(0.22 * wScale, 0.25, 0.11),
        outfitMats.terraBrass,
        [0, 0.03, -0.175 * wScale],
      );
      for (const side of [-1, 1]) {
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.CylinderGeometry(0.036, 0.048, 0.25, 8),
          outfitMats.terraPants,
          [side * 0.075 * wScale, 0.01, -0.22 * wScale],
        );
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.CylinderGeometry(0.028, 0.034, 0.04, 8),
          outfitMats.terraVisorGlow,
          [side * 0.075 * wScale, -0.125, -0.22 * wScale],
        );
      }
    } else if (t.upper === 3) {
      // Tier 3 Golden Legion Commander Ion-Wing Flight Booster (classic Bellato Jet-Pack Wings!)
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.BoxGeometry(0.26 * wScale, 0.3, 0.14),
        outfitMats.terraRoyalGold,
        [0, 0.04, -0.185 * wScale],
      );
      for (const side of [-1, 1]) {
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.CylinderGeometry(0.045, 0.058, 0.3, 8),
          outfitMats.terraPearlArmor,
          [side * 0.09 * wScale, 0.02, -0.24 * wScale],
        );
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.CylinderGeometry(0.038, 0.044, 0.055, 8),
          outfitMats.terraHoloCyan,
          [side * 0.09 * wScale, -0.15, -0.24 * wScale],
        );
        // Sweeping Golden-Pearl & Cyan Thruster Wings!
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(0.46, 0.14, 0.035),
          outfitMats.terraRoyalGold,
          [side * 0.34 * wScale, 0.16, -0.24],
          [0.12, -side * 0.25, side * 0.38],
        );
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(0.42, 0.055, 0.045),
          outfitMats.terraHoloCyan,
          [side * 0.34 * wScale, 0.11, -0.25],
          [0.12, -side * 0.25, side * 0.38],
        );
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(0.32, 0.09, 0.03),
          outfitMats.terraPearlArmor,
          [side * 0.27 * wScale, -0.02, -0.23],
          [0.12, -side * 0.22, side * 0.22],
        );
      }
    }
  }

  for (const arm of [b.upperarm_l, b.upperarm_r]) {
    if (!arm) continue;
    addPiece(
      upperNodes,
      arm.bone,
      new THREE.SphereGeometry(0.095 * wScale, 10, 8),
      jacketMat,
      [0, 0.01, 0],
    );
    addPiece(
      upperNodes,
      arm.bone,
      new THREE.CylinderGeometry(0.088 * wScale, 0.075 * wScale, 0.29, 10),
      jacketMat,
      [0, 0.12, 0],
    );
    if (t.upper === 2) {
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.15 * wScale, 0.065, 0.16 * wScale),
        outfitMats.terraBrass,
        [0, 0.03, 0],
      );
    } else if (t.upper === 3) {
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.19 * wScale, 0.11, 0.2 * wScale),
        outfitMats.terraRoyalGold,
        [0, 0.02, 0],
      );
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.BoxGeometry(0.2 * wScale, 0.03, 0.21 * wScale),
        outfitMats.terraHoloCyan,
        [0, 0.055, 0],
      );
    }
  }

  // --- LOWER (Belt + Combat Trousers) ---
  const lowerNodes = handle.armorSlotNodes.lower;
  const pantMat =
    t.lower === 1
      ? outfitMats.terraCadetPants
      : t.lower === 2
        ? outfitMats.terraPants
        : outfitMats.terraJacket;
  if (b.pelvis) {
    addPiece(
      lowerNodes,
      b.pelvis.bone,
      new THREE.CylinderGeometry(0.18 * wScale, 0.185 * wScale, 0.22, 12),
      pantMat,
      [0, 0, 0],
      undefined,
      [1.14, 1, 0.88],
    );
    addPiece(
      lowerNodes,
      b.pelvis.bone,
      new THREE.CylinderGeometry(0.192 * wScale, 0.192 * wScale, 0.065, 12),
      t.lower === 3 ? outfitMats.terraRoyalGold : outfitMats.terraLeather,
      [0, 0.06, 0],
      undefined,
      [1.14, 1, 0.9],
    );
    if (t.lower >= 2) {
      addPiece(
        lowerNodes,
        b.pelvis.bone,
        new THREE.BoxGeometry(0.085, 0.072, 0.048),
        t.lower === 3 ? outfitMats.terraHoloCyan : outfitMats.terraBrass,
        [0, 0.06, 0.168 * wScale],
      );
    }
    if (t.lower === 3) {
      for (const side of [-1, 1]) {
        addPiece(
          lowerNodes,
          b.pelvis.bone,
          new THREE.BoxGeometry(0.06, 0.28, 0.22),
          outfitMats.terraPearlArmor,
          [side * 0.2 * wScale, -0.08, 0],
          [0, 0, -side * 0.14],
        );
      }
    }
  }
  for (const thigh of [b.thigh_l, b.thigh_r]) {
    if (!thigh) continue;
    addPiece(
      lowerNodes,
      thigh.bone,
      new THREE.CylinderGeometry(0.102 * wScale, 0.082 * wScale, 0.44, 10),
      pantMat,
      [0, 0.22, 0],
    );
    if (t.lower === 3) {
      addPiece(
        lowerNodes,
        thigh.bone,
        new THREE.CylinderGeometry(0.108 * wScale, 0.092 * wScale, 0.18, 10),
        outfitMats.terraRoyalGold,
        [0, 0.18, 0],
      );
    }
  }

  // --- GLOVES ---
  const gloveNodes = handle.armorSlotNodes.gloves;
  for (const forearm of [b.lowerarm_l, b.lowerarm_r]) {
    if (!forearm) continue;
    addPiece(
      gloveNodes,
      forearm.bone,
      new THREE.CylinderGeometry(0.066 * wScale, 0.06 * wScale, 0.24, 8),
      t.gloves === 3 ? outfitMats.terraPearlArmor : outfitMats.terraLeather,
      [0, 0.13, 0],
    );
    if (t.gloves >= 2) {
      addPiece(
        gloveNodes,
        forearm.bone,
        new THREE.CylinderGeometry(0.072 * wScale, 0.072 * wScale, 0.045, 8),
        t.gloves === 3 ? outfitMats.terraRoyalGold : outfitMats.terraBrass,
        [0, 0.22, 0],
      );
    }
    if (t.gloves === 3) {
      addPiece(
        gloveNodes,
        forearm.bone,
        new THREE.TorusGeometry(0.074 * wScale, 0.012, 6, 12),
        outfitMats.terraHoloCyan,
        [0, 0.15, 0],
        [Math.PI / 2, 0, 0],
      );
    }
  }

  // --- BOOTS (Full foot & calf coverage on ALL tiers!) ---
  const bootNodes = handle.armorSlotNodes.boots;
  for (const calf of [b.calf_l, b.calf_r]) {
    if (!calf) continue;
    addPiece(
      bootNodes,
      calf.bone,
      new THREE.CylinderGeometry(0.098 * wScale, 0.085 * wScale, 0.48, 10),
      t.boots === 3
        ? outfitMats.terraPearlArmor
        : t.boots === 2
          ? outfitMats.terraLeather
          : outfitMats.terraCadetPants,
      [0, 0.24, 0],
    );
    addPiece(
      bootNodes,
      calf.bone,
      new THREE.BoxGeometry(0.13 * wScale, 0.11, 0.23),
      t.boots === 3 ? outfitMats.terraRoyalGold : outfitMats.terraPants,
      [0, 0.45, -0.04],
    );
    if (t.boots >= 2) {
      addPiece(
        bootNodes,
        calf.bone,
        new THREE.CylinderGeometry(0.104 * wScale, 0.104 * wScale, 0.055, 10),
        t.boots === 3 ? outfitMats.terraRoyalGold : outfitMats.terraBrass,
        [0, 0.06, 0],
      );
    }
    if (t.boots === 3) {
      addPiece(
        bootNodes,
        calf.bone,
        new THREE.TorusGeometry(0.095 * wScale, 0.013, 6, 12),
        outfitMats.terraHoloCyan,
        [0, 0.34, 0],
        [Math.PI / 2, 0, 0],
      );
    }
  }
}

// ============================================================================
// 3. ASTRAL ORDER (MANUSIA SIHIR): Tier 1 Novice -> Tier 2 Priest -> Tier 3 Celestial Archon
// ============================================================================
function buildAstralArmor(
  handle: GlbCharacterHandle,
  b: GlbCharacterHandle['bones'],
  wScale: number,
  t: ArmorTierMap,
): void {
  // --- HELM (Always covers elf ears cleanly!) ---
  const helmNodes = handle.armorSlotNodes.helm;
  if (b.head) {
    // Temple covers concealing ear tips on all tiers
    for (const side of [-1, 1]) {
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.BoxGeometry(0.042, 0.11, 0.095),
        t.helm === 1 ? outfitMats.astralNoviceCloth : t.helm === 2 ? outfitMats.astralRobe : outfitMats.astralArchonWhite,
        [side * 0.112 * wScale, 0.085, -0.005],
        [0.12, 0, side * 0.1],
      );
      if (t.helm >= 2) {
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.OctahedronGeometry(t.helm === 3 ? 0.032 : 0.025, 0),
          outfitMats.astralGold,
          [side * 0.134 * wScale, 0.09, 0.015],
        );
      }
    }
    // Forehead band / diadem / Archon Crystal Crown
    addPiece(
      helmNodes,
      b.head.bone,
      new THREE.TorusGeometry(0.115 * wScale, t.helm === 3 ? 0.018 : 0.012, 6, 18),
      t.helm === 1 ? outfitMats.astralNoviceTrim : outfitMats.astralGold,
      [0, 0.145, 0.01],
      [Math.PI / 2 + 0.18, 0, 0],
    );
    if (t.helm >= 2) {
      addPiece(
        helmNodes,
        b.head.bone,
        new THREE.OctahedronGeometry(t.helm === 3 ? 0.046 : 0.035, 0),
        outfitMats.astralCyanGlow,
        [0, 0.16, 0.125 * wScale],
      );
    }
    if (t.helm === 3) {
      // Three floating Archon Crown Crystal Spires!
      for (const offset of [-0.08, 0, 0.08]) {
        addPiece(
          helmNodes,
          b.head.bone,
          new THREE.OctahedronGeometry(offset === 0 ? 0.042 : 0.028, 0),
          offset === 0 ? outfitMats.astralCyanGlow : outfitMats.astralMagentaGlow,
          [offset * wScale, offset === 0 ? 0.28 : 0.25, 0.06],
        );
      }
    }
  }

  // --- UPPER (Novice Tunic -> Priest Robe & Cape -> Celestial Archon Regalia + Wings + Double Halo!) ---
  const upperNodes = handle.armorSlotNodes.upper;
  const robeMat =
    t.upper === 1
      ? outfitMats.astralNoviceCloth
      : t.upper === 2
        ? outfitMats.astralRobe
        : outfitMats.astralArchonWhite;
  const trimRobeMat =
    t.upper === 1
      ? outfitMats.astralNoviceCloth
      : t.upper === 2
        ? outfitMats.astralRobe
        : outfitMats.astralRobe;

  if (b.spine_01) {
    addPiece(
      upperNodes,
      b.spine_01.bone,
      new THREE.CylinderGeometry(0.168 * wScale, 0.155 * wScale, 0.23, 12),
      trimRobeMat,
      [0, 0.06, 0],
      undefined,
      [1.1, 1, 0.86],
    );
  }
  if (b.spine_02) {
    addPiece(
      upperNodes,
      b.spine_02.bone,
      new THREE.CylinderGeometry(0.195 * wScale, 0.168 * wScale, 0.28, 12),
      robeMat,
      [0, 0.1, 0],
      undefined,
      [1.14, 1, 0.86],
    );
    if (t.upper >= 2) {
      addPiece(
        upperNodes,
        b.spine_02.bone,
        new THREE.OctahedronGeometry(t.upper === 3 ? 0.055 : 0.044, 0),
        outfitMats.astralCyanGlow,
        [0, 0.145, 0.155 * wScale],
      );
    }
  }
  if (b.spine_03) {
    // Full upper-torso mantle coverage on all tiers
    addPiece(
      upperNodes,
      b.spine_03.bone,
      new THREE.CylinderGeometry(0.155 * wScale, 0.23 * wScale, 0.22, 12),
      robeMat,
      [0, 0.07, 0],
      undefined,
      [1.24, 1, 0.88],
    );
    if (t.upper >= 2) {
      // Gold embroidered shoulder rim + high mystic sorcerer collar
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.TorusGeometry(0.21 * wScale, 0.022, 6, 18),
        outfitMats.astralGold,
        [0, 0.03, 0],
        [Math.PI / 2, 0, 0],
        [1.22, 0.88, 1],
      );
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.CylinderGeometry(
          (t.upper === 3 ? 0.24 : 0.2) * wScale,
          0.135 * wScale,
          t.upper === 3 ? 0.2 : 0.15,
          12,
          1,
          true,
          Math.PI * 0.62,
          Math.PI * 1.76,
        ),
        outfitMats.astralGold,
        [0, 0.21, -0.02],
      );
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.CylinderGeometry(
          (t.upper === 3 ? 0.228 : 0.188) * wScale,
          0.128 * wScale,
          t.upper === 3 ? 0.19 : 0.14,
          12,
          1,
          true,
          Math.PI * 0.64,
          Math.PI * 1.72,
        ),
        outfitMats.astralCape,
        [0, 0.205, -0.015],
      );

      // Sweeping Mage Cape
      addPiece(
        upperNodes,
        b.spine_03.bone,
        new THREE.ConeGeometry(
          (t.upper === 3 ? 0.52 : 0.44) * wScale,
          t.upper === 3 ? 1.15 : 1.0,
          10,
          1,
          true,
          Math.PI * 0.6,
          Math.PI * 0.8,
        ),
        outfitMats.astralCape,
        [0, -0.38, -0.14],
        [0.2, 0, 0],
      );
    }

    if (t.upper === 3) {
      // TIER 3 CELESTIAL ARCHON: Glowing Translucent Astral Energy Wings + Colossal Spinning Double Halo!
      for (const side of [-1, 1]) {
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(0.56, 0.16, 0.022),
          outfitMats.astralWingEnergy,
          [side * 0.42 * wScale, 0.24, -0.22],
          [0.18, -side * 0.28, side * 0.46],
        );
        addPiece(
          upperNodes,
          b.spine_03.bone,
          new THREE.BoxGeometry(0.44, 0.12, 0.02),
          outfitMats.astralMagentaGlow,
          [side * 0.35 * wScale, 0.04, -0.22],
          [0.16, -side * 0.24, side * 0.24],
        );
      }

      const haloContainer = new THREE.Group();
      haloContainer.position.set(0, 0.16, -0.36);
      b.spine_03.bone.add(haloContainer);
      upperNodes.push(haloContainer);

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.019, 6, 26),
        outfitMats.astralCyanGlow,
      );
      haloContainer.add(outerRing);

      const innerRing = new THREE.Group();
      const innerTorus = new THREE.Mesh(
        new THREE.TorusGeometry(0.27, 0.015, 6, 20),
        outfitMats.astralMagentaGlow,
      );
      innerRing.add(innerTorus);
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.04, 0),
          outfitMats.astralGold,
        );
        crystal.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0);
        innerRing.add(crystal);
      }
      haloContainer.add(innerRing);
      handle.arcaneHaloOuter = outerRing;
      handle.arcaneHaloInner = innerRing;
    }
  }

  for (const arm of [b.upperarm_l, b.upperarm_r]) {
    if (!arm) continue;
    addPiece(
      upperNodes,
      arm.bone,
      new THREE.SphereGeometry(0.088 * wScale, 10, 8),
      robeMat,
      [0, 0.01, 0],
    );
    addPiece(
      upperNodes,
      arm.bone,
      new THREE.CylinderGeometry(0.082 * wScale, 0.072 * wScale, 0.28, 10),
      robeMat,
      [0, 0.12, 0],
    );
    if (t.upper >= 2) {
      addPiece(
        upperNodes,
        arm.bone,
        new THREE.TorusGeometry(0.088 * wScale, 0.016, 6, 12),
        outfitMats.astralGold,
        [0, 0.03, 0],
        [Math.PI / 2, 0, 0],
      );
    }
  }

  // --- LOWER (Skirt / Tassets + Leggings) ---
  const lowerNodes = handle.armorSlotNodes.lower;
  if (b.pelvis) {
    addPiece(
      lowerNodes,
      b.pelvis.bone,
      new THREE.CylinderGeometry(
        0.175 * wScale,
        (t.lower === 3 ? 0.31 : t.lower === 2 ? 0.28 : 0.25) * wScale,
        t.lower === 1 ? 0.44 : 0.48,
        12,
        1,
        true,
      ),
      t.lower === 1 ? outfitMats.astralNoviceCloth : outfitMats.astralRobe,
      [0, -0.15, 0],
      undefined,
      [1.12, 1, 0.94],
    );
    addPiece(
      lowerNodes,
      b.pelvis.bone,
      new THREE.CylinderGeometry(0.185 * wScale, 0.185 * wScale, 0.06, 12),
      t.lower === 1 ? outfitMats.astralNoviceTrim : outfitMats.astralGold,
      [0, 0.05, 0],
      undefined,
      [1.12, 1, 0.88],
    );
    if (t.lower >= 2) {
      addPiece(
        lowerNodes,
        b.pelvis.bone,
        new THREE.TorusGeometry((t.lower === 3 ? 0.305 : 0.275) * wScale, 0.014, 6, 20),
        outfitMats.astralCyanGlow,
        [0, -0.34, 0],
        [Math.PI / 2, 0, 0],
      );
    }
    if (t.lower === 3) {
      addPiece(
        lowerNodes,
        b.pelvis.bone,
        new THREE.TorusGeometry(0.245 * wScale, 0.012, 6, 18),
        outfitMats.astralMagentaGlow,
        [0, -0.18, 0],
        [Math.PI / 2, 0, 0],
      );
    }
  }
  for (const thigh of [b.thigh_l, b.thigh_r]) {
    if (!thigh) continue;
    addPiece(
      lowerNodes,
      thigh.bone,
      new THREE.CylinderGeometry(0.088 * wScale, 0.074 * wScale, 0.42, 10),
      t.lower === 1 ? outfitMats.astralNoviceCloth : outfitMats.astralCape,
      [0, 0.21, 0],
    );
  }

  // --- GLOVES (Spellcaster Cuffs) ---
  const gloveNodes = handle.armorSlotNodes.gloves;
  for (const forearm of [b.lowerarm_l, b.lowerarm_r]) {
    if (!forearm) continue;
    addPiece(
      gloveNodes,
      forearm.bone,
      new THREE.CylinderGeometry(0.062 * wScale, 0.056 * wScale, 0.2, 8),
      t.gloves === 1
        ? outfitMats.astralNoviceCloth
        : t.gloves === 2
          ? outfitMats.astralGold
          : outfitMats.astralArchonWhite,
      [0, 0.15, 0],
    );
    if (t.gloves >= 2) {
      addPiece(
        gloveNodes,
        forearm.bone,
        new THREE.TorusGeometry(0.068 * wScale, 0.012, 6, 12),
        outfitMats.astralCyanGlow,
        [0, 0.21, 0],
        [Math.PI / 2, 0, 0],
      );
    }
    if (t.gloves === 3) {
      addPiece(
        gloveNodes,
        forearm.bone,
        new THREE.TorusGeometry(0.074 * wScale, 0.011, 6, 12),
        outfitMats.astralMagentaGlow,
        [0, 0.11, 0],
        [Math.PI / 2, 0, 0],
      );
    }
  }

  // --- BOOTS (Full enclosed feet & calves on ALL tiers!) ---
  const bootNodes = handle.armorSlotNodes.boots;
  for (const calf of [b.calf_l, b.calf_r]) {
    if (!calf) continue;
    addPiece(
      bootNodes,
      calf.bone,
      new THREE.CylinderGeometry(0.096 * wScale, 0.084 * wScale, 0.48, 10),
      t.boots === 1
        ? outfitMats.astralNoviceCloth
        : t.boots === 2
          ? outfitMats.astralRobe
          : outfitMats.astralArchonWhite,
      [0, 0.24, 0],
    );
    addPiece(
      bootNodes,
      calf.bone,
      new THREE.BoxGeometry(0.128 * wScale, 0.11, 0.23),
      t.boots === 3 ? outfitMats.astralGold : outfitMats.astralRobe,
      [0, 0.45, -0.04],
    );
    if (t.boots >= 2) {
      addPiece(
        bootNodes,
        calf.bone,
        new THREE.TorusGeometry(0.098 * wScale, 0.013, 6, 12),
        outfitMats.astralGold,
        [0, 0.06, 0],
        [Math.PI / 2, 0, 0],
      );
    }
    if (t.boots === 3) {
      addPiece(
        bootNodes,
        calf.bone,
        new THREE.TorusGeometry(0.094 * wScale, 0.013, 6, 12),
        outfitMats.astralCyanGlow,
        [0, 0.34, 0],
        [Math.PI / 2, 0, 0],
      );
    }
  }
}

/**
 * Loads (or clones from cache) a rigged GLB character with modular per-slot armor (Tier 1..3).
 */
export async function createGlbCharacterInstance(
  faction: FactionId,
  options?: {
    variant?: 'primary' | 'alt';
    scaleMultiplier?: number;
    isPlayer?: boolean;
    armorTiers?: ArmorTierMap;
  },
): Promise<GlbCharacterHandle> {
  const spec = RACE_GLB_ASSETS[faction];
  const url = spec[options?.variant ?? 'primary'];
  const isFemaleBody = /Female/i.test(url);
  const gltf = await loadCachedGltf(url);

  const clone = SkeletonUtils.clone(gltf.scene);
  clone.updateMatrixWorld(true);

  _tmpBox.setFromObject(clone);
  _tmpBox.getSize(_tmpSize);
  const rawHeight = _tmpSize.y > 0.25 && _tmpSize.y < 10 ? _tmpSize.y : 1.82;
  const desiredHeight = spec.targetHeight * (options?.scaleMultiplier ?? 1);
  const modelScale = desiredHeight / rawHeight;

  clone.scale.setScalar(modelScale);
  clone.updateMatrixWorld(true);
  _tmpBox.setFromObject(clone);
  clone.position.y -= _tmpBox.min.y;

  styleGlbMeshesForRace(clone, faction);

  const group = new THREE.Group();
  group.add(clone);

  const ringMat = new THREE.MeshBasicMaterial({
    color: spec.accentHex,
    transparent: true,
    opacity: options?.isPlayer ? 0.55 : 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const factionRing = new THREE.Mesh(
    new THREE.RingGeometry(options?.isPlayer ? 0.62 : 0.48, options?.isPlayer ? 0.76 : 0.58, 24),
    ringMat,
  );
  factionRing.rotation.x = -Math.PI / 2;
  factionRing.position.y = 0.04;
  group.add(factionRing);

  const findBone = (name: string): BoneRestEntry | undefined => {
    const bone = clone.getObjectByName(name);
    if (!bone) return undefined;
    return { bone, restQuat: bone.quaternion.clone() };
  };

  const bones: GlbCharacterHandle['bones'] = {
    pelvis: findBone('pelvis'),
    spine_01: findBone('spine_01'),
    spine_02: findBone('spine_02'),
    spine_03: findBone('spine_03'),
    head: findBone('Head'),
    upperarm_l: findBone('upperarm_l'),
    lowerarm_l: findBone('lowerarm_l'),
    upperarm_r: findBone('upperarm_r'),
    lowerarm_r: findBone('lowerarm_r'),
    hand_r: findBone('hand_r'),
    thigh_l: findBone('thigh_l'),
    calf_l: findBone('calf_l'),
    thigh_r: findBone('thigh_r'),
    calf_r: findBone('calf_r'),
  };

  const weaponAnchor = new THREE.Group();
  weaponAnchor.scale.setScalar(0.84 / modelScale);
  weaponAnchor.position.set(0.0, 0.08, 0.03);
  weaponAnchor.rotation.set(-0.34, 0.08, 0);
  if (bones.hand_r) {
    bones.hand_r.bone.add(weaponAnchor);
  } else {
    weaponAnchor.position.set(-0.48, desiredHeight * 0.56, 0.28);
    weaponAnchor.scale.setScalar(0.95);
    group.add(weaponAnchor);
  }

  const backAnchor = new THREE.Group();
  backAnchor.scale.setScalar(1 / modelScale);
  backAnchor.position.set(0, 0.05, -0.18);
  if (bones.spine_03) {
    bones.spine_03.bone.add(backAnchor);
  } else {
    backAnchor.position.set(0, desiredHeight * 0.72, -0.25);
    backAnchor.scale.setScalar(1);
    group.add(backAnchor);
  }

  const initialTiers: ArmorTierMap = options?.armorTiers ?? {
    helm: 1,
    upper: 1,
    lower: 1,
    gloves: 1,
    boots: 1,
  };

  const handle: GlbCharacterHandle = {
    faction,
    url,
    isFemaleBody,
    group,
    model: clone,
    modelScale,
    baseModelY: clone.position.y,
    weaponAnchor,
    backAnchor,
    armorSlotNodes: { helm: [], upper: [], lower: [], gloves: [], boots: [] },
    equippedTiers: { ...initialTiers },
    bones,
    pose: { moveBlend: 0, attackBlend: 0, siegeBlend: 0 },
  };

  applyGlbArmorVisuals(handle, initialTiers);
  animateGlbCharacter(handle, 0.016, false, 0, false, false, 0);

  return handle;
}

function applyBoneOffset(
  entry: BoneRestEntry | undefined,
  rx: number,
  ry: number,
  rz: number,
  order: THREE.EulerOrder = 'XYZ',
): void {
  if (!entry) return;
  _tmpEuler.set(rx, ry, rz, order);
  _tmpQuat.setFromEuler(_tmpEuler);
  entry.bone.quaternion.copy(entry.restQuat).multiply(_tmpQuat);
}

export function animateGlbCharacter(
  handle: GlbCharacterHandle,
  dt: number,
  isMoving: boolean,
  walkPhase: number,
  isAttacking: boolean,
  siegeMode: boolean,
  time: number,
): void {
  const safeDt = Math.min(0.08, Math.max(0.001, dt));
  handle.pose.moveBlend = THREE.MathUtils.damp(handle.pose.moveBlend, isMoving ? 1 : 0, 11, safeDt);
  handle.pose.attackBlend = THREE.MathUtils.damp(
    handle.pose.attackBlend,
    isAttacking ? 1 : 0,
    18,
    safeDt,
  );
  handle.pose.siegeBlend = THREE.MathUtils.damp(
    handle.pose.siegeBlend,
    siegeMode ? 1 : 0,
    10,
    safeDt,
  );

  const m = handle.pose.moveBlend;
  const atk = handle.pose.attackBlend;
  const siege = handle.pose.siegeBlend;

  const stride = Math.sin(walkPhase);
  const strideCos = Math.cos(walkPhase);
  const breathe = Math.sin(time * 2.4);

  const leftLegForward = stride * 0.68 * m - siege * 0.24;
  const rightLegForward = -stride * 0.68 * m + siege * 0.16;
  const leftKneeBend = (Math.max(0, -strideCos) * 0.85 + 0.08) * m + siege * 0.35;
  const rightKneeBend = (Math.max(0, strideCos) * 0.85 + 0.08) * m + siege * 0.28;

  applyBoneOffset(handle.bones.thigh_l, -leftLegForward, 0, 0.05);
  applyBoneOffset(handle.bones.calf_l, leftKneeBend, 0, 0);
  applyBoneOffset(handle.bones.thigh_r, -rightLegForward, 0, -0.05);
  applyBoneOffset(handle.bones.calf_r, rightKneeBend, 0, 0);

  const bounce = Math.abs(stride) * 0.06 * m;
  handle.model.position.y = handle.baseModelY + bounce - siege * 0.09;

  const spineLean = 0.05 + m * 0.14 + siege * 0.12 + atk * 0.1;
  const spineTwist = -stride * 0.08 * m + atk * 0.26;
  applyBoneOffset(handle.bones.spine_01, spineLean * 0.5 + breathe * 0.018, spineTwist * 0.5, 0);
  applyBoneOffset(handle.bones.spine_02, spineLean * 0.5 + breathe * 0.02, spineTwist * 0.5, 0);
  applyBoneOffset(handle.bones.head, -spineLean * 0.55 + breathe * 0.015, -spineTwist * 0.65, 0);

  const leftArmDown = -1.26 + breathe * 0.025 + siege * 0.16;
  const leftArmForward = 0.24 - stride * 0.52 * m - atk * 0.22 + siege * 0.35;
  applyBoneOffset(handle.bones.upperarm_l, leftArmForward, 0, leftArmDown, 'ZXY');
  applyBoneOffset(handle.bones.lowerarm_l, 0.52 + m * 0.22 + siege * 0.35, 0, 0);

  const rightArmDown = 1.22 - breathe * 0.025 - atk * 0.34 - siege * 0.22;
  const rightArmForward = 0.38 + stride * 0.45 * m + atk * 0.95 + siege * 0.55;
  applyBoneOffset(handle.bones.upperarm_r, rightArmForward, 0, rightArmDown, 'ZXY');
  applyBoneOffset(handle.bones.lowerarm_r, 0.6 + m * 0.14 - atk * 0.22 + siege * 0.25, 0, 0);

  if (handle.arcaneHaloOuter) {
    handle.arcaneHaloOuter.rotation.z = time * 1.15;
  }
  if (handle.arcaneHaloInner) {
    handle.arcaneHaloInner.rotation.z = -time * 1.65;
  }
}
