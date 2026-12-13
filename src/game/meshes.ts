import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import {
  BASE_POSITIONS,
  getRegionAt,
  groundHeightAt,
  roadFactorAt,
  WORLD_PLAYABLE_RADIUS,
  WORLD_TERRAIN_SIZE,
} from './rules';
import type { FactionId, MutantArchetype, NpcRole, WeaponType } from './types';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount?: THREE.Group;
  weaponGlowMat: THREE.MeshStandardMaterial;
  siegeCannonGroup?: THREE.Group;
  flashMaterials: THREE.MeshStandardMaterial[];
}

export interface BattleMechRig {
  root: THREE.Group;
  torso: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  gatlingBarrel: THREE.Mesh;
}

export interface MutantRig {
  root: THREE.Group;
  body: THREE.Group;
  limbs: THREE.Group[];
  telegraphRing: THREE.Mesh;
  flashMat: THREE.MeshStandardMaterial;
}

export interface BaseAnimatedParts {
  turrets: Array<{ head: THREE.Group; faction: FactionId; worldPos: THREE.Vector3 }>;
  gears: THREE.Mesh[];
  floatingCrystals: Array<{ mesh: THREE.Object3D; baseY: number; phase: number }>;
  skyGroup?: THREE.Group;
}

function addContactShadow(parent: THREE.Object3D, mats: MaterialLibrary, radius: number): void {
  const geo = new THREE.CircleGeometry(radius, 18);
  geo.rotateX(-Math.PI / 2);
  const disc = new THREE.Mesh(geo, mats.contactShadowMat);
  disc.position.y = 0.03;
  parent.add(disc);
}

/**
 * Procedural sci-fi twilight sky: starfield + giant alien ringed planet + orbital moon
 * Visible whenever the player tilts the RF-Online camera toward the horizon!
 */
export function createSciFiSky(scene: THREE.Scene): THREE.Group {
  const skyGroup = new THREE.Group();

  // Starfield dome (non-fogged)
  const starCount = 480;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const tmpC = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = 0.14 + rand() * (Math.PI * 0.44);
    const r = 210 + rand() * 35;
    starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    starPos[i * 3 + 1] = Math.sin(phi) * r;
    starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    const hue = i % 4 === 0 ? 0.54 : i % 5 === 0 ? 0.8 : 0.6;
    tmpC.setHSL(hue, 0.55, 0.72 + rand() * 0.25);
    starCol[i * 3] = tmpC.r;
    starCol[i * 3 + 1] = tmpC.g;
    starCol[i * 3 + 2] = tmpC.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.5,
    vertexColors: true,
    fog: false,
    transparent: true,
    opacity: 0.88,
  });
  skyGroup.add(new THREE.Points(starGeo, starMat));

  // Giant ringed gas planet hanging above Planet Aetheris horizon (classic RF Online Novus sky vibe)
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-72, 64, -145);
  const planetMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(22, 2),
    new THREE.MeshBasicMaterial({
      color: 0x2c3c6b,
      fog: false,
    }),
  );
  const planetRim = new THREE.Mesh(
    new THREE.IcosahedronGeometry(22.4, 2),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      fog: false,
    }),
  );
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(28, 44, 48),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
      fog: false,
      depthWrite: false,
    }),
  );
  ringMesh.rotation.x = Math.PI * 0.41;
  ringMesh.rotation.y = 0.25;
  planetGroup.add(planetMesh, planetRim, ringMesh);
  skyGroup.add(planetGroup);

  // Secondary violet-amber orbital moon on opposite skyline
  const moonMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(9.5, 1),
    new THREE.MeshBasicMaterial({
      color: 0xd97757,
      fog: false,
    }),
  );
  moonMesh.position.set(110, 52, 125);
  skyGroup.add(moonMesh);

  scene.add(skyGroup);
  return skyGroup;
}

/**
 * Low-poly faceted sci-fi alien terrain for Planet Aetheris with glowing Crag Basin mineral seams.
 */
export function createTerrainMesh(mats: MaterialLibrary): THREE.Mesh {
  const segs = 124;
  const geo = new THREE.PlaneGeometry(WORLD_TERRAIN_SIZE, WORLD_TERRAIN_SIZE, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const r = Math.hypot(x, z);
    const region = getRegionAt(x, z);
    const road = roadFactorAt(x, z);

    if (r > WORLD_PLAYABLE_RADIUS - 4) {
      col.setRGB(0.05, 0.065, 0.115);
      if (y > 10) col.lerp(new THREE.Color(0x1e2c4a), Math.min(1, (y - 10) / 14));
    } else if (region === 'crag_basin') {
      const vein = Math.max(0, Math.sin(x * 0.28) * Math.cos(z * 0.28));
      col.setRGB(0.06 + vein * 0.035, 0.08 + vein * 0.055, 0.145 + vein * 0.075);
      if (r < 12) col.lerp(new THREE.Color(0x132645), 1 - r / 12);
    } else if (region === 'iron_bastion') {
      col.setRGB(0.085, 0.105, 0.155);
    } else if (region === 'terra_citadel') {
      col.setRGB(0.115, 0.105, 0.11);
    } else if (region === 'astral_sanctuary') {
      col.setRGB(0.085, 0.078, 0.175);
    } else {
      const patch = 0.5 + 0.5 * Math.sin(x * 0.08) * Math.cos(z * 0.08);
      col.setRGB(0.058 + patch * 0.03, 0.082 + patch * 0.038, 0.132 + patch * 0.042);
    }

    // Crisp metallic-slate sci-fi highway corridor
    if (road > 0 && r < WORLD_PLAYABLE_RADIUS - 12) {
      col.lerp(new THREE.Color(0x212c42), road * 0.84);
    }

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.14,
    flatShading: true,
    bumpMap: mats.stoneBump,
    bumpScale: 0.06,
  });

  const mesh = new THREE.Mesh(geo, terrainMat);
  mesh.receiveShadow = true;
  mesh.name = 'planet_aetheris_terrain';
  return mesh;
}

/**
 * Helper to create a futuristic turbine/gear ring geometry using ExtrudeGeometry.
 */
function createGearGeometry(outerR: number, innerR: number, teeth: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.68;
    const rLow = outerR * 0.84;
    if (i === 0) shape.moveTo(Math.cos(a0) * rLow, Math.sin(a0) * rLow);
    else shape.lineTo(Math.cos(a0) * rLow, Math.sin(a0) * rLow);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * rLow, Math.sin(a3) * rLow);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Adds futuristic illuminated road relay beacons along the 3 highways into Crag Basin.
 */
function addRoadEnergyPylons(scene: THREE.Scene, mats: MaterialLibrary): void {
  const configs: Array<{ faction: FactionId; accent: THREE.Material }> = [
    { faction: 'iron', accent: mats.ironAccent },
    { faction: 'terra', accent: mats.terraAccent },
    { faction: 'astral', accent: mats.astralCyanCrystal },
  ];

  for (const cfg of configs) {
    const base = BASE_POSITIONS[cfg.faction];
    const len = Math.hypot(base.x, base.z);
    const nx = -base.z / len;
    const nz = base.x / len;

    for (const frac of [0.42, 0.64]) {
      for (const side of [-1, 1]) {
        const px = base.x * frac + nx * side * 4.8;
        const pz = base.z * frac + nz * side * 4.8;
        const py = groundHeightAt(px, pz);

        const pylon = new THREE.Group();
        pylon.position.set(px, py, pz);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 3.6, 6), mats.ironArmorDark);
        post.position.y = 1.8;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.7), mats.ironSteel);
        fin.position.set(0, 2.9, 0);
        const emitter = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), cfg.accent);
        emitter.position.y = 3.9;
        pylon.add(post, fin, emitter);
        scene.add(pylon);
      }
    }
  }
}

/**
 * Builds futuristic RF-Online styled Faction Bases (Iron Bastion, Terra Citadel, Astral Sanctuary)
 * + Crag Basin Orbital Mining Altar + Sky Beacon columns.
 */
export function createWorldLandmarks(
  scene: THREE.Scene,
  mats: MaterialLibrary,
): { animated: BaseAnimatedParts; altarBeaconMat: THREE.MeshStandardMaterial; altarRing: THREE.Mesh } {
  const skyGroup = createSciFiSky(scene);
  addRoadEnergyPylons(scene, mats);

  const animated: BaseAnimatedParts = {
    turrets: [],
    gears: [],
    floatingCrystals: [],
    skyGroup,
  };

  // --- 1. NORTH-WEST BASE: IRON BASTION (Accretia Cyber-Fortress) ---
  const ironPos = BASE_POSITIONS.iron;
  const ironY = groundHeightAt(ironPos.x, ironPos.z);
  const ironGroup = new THREE.Group();
  ironGroup.position.set(ironPos.x, ironY, ironPos.z);

  const ironDeck = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 16.8, 0.55, 8), mats.terraDeck);
  ironDeck.position.y = 0.22;
  ironDeck.receiveShadow = true;
  ironGroup.add(ironDeck);

  // Towering angled Accretia-style Command Spire positioned on North flank so spawn camera corridor stays 100% open
  const spireX = -1.2;
  const spireZ = -10.4;
  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 4.4, 9.5, 6), mats.ironSteel);
  spireBase.position.set(spireX, 4.75, spireZ);
  spireBase.castShadow = true;
  spireBase.receiveShadow = true;
  ironGroup.add(spireBase);

  const spireFins = 4;
  for (let i = 0; i < spireFins; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 13, 2.4), mats.ironArmorDark);
    fin.position.set(spireX + Math.cos(a) * 3.2, 6.8, spireZ + Math.sin(a) * 3.2);
    fin.rotation.y = -a;
    fin.rotation.z = 0.12;
    ironGroup.add(fin);
  }

  const spireUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.4, 11, 6), mats.ironArmorDark);
  spireUpper.position.set(spireX, 14.5, spireZ);
  spireUpper.castShadow = true;
  ironGroup.add(spireUpper);

  const ironHoloRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.14, 8, 24), mats.ironAccent);
  ironHoloRing.rotation.x = Math.PI * 0.42;
  ironHoloRing.position.set(spireX, 16.5, spireZ);
  ironGroup.add(ironHoloRing);
  animated.floatingCrystals.push({ mesh: ironHoloRing, baseY: 16.5, phase: 0.4 });

  const ironSkyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.55, 36, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ironSkyBeam.position.set(spireX, 28, spireZ);
  ironGroup.add(ironSkyBeam);

  // Sloped armored cyber-bastion perimeter walls with glowing energy slits
  const wallAngles = [Math.PI * 0.68, Math.PI * 0.96, Math.PI * 1.24, Math.PI * 1.52, Math.PI * 1.8];
  for (const ang of wallAngles) {
    const wallGrp = new THREE.Group();
    wallGrp.position.set(Math.cos(ang) * 13.6, 0, Math.sin(ang) * 13.6);
    wallGrp.rotation.y = -ang + Math.PI / 2;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.4, 1.35), mats.ironSteel);
    wall.position.y = 1.7;
    wall.rotation.x = -0.14;
    wall.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 1.48), mats.ironAccent);
    strip.position.y = 2.6;
    wallGrp.add(wall, strip);
    ironGroup.add(wallGrp);
  }

  // Sci-Fi Energy Gateway Arch facing Crag Basin + Sleek Automated Dual-Railgun Defense Turrets
  const ironPylonOffsets = [
    [10.2, 1.8],
    [2.2, 10.6],
  ];
  for (const [px, pz] of ironPylonOffsets) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 7.6, 6), mats.ironSteel);
    pylon.position.set(px, 3.8, pz);
    pylon.castShadow = true;
    ironGroup.add(pylon);

    const neonBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.2, 0.32), mats.ironAccent);
    neonBar.position.set(px, 4.1, pz);
    ironGroup.add(neonBar);

    // Automated Dual-Railgun Defense Turret outside gateway
    const txOff = px + (px > pz ? 3.8 : 0.6);
    const tzOff = pz + (pz > px ? 3.8 : 0.6);
    const turretPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 2.4, 6), mats.ironArmorDark);
    turretPedestal.position.set(txOff, 1.2, tzOff);
    ironGroup.add(turretPedestal);

    const turretHead = new THREE.Group();
    turretHead.position.set(txOff, 2.75, tzOff);
    const housing = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mats.ironSteel);
    housing.scale.set(1.05, 0.72, 1.35);
    turretHead.add(housing);
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.6, 6), mats.ironChrome);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.42, 0.06, 1.45);
    turretHead.add(barrelL);
    const barrelR = barrelL.clone();
    barrelR.position.x = 0.42;
    turretHead.add(barrelR);
    const railGlow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.45), mats.ironAccent);
    railGlow.position.set(0, 0.38, 0.85);
    turretHead.add(railGlow);

    ironGroup.add(turretHead);
    animated.turrets.push({
      head: turretHead,
      faction: 'iron',
      worldPos: new THREE.Vector3(ironPos.x + txOff, ironY + 2.75, ironPos.z + tzOff),
    });
  }
  scene.add(ironGroup);

  // --- 2. NORTH-EAST BASE: TERRA CITADEL (Bellato High-Tech Engineering Outpost) ---
  const terraPos = BASE_POSITIONS.terra;
  const terraY = groundHeightAt(terraPos.x, terraPos.z);
  const terraGroup = new THREE.Group();
  terraGroup.position.set(terraPos.x, terraY, terraPos.z);

  const terraDeck = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 16.8, 0.55, 10), mats.terraDeck);
  terraDeck.position.y = 0.22;
  terraDeck.receiveShadow = true;
  terraGroup.add(terraDeck);

  // Futuristic Geodesic Tech Command Dome + Twin Plasma-Turbine Towers (positioned on North flank for clear camera corridor)
  const domeX = 1.6;
  const domeZ = -9.6;
  const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.5, 3.6, 8), mats.terraTitanium);
  domeBase.position.set(domeX, 1.8, domeZ);
  domeBase.castShadow = true;
  terraGroup.add(domeBase);

  const domeTop = new THREE.Mesh(
    new THREE.SphereGeometry(4.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mats.terraAlloy,
  );
  domeTop.position.set(domeX, 3.6, domeZ);
  domeTop.castShadow = true;
  terraGroup.add(domeTop);

  const domeHoloRing = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.15, 8, 28), mats.terraAccent);
  domeHoloRing.rotation.x = Math.PI / 2;
  domeHoloRing.position.set(domeX, 3.9, domeZ);
  terraGroup.add(domeHoloRing);

  // Twin futuristic plasma-reactor spires behind the dome
  for (const offset of [-3.0, 3.0]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.25, 15.5, 8), mats.terraTitanium);
    tower.position.set(domeX + offset, 7.75, domeZ - 3.6);
    tower.castShadow = true;
    terraGroup.add(tower);

    for (const ringY of [5.5, 9.5, 13.5]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.14, 6, 16), mats.terraAccent);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(domeX + offset, ringY, domeZ - 3.6);
      terraGroup.add(coil);
    }
  }

  const terraSkyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.55, 34, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  terraSkyBeam.position.set(domeX, 24, domeZ);
  terraGroup.add(terraSkyBeam);

  // 3 Interlocking Rotating Futuristic Turbine Gears mounted on citadel reactor
  const gearGeoLarge = createGearGeometry(3.0, 1.1, 12, 0.42);
  const gearGeoSmall = createGearGeometry(1.85, 0.68, 8, 0.42);

  const gear1 = new THREE.Mesh(gearGeoLarge, mats.terraAlloy);
  gear1.position.set(domeX, 5.2, domeZ + 5.1);
  gear1.castShadow = true;
  terraGroup.add(gear1);
  animated.gears.push(gear1);

  const gear2 = new THREE.Mesh(gearGeoSmall, mats.ironChrome);
  gear2.position.set(domeX - 3.9, 3.2, domeZ + 5.2);
  gear2.castShadow = true;
  terraGroup.add(gear2);
  animated.gears.push(gear2);

  const gear3 = new THREE.Mesh(gearGeoSmall, mats.terraAlloy);
  gear3.position.set(domeX + 4.3, 6.4, domeZ + 3.6);
  gear3.rotation.y = Math.PI / 2;
  terraGroup.add(gear3);
  animated.gears.push(gear3);

  // Mech Hangar Gateway Pylons facing SW toward Crag Basin
  const terraPylons = [
    [-9.8, 2.0],
    [-2.2, 10.6],
  ];
  for (const [px, pz] of terraPylons) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 7.2, 6), mats.terraTitanium);
    col.position.set(px, 3.6, pz);
    col.castShadow = true;
    terraGroup.add(col);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), mats.terraAccent);
    beacon.position.set(px, 7.6, pz);
    terraGroup.add(beacon);
    animated.floatingCrystals.push({ mesh: beacon, baseY: 7.6, phase: px });
  }
  scene.add(terraGroup);

  // --- 3. SOUTH BASE: ASTRAL SANCTUARY (Cora Techno-Arcane Spire) ---
  const astralPos = BASE_POSITIONS.astral;
  const astralY = groundHeightAt(astralPos.x, astralPos.z);
  const astralGroup = new THREE.Group();
  astralGroup.position.set(astralPos.x, astralY, astralPos.z);

  const astralDais = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 17, 0.6, 12), mats.astralObsidian);
  astralDais.position.y = 0.25;
  astralDais.receiveShadow = true;
  astralGroup.add(astralDais);

  const runePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(19, 19),
    new THREE.MeshBasicMaterial({
      map: mats.runeTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  runePlane.rotation.x = -Math.PI / 2;
  runePlane.position.y = 0.62;
  astralGroup.add(runePlane);

  // Towering Floating Split Cyber-Crystal Monolith (22m) offset to SE flank so rear spawn camera never clips
  const mainSpire = new THREE.Group();
  mainSpire.position.set(7.6, 10.8, 6.2);
  const spireCrystalA = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), mats.astralCyanCrystal);
  spireCrystalA.scale.set(0.85, 2.8, 0.85);
  mainSpire.add(spireCrystalA);
  const spireHalo1 = new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.15, 8, 28), mats.astralMagentaCrystal);
  spireHalo1.rotation.x = Math.PI * 0.35;
  const spireHalo2 = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.11, 8, 28), mats.astralCyanCrystal);
  spireHalo2.rotation.x = -Math.PI * 0.28;
  mainSpire.add(spireHalo1, spireHalo2);
  astralGroup.add(mainSpire);
  animated.floatingCrystals.push({ mesh: mainSpire, baseY: 10.8, phase: 0 });

  const astralSkyBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.7, 36, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  astralSkyBeam.position.set(7.6, 26, 6.2);
  astralGroup.add(astralSkyBeam);

  // 4 floating peripheral crystal-alloy obelisks
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.5, 2.4, 6), mats.astralObsidian);
    ped.position.set(Math.cos(ang) * 11.8, 1.2, Math.sin(ang) * 11.8);
    ped.castShadow = true;
    astralGroup.add(ped);

    const obelisk = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.25, 0),
      i % 2 === 0 ? mats.astralCyanCrystal : mats.astralMagentaCrystal,
    );
    obelisk.scale.set(0.75, 2.5, 0.75);
    obelisk.position.set(Math.cos(ang) * 11.8, 5.8, Math.sin(ang) * 11.8);
    astralGroup.add(obelisk);
    animated.floatingCrystals.push({ mesh: obelisk, baseY: 5.8, phase: i * 1.4 });
  }
  scene.add(astralGroup);

  // --- 4. CRAG BASIN CENTRAL ORBITAL ALTAR (0, 0) ---
  const altarY = groundHeightAt(0, 0);
  const altarGroup = new THREE.Group();
  altarGroup.position.set(0, altarY, 0);

  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 7.2, 0.55, 8), mats.ironArmorDark);
  step1.position.y = 0.25;
  step1.receiveShadow = true;
  altarGroup.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.9, 0.55, 8), mats.astralObsidian);
  step2.position.y = 0.75;
  step2.receiveShadow = true;
  altarGroup.add(step2);

  const altarRune = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 8.2),
    new THREE.MeshBasicMaterial({
      map: mats.runeTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  altarRune.rotation.x = -Math.PI / 2;
  altarRune.position.y = 1.06;
  altarGroup.add(altarRune);

  const altarBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.9,
    roughness: 0.16,
    metalness: 0.3,
    transparent: true,
    opacity: 0.82,
  });

  const altarRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.16, 10, 28), altarBeaconMat);
  altarRing.position.y = 4.2;
  altarGroup.add(altarRing);

  const altarBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.85, 32, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  altarBeam.position.y = 16;
  altarGroup.add(altarBeam);

  // 4 Angled sci-fi containment pylons around the Central Altar
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 5.4, 6), mats.ironSteel);
    p.position.set(Math.cos(a) * 4.6, 2.7, Math.sin(a) * 4.6);
    p.rotation.z = Math.cos(a) * 0.14;
    p.rotation.x = -Math.sin(a) * 0.14;
    p.castShadow = true;
    altarGroup.add(p);
  }
  scene.add(altarGroup);

  return { animated, altarBeaconMat, altarRing };
}

/**
 * Futuristic RF-Online Chip / Control Core Reactor with holographic shield cage.
 */
export function createControlCoreMesh(
  faction: FactionId,
  mats: MaterialLibrary,
): { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh; crystalMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const frameMat =
    faction === 'iron'
      ? mats.ironSteel
      : faction === 'terra'
        ? mats.terraAlloy
        : mats.astralObsidian;

  const emissiveHex =
    faction === 'iron' ? 0xf97316 : faction === 'terra' ? 0xfacc15 : 0x22d3ee;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 1.2, 6), frameMat);
  base.position.y = 0.6;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 3 futuristic angled armored containment clamps
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 6.8, 6), frameMat);
    strut.position.set(Math.cos(a) * 2.15, 3.6, Math.sin(a) * 2.15);
    strut.rotation.y = -a;
    strut.rotation.z = 0.16;
    strut.castShadow = true;
    group.add(strut);
  }

  // Translucent hexagonal holo-shield cylinder
  const holoCage = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 5.2, 6, 1, true),
    mats.holoShieldMat,
  );
  holoCage.position.y = 4.2;
  group.add(holoCage);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: emissiveHex,
    emissive: emissiveHex,
    emissiveIntensity: 2.1,
    roughness: 0.14,
    metalness: 0.25,
    flatShading: true,
  });

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), crystalMat);
  crystal.scale.set(0.82, 2.1, 0.82);
  crystal.position.y = 4.5;
  group.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.13, 8, 24), crystalMat);
  ring.position.y = 4.5;
  group.add(ring);

  return { group, crystal, ring, crystalMat };
}

/**
 * Mineable glowing Prime Ore crystal vein in Crag Basin.
 */
export function createPrimeOreVeinMesh(
  mats: MaterialLibrary,
): { group: THREE.Group; shards: THREE.Mesh[] } {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), mats.basaltRock);
  rock.scale.set(1.25, 0.52, 1.15);
  rock.position.y = 0.3;
  rock.receiveShadow = true;
  group.add(rock);

  const shardSpecs = [
    { x: 0, z: 0, h: 2.5, r: 0.44, rx: 0.08, rz: -0.05 },
    { x: 0.58, z: 0.35, h: 1.8, r: 0.34, rx: 0.32, rz: -0.35 },
    { x: -0.6, z: 0.25, h: 1.65, r: 0.3, rx: 0.25, rz: 0.42 },
    { x: 0.2, z: -0.58, h: 1.5, r: 0.28, rx: -0.38, rz: -0.18 },
    { x: -0.38, z: -0.42, h: 1.25, r: 0.24, rx: -0.32, rz: 0.32 },
  ];
  const shards: THREE.Mesh[] = [];
  for (let i = 0; i < shardSpecs.length; i++) {
    const s = shardSpecs[i];
    const geo = new THREE.ConeGeometry(s.r, s.h, 5);
    const mat = i % 2 === 0 ? mats.oreCrystal : mats.astralMagentaCrystal;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(s.x, s.h * 0.45 + 0.2, s.z);
    mesh.rotation.set(s.rx, i * 1.1, s.rz);
    group.add(mesh);
    shards.push(mesh);
  }
  return { group, shards };
}

/**
 * Sleek Futuristic RF-Online Sci-Fi Armored Character Rig (Accretia Cyborg / Bellato Pilot / Cora Techno-Mage).
 * Built with tapered hexagonal armor plates, V-torso cuirass, jetpack vents, angular visors, and high-tech weapons.
 */
export function createCharacterRig(
  faction: FactionId,
  mats: MaterialLibrary,
  options?: { isPlayer?: boolean; scale?: number; npcRole?: NpcRole },
): CharacterRig {
  const scale = options?.scale ?? 1.0;
  const root = new THREE.Group();
  addContactShadow(root, mats, 0.9 * scale);

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(scale);
  root.add(bodyGroup);

  const primaryMat =
    faction === 'iron'
      ? mats.ironSteel.clone()
      : faction === 'terra'
        ? mats.terraAlloy.clone()
        : mats.astralObsidian.clone();
  const secondaryMat =
    faction === 'iron'
      ? mats.ironArmorDark.clone()
      : faction === 'terra'
        ? mats.terraTitanium.clone()
        : mats.astralTrim.clone();
  const accentMat =
    faction === 'iron'
      ? mats.ironAccent
      : faction === 'terra'
        ? mats.terraAccent
        : mats.astralCyanCrystal;

  const flashMaterials: THREE.MeshStandardMaterial[] = [primaryMat, secondaryMat];

  // Sleek Tapered Armored Legs (hexagonal greaves + mechanical knee guard + armored thruster boots)
  const makeLeg = (xOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.92, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.44, 6), secondaryMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), primaryMat);
    knee.position.set(0, -0.44, 0.08);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.42, 6), primaryMat);
    shin.position.y = -0.66;
    shin.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.38), secondaryMat);
    boot.position.set(0, -0.85, 0.08);
    leg.add(thigh, knee, shin, boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.22);
  const rightLeg = makeLeg(0.22);
  bodyGroup.add(leftLeg, rightLeg);

  // Tapered V-Shaped Sci-Fi Exo-Cuirass (pelvis -> narrow waist -> wide armored chest)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.24, 6), secondaryMat);
  pelvis.position.y = 0.98;
  bodyGroup.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.72, 6), primaryMat);
  torso.scale.set(1.12, 1.0, 0.78);
  torso.position.y = 1.44;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Glowing Chest Arc Reactor / Core Emblem
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
  chestCore.scale.set(1.1, 1.1, 0.55);
  chestCore.position.set(0, 1.5, 0.29);
  bodyGroup.add(chestCore);

  // Faction-specific futuristic exo-silhouette
  if (faction === 'iron') {
    // Accretia-style heavy angular shoulder pauldrons + dorsal reactor spine
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.52, 5), primaryMat);
      pauldron.position.set(side * 0.56, 1.78, 0);
      pauldron.rotation.z = -side * 0.55;
      pauldron.castShadow = true;
      bodyGroup.add(pauldron);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.42), accentMat);
      trim.position.set(side * 0.64, 1.72, 0);
      bodyGroup.add(trim);
    }
    const spinePack = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.68, 6), secondaryMat);
    spinePack.position.set(0, 1.48, -0.34);
    bodyGroup.add(spinePack);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), accentMat);
    vent.position.set(0, 1.64, -0.56);
    bodyGroup.add(vent);
  } else if (faction === 'terra') {
    // Bellato-style sleek tactical pilot armor + twin ion jet-thrusters on back
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), primaryMat);
      shoulder.scale.set(1.1, 0.8, 1.15);
      shoulder.position.set(side * 0.52, 1.72, 0);
      bodyGroup.add(shoulder);

      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.54, 6), secondaryMat);
      jet.position.set(side * 0.2, 1.48, -0.34);
      jet.rotation.x = 0.18;
      bodyGroup.add(jet);
      const jetGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.12, 6), accentMat);
      jetGlow.position.set(side * 0.2, 1.18, -0.4);
      bodyGroup.add(jetGlow);
    }
  } else {
    // Cora-style sleek futuristic nano-robe + floating hard-light energy wings!
    const exoSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 0.68, 6, 1, true), primaryMat);
    exoSkirt.position.y = 0.66;
    bodyGroup.add(exoSkirt);

    // Swept translucent hard-light tech wings on back
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 4), mats.astralMagentaCrystal);
      wing.position.set(side * 0.52, 1.65, -0.34);
      wing.rotation.z = -side * 0.85;
      wing.rotation.x = -0.3;
      bodyGroup.add(wing);
    }
    const haloCollar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 16), mats.astralCyanCrystal);
    haloCollar.rotation.x = Math.PI * 0.56;
    haloCollar.position.set(0, 1.82, -0.05);
    bodyGroup.add(haloCollar);
  }

  // Sleek Angular Sci-Fi Helmet & Glowing Visor
  const head = new THREE.Group();
  head.position.set(0, 2.02, 0);
  const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), secondaryMat);
  helm.scale.set(0.95, 1.05, 1.08);
  helm.castShadow = true;
  head.add(helm);

  if (faction === 'iron') {
    // Cybernetic angular cyclops visor + twin antenna fins
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.18), accentMat);
    visor.position.set(0, 0.02, 0.2);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.36), primaryMat);
    crest.position.set(0, 0.22, -0.04);
    head.add(visor, crest);
  } else if (faction === 'terra') {
    // Sleek futuristic pilot helmet with wide golden HUD visor
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 8, 1, false, -1.1, 2.2), accentMat);
    visor.position.set(0, 0.02, 0.08);
    const earPodL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 6), primaryMat);
    earPodL.rotation.z = Math.PI / 2;
    earPodL.position.set(-0.27, 0.02, 0);
    const earPodR = earPodL.clone();
    earPodR.position.x = 0.27;
    head.add(visor, earPodL, earPodR);
  } else {
    // Astral futuristic crown-visor helm
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.16), accentMat);
    visor.position.set(0, 0.02, 0.21);
    const tiara = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 4), primaryMat);
    tiara.position.set(0, 0.3, -0.05);
    tiara.rotation.x = -0.25;
    head.add(visor, tiara);
  }
  bodyGroup.add(head);

  // Sleek Tapered Armored Arms
  const makeArm = (xOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOff, 1.66, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.36, 6), secondaryMat);
    upper.position.y = -0.18;
    upper.castShadow = true;
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.38, 6), primaryMat);
    gauntlet.position.y = -0.52;
    gauntlet.castShadow = true;
    arm.add(upper, gauntlet);
    return arm;
  };
  const leftArm = makeArm(-0.54);
  const rightArm = makeArm(0.54);
  bodyGroup.add(leftArm, rightArm);

  // Futuristic Sci-Fi Weapons with Upgradeable Emissive Plasma Core (+1..+7)
  const weaponGlowMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.3,
    metalness: 0.72,
    roughness: 0.18,
  });

  let weaponMount: THREE.Group | undefined;
  if (!options?.npcRole) {
    weaponMount = new THREE.Group();
    weaponMount.position.set(0, -0.66, 0.2);
    const defaultType: WeaponType =
      faction === 'iron' ? 'gun' : faction === 'terra' ? 'sword' : 'staff';
    weaponMount.add(createWeaponMesh(defaultType, mats, weaponGlowMat));
    rightArm.add(weaponMount);
  } else {
    const markerColor =
      options.npcRole === 'commander'
        ? 0xfacc15
        : options.npcRole === 'refiner'
          ? 0x22d3ee
          : options.npcRole === 'merchant'
            ? 0x34d399
            : 0xf97316;
    const markerMat = new THREE.MeshStandardMaterial({
      color: markerColor,
      emissive: markerColor,
      emissiveIntensity: 2.1,
      roughness: 0.18,
    });
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), markerMat);
    marker.position.set(0, 3.05, 0);
    marker.name = 'npc_indicator';
    bodyGroup.add(marker);
  }

  // Iron Dominion Unfolding Siege Rail-Launcher (Accretia Siege Kit)
  let siegeCannonGroup: THREE.Group | undefined;
  if (faction === 'iron' && options?.isPlayer) {
    siegeCannonGroup = new THREE.Group();
    siegeCannonGroup.position.set(-0.58, 1.82, -0.08);
    const breech = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.72), mats.ironSteel);
    siegeCannonGroup.add(breech);
    const barrelCore = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.25, 6), mats.ironArmorDark);
    barrelCore.rotation.x = Math.PI / 2;
    barrelCore.position.set(0, 0.12, 1.15);
    siegeCannonGroup.add(barrelCore);
    // Glowing accelerator rail rings
    for (const rz of [0.9, 1.5, 2.1]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12), mats.ironAccent);
      coil.position.set(0, 0.12, rz);
      siegeCannonGroup.add(coil);
    }
    siegeCannonGroup.rotation.x = -Math.PI * 0.55;
    siegeCannonGroup.scale.setScalar(0.55);
    bodyGroup.add(siegeCannonGroup);
  }

  return {
    root,
    bodyGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMount,
    weaponGlowMat,
    siegeCannonGroup,
    flashMaterials,
  };
}

/**
 * Procedural 3D Weapon Builder for all 7 RF Online Weapon Classes
 * (Pedang, Kapak, Tombak, Senapan, Busur, Peluncur, Tongkat Force).
 */
export function createWeaponMesh(
  weaponType: WeaponType,
  mats: MaterialLibrary,
  weaponGlowMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();

  if (weaponType === 'sword') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.42, 6), mats.terraTitanium);
    hilt.rotation.x = Math.PI / 2;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.11), mats.terraAlloy);
    guard.position.z = 0.22;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.5, 4), weaponGlowMat);
    blade.rotation.x = Math.PI / 2;
    blade.scale.set(0.45, 1, 1.35);
    blade.position.z = 0.96;
    g.add(hilt, guard, blade);
  } else if (weaponType === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.75, 6), mats.ironSteel);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 0.65;
    const headCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.34), mats.ironArmorDark);
    headCore.position.z = 1.25;
    for (const side of [-1, 1]) {
      const axeBlade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.44, 4), weaponGlowMat);
      axeBlade.rotation.z = side * (Math.PI / 2);
      axeBlade.scale.set(0.55, 1.0, 1.25);
      axeBlade.position.set(side * 0.28, 0, 1.25);
      g.add(axeBlade);
    }
    g.add(shaft, headCore);
  } else if (weaponType === 'spear') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 2.35, 6), mats.ironChrome);
    pole.rotation.x = Math.PI / 2;
    pole.position.z = 0.85;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12), mats.terraAlloy);
    collar.position.z = 1.85;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), weaponGlowMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 2.25;
    g.add(pole, collar, tip);
  } else if (weaponType === 'gun') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 1.4), mats.ironArmorDark);
    chassis.position.z = 0.48;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.5), mats.ironChrome);
    railTop.position.set(0, 0.14, 0.58);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.38, 6), mats.ironSteel);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.22, 0.44);
    const glowCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.98, 6), weaponGlowMat);
    glowCoil.rotation.x = Math.PI / 2;
    glowCoil.position.set(0, 0.02, 0.68);
    g.add(chassis, railTop, scope, glowCoil);
  } else if (weaponType === 'bow') {
    const bowArc = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 6, 18, Math.PI * 1.05), mats.astralObsidian);
    bowArc.rotation.y = Math.PI / 2;
    bowArc.rotation.z = -Math.PI * 0.52;
    bowArc.position.set(0, 0.1, 0.38);
    const bowString = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.32, 4), weaponGlowMat);
    bowString.position.set(0, 0.1, 0.24);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.15, 5), weaponGlowMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.1, 0.65);
    g.add(bowArc, bowString, arrow);
  } else if (weaponType === 'launcher') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.05, 8), mats.ironArmorDark);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.12, 0.65);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.72), mats.ironSteel);
    shroud.position.set(0, 0.12, 0.35);
    const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 6, 12), weaponGlowMat);
    muzzleRing.position.set(0, 0.12, 1.62);
    const midCoil = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.04, 6, 12), weaponGlowMat);
    midCoil.position.set(0, 0.12, 1.1);
    g.add(tube, shroud, muzzleRing, midCoil);
  } else {
    // staff (Force)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.95, 6), mats.astralObsidian);
    shaft.rotation.x = Math.PI / 2.12;
    shaft.position.set(0, 0.16, 0.42);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.036, 6, 16), mats.astralTrim);
    ring.position.set(0, 0.36, 1.32);
    const staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), weaponGlowMat);
    staffCrystal.position.set(0, 0.36, 1.32);
    g.add(shaft, ring, staffCrystal);
  }

  return g;
}

/**
 * Iconic RF-Online Inspired MAU Golem-X Futuristic Battle Mech!
 * Tall articulated reverse-jointed hydraulic legs, angular sloped cockpit chassis (not a barrel),
 * shoulder missile racks with glowing warheads, rotary vulcan & plasma rail-cannon, and twin cyan ion thrusters.
 */
export function createBattleMechRig(mats: MaterialLibrary): BattleMechRig {
  const root = new THREE.Group();
  addContactShadow(root, mats, 1.85);

  // Tall reverse-jointed hydraulic armored walker legs (prominent athletic silhouette)
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 2.05, 0);
    const hipJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.45, 8), mats.ironArmorDark);
    hipJoint.rotation.z = Math.PI / 2;
    leg.add(hipJoint);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.05, 0.52), mats.terraTitanium);
    upper.position.set(0, -0.46, 0.18);
    upper.rotation.x = -0.34;
    upper.castShadow = true;
    leg.add(upper);

    const kneeCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.28), mats.terraAccent);
    kneeCap.position.set(0, -0.95, 0.36);
    leg.add(kneeCap);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.15, 0.44), mats.terraAlloy);
    lower.position.set(0, -1.42, -0.04);
    lower.rotation.x = 0.22;
    lower.castShadow = true;
    leg.add(lower);

    // Wide articulated tri-claw mech foot
    const footBase = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 1.02), mats.ironArmorDark);
    footBase.position.set(0, -1.92, 0.12);
    const toeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.12), mats.terraAccent);
    toeGlow.position.set(0, -1.9, 0.64);
    leg.add(footBase, toeGlow);
    return leg;
  };

  const leftLeg = makeLeg(-0.88);
  const rightLeg = makeLeg(0.88);
  root.add(leftLeg, rightLeg);

  // Sleek Angular Forward-Sloped MAU Cockpit Chassis
  const torso = new THREE.Group();
  torso.position.set(0, 2.85, 0);

  // Articulated dark-steel waist turntable + hydraulic pistons
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 0.58, 6), mats.ironArmorDark);
  pelvis.position.y = -0.78;
  torso.add(pelvis);

  // Tapered angular armored core (V-shaped fighter silhouette instead of wide cylinder)
  const coreChest = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 1.38), mats.terraTitanium);
  coreChest.position.set(0, 0.05, 0.04);
  coreChest.castShadow = true;
  torso.add(coreChest);

  // Angled golden-brass armored chest carapace & sloped roof canopy
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.85, 0.55), mats.terraAlloy);
  chestPlate.position.set(0, 0.08, 0.68);
  chestPlate.rotation.x = -0.22;
  torso.add(chestPlate);

  const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.34, 1.32), mats.terraAlloy);
  roofSlope.position.set(0, 0.72, -0.02);
  roofSlope.rotation.x = 0.12;
  torso.add(roofSlope);

  // Armored rear reactor spine with glowing cyan energy core (looks awesome from 3rd-person rear view!)
  const spineArmor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.45), mats.ironArmorDark);
  spineArmor.position.set(0, 0.12, -0.78);
  torso.add(spineArmor);

  const backReactorRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.075, 6, 16), mats.astralCyanCrystal);
  backReactorRing.position.set(0, 0.22, -1.02);
  torso.add(backReactorRing);

  const backReactorCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.terraAccent);
  backReactorCore.position.set(0, 0.22, -1.04);
  torso.add(backReactorCore);

  // Angled glowing armored cockpit viewport on front
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 0.22), mats.astralCyanCrystal);
  visor.position.set(0, 0.28, 0.94);
  visor.rotation.x = -0.22;
  torso.add(visor);

  // Twin Angled Shoulder Missile Racks with glowing orange-amber warhead bays
  for (const sx of [-1.06, 1.06]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.96), mats.terraTitanium);
    pod.position.set(sx, 0.96, -0.08);
    pod.rotation.z = sx < 0 ? 0.16 : -0.16;
    pod.castShadow = true;
    torso.add(pod);

    const podTrim = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.98), mats.terraAlloy);
    podTrim.position.set(sx, 1.18, -0.08);
    podTrim.rotation.z = sx < 0 ? 0.16 : -0.16;
    torso.add(podTrim);

    const missileFace = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.1), mats.ironAccent);
    missileFace.position.set(sx, 0.96, 0.42);
    torso.add(missileFace);
  }

  // Twin Swept Ion Jet-Thrusters on Back
  for (const sx of [-0.62, 0.62]) {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.95, 6), mats.ironChrome);
    thruster.position.set(sx, 0.22, -0.96);
    thruster.rotation.x = 0.42;
    thruster.rotation.z = sx < 0 ? 0.18 : -0.18;
    torso.add(thruster);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 6), mats.astralCyanCrystal);
    flame.position.set(sx * 1.12, -0.32, -1.24);
    flame.rotation.x = Math.PI + 0.42;
    torso.add(flame);
  }

  // Left Arm: Multi-Barrel Rotary Vulcan Cannon
  const leftArm = new THREE.Group();
  leftArm.position.set(-1.32, 0.08, 0.18);
  const lPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.84), mats.terraAlloy);
  lPauldron.position.y = 0.22;
  leftArm.add(lPauldron);
  const gatlingBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.85, 6), mats.ironChrome);
  gatlingBarrel.rotation.x = Math.PI / 2;
  gatlingBarrel.position.set(0, -0.06, 1.12);
  leftArm.add(gatlingBarrel);
  torso.add(leftArm);

  // Right Arm: Heavy Plasma Rail-Cannon
  const rightArm = new THREE.Group();
  rightArm.position.set(1.32, 0.08, 0.18);
  const rPauldron = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.84), mats.terraAlloy);
  rPauldron.position.y = 0.22;
  rightArm.add(rPauldron);
  const cannon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 1.95), mats.ironArmorDark);
  cannon.position.set(0, -0.04, 1.15);
  const cannonCore = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 1.55), mats.terraAccent);
  cannonCore.position.set(0, 0.04, 1.24);
  rightArm.add(cannon, cannonCore);
  torso.add(rightArm);

  root.add(torso);
  return { root, torso, leftLeg, rightLeg, leftArm, rightArm, gatlingBarrel };
}

/**
 * Futuristic Cora Animus-inspired floating Astral Guardian Sentinel.
 */
export function createAstralGuardianMesh(mats: MaterialLibrary): {
  root: THREE.Group;
  ring: THREE.Mesh;
  shards: THREE.Group;
} {
  const root = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.astralCyanCrystal);
  core.scale.set(0.82, 1.45, 0.82);
  root.add(core);

  const armorCrown = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.65, 5), mats.astralObsidian);
  armorCrown.position.y = 0.65;
  root.add(armorCrown);

  // Swept hard-light wing blades
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.55, 4), mats.astralMagentaCrystal);
    wing.position.set(side * 0.72, 0.2, -0.1);
    wing.rotation.z = -side * 1.1;
    root.add(wing);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.065, 8, 24), mats.astralCyanCrystal);
  ring.rotation.x = Math.PI * 0.35;
  root.add(ring);

  const shards = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.astralCyanCrystal);
    shard.scale.set(0.65, 1.75, 0.65);
    shard.position.set(Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25);
    shards.add(shard);
  }
  root.add(shards);
  return { root, ring, shards };
}

/**
 * Sci-Fi Bio-Mechanical Cartella Mutants (3 distinct archetypes: Stalker, Spitter, Brute).
 */
export function createMutantRig(archetype: MutantArchetype, mats: MaterialLibrary): MutantRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const flashMat = new THREE.MeshStandardMaterial({
    color: archetype === 'stalker' ? 0x3b224f : archetype === 'spitter' ? 0x1e4a47 : 0x4c1d28,
    roughness: 0.45,
    metalness: 0.48,
    flatShading: true,
  });

  const glowMat = new THREE.MeshStandardMaterial({
    color: archetype === 'stalker' ? 0xa3e635 : archetype === 'spitter' ? 0x2dd4bf : 0xf43f5e,
    emissive: archetype === 'stalker' ? 0x84cc16 : archetype === 'spitter' ? 0x14b8a6 : 0xe11d48,
    emissiveIntensity: 1.95,
    roughness: 0.16,
  });

  const limbs: THREE.Group[] = [];

  if (archetype === 'stalker') {
    addContactShadow(root, mats, 0.95);
    const carapace = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), flashMat);
    carapace.scale.set(0.85, 0.62, 1.55);
    carapace.position.y = 0.88;
    carapace.castShadow = true;
    body.add(carapace);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.16), glowMat);
    visor.position.set(0, 0.98, 0.95);
    body.add(visor);

    // Scythe-like bio-alloy blades
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.85, 4), glowMat);
      blade.rotation.x = Math.PI * 0.42;
      blade.position.set(side * 0.45, 0.82, 0.98);
      body.add(blade);
    }

    const legCoords = [
      [-0.58, 0.48],
      [0.58, 0.48],
      [-0.58, -0.48],
      [0.58, -0.48],
    ];
    for (const [lx, lz] of legCoords) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.76, lz);
      const seg = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.86, 4), flashMat);
      seg.rotation.x = Math.PI;
      seg.position.y = -0.38;
      lg.add(seg);
      body.add(lg);
      limbs.push(lg);
    }
  } else if (archetype === 'spitter') {
    addContactShadow(root, mats, 1.05);
    const sac = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76, 0), glowMat);
    sac.position.set(0, 1.18, -0.15);
    sac.castShadow = true;
    body.add(sac);

    const armorShell = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.55, 6), flashMat);
    armorShell.position.set(0, 0.85, 0.35);
    body.add(armorShell);

    const cannonSnout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.68, 6), flashMat);
    cannonSnout.rotation.x = Math.PI / 2;
    cannonSnout.position.set(0, 0.9, 0.92);
    body.add(cannonSnout);

    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const lg = new THREE.Group();
      lg.position.set(Math.cos(a) * 0.62, 0.78, Math.sin(a) * 0.62);
      const seg = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.88, 5), flashMat);
      seg.rotation.x = Math.PI;
      seg.position.y = -0.4;
      lg.add(seg);
      body.add(lg);
      limbs.push(lg);
    }
  } else {
    // Brute: Hulking Cyber-Crystal Behemoth
    addContactShadow(root, mats, 1.5);
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.08, 0), flashMat);
    torso.scale.set(1.18, 1.05, 0.95);
    torso.position.y = 1.68;
    torso.castShadow = true;
    body.add(torso);

    for (let i = -1; i <= 1; i++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 5), glowMat);
      spine.position.set(i * 0.48, 2.55, -0.32);
      spine.rotation.x = -0.35;
      body.add(spine);
    }

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), flashMat);
    head.position.set(0, 1.95, 0.85);
    body.add(head);
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.14), glowMat);
    eyes.position.set(0, 2.0, 1.2);
    body.add(eyes);

    const armL = new THREE.Group();
    armL.position.set(-1.18, 1.68, 0.15);
    const clubL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 1.35, 6), flashMat);
    clubL.position.y = -0.58;
    armL.add(clubL);
    body.add(armL);
    limbs.push(armL);

    const armR = armL.clone();
    armR.position.x = 1.18;
    body.add(armR);
    limbs.push(armR);

    const legL = new THREE.Group();
    legL.position.set(-0.54, 0.98, 0);
    const legMeshL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.98, 6), flashMat);
    legMeshL.position.y = -0.45;
    legL.add(legMeshL);
    body.add(legL);
    limbs.push(legL);

    const legR = legL.clone();
    legR.position.x = 0.54;
    body.add(legR);
    limbs.push(legR);
  }

  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.6, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.08;
  telegraphRing.visible = false;
  root.add(telegraphRing);

  return { root, body, limbs, telegraphRing, flashMat };
}

/**
 * Instanced futuristic alien bioluminescent crystal-spires and jagged obsidian outcrops.
 */
export function createEnvironmentInstances(scene: THREE.Scene, mats: MaterialLibrary): THREE.InstancedMesh[] {
  const spireCoords: Array<{ x: number; z: number; scale: number; rot: number }> = [];
  const rockCoords: Array<{ x: number; z: number; scale: number; rot: number }> = [];

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 360; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 29 + rand() * (WORLD_PLAYABLE_RADIUS - 22);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const region = getRegionAt(x, z);
    if (region !== 'mid_wilds' && radius < WORLD_PLAYABLE_RADIUS - 6) continue;
    if (roadFactorAt(x, z) > 0.08) continue;

    if (spireCoords.length < 105 && rand() > 0.44) {
      spireCoords.push({ x, z, scale: 0.85 + rand() * 0.5, rot: rand() * Math.PI * 2 });
    } else if (rockCoords.length < 130) {
      rockCoords.push({ x, z, scale: 0.72 + rand() * 1.18, rot: rand() * Math.PI * 2 });
    }
  }

  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const x = Math.cos(a) * 27.5;
    const z = Math.sin(a) * 27.5;
    if (roadFactorAt(x, z) > 0.05) continue;
    rockCoords.push({ x, z, scale: 1.4 + (i % 3) * 0.35, rot: a });
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Alien Sci-Fi Bioluminescent Spire Flora (faceted metallic stalk + crystalline hovering cap)
  const stalkGeo = new THREE.CylinderGeometry(0.14, 0.38, 2.8, 5);
  stalkGeo.translate(0, 1.4, 0);
  const stalks = new THREE.InstancedMesh(stalkGeo, mats.alienSpire, spireCoords.length);
  stalks.castShadow = true;
  stalks.receiveShadow = true;

  const capGeo = new THREE.OctahedronGeometry(1.15, 0);
  capGeo.scale(1.1, 1.65, 1.1);
  capGeo.translate(0, 3.65, 0);
  const caps = new THREE.InstancedMesh(capGeo, mats.alienCanopy, spireCoords.length);
  caps.castShadow = true;

  for (let i = 0; i < spireCoords.length; i++) {
    const t = spireCoords[i];
    const y = groundHeightAt(t.x, t.z);
    dummy.position.set(t.x, y - 0.1, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    stalks.setMatrixAt(i, dummy.matrix);
    caps.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.51 + (i % 5) * 0.045, 0.52, 0.34 + (i % 4) * 0.04);
    caps.setColorAt(i, color);
  }
  stalks.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  if (caps.instanceColor) caps.instanceColor.needsUpdate = true;
  stalks.computeBoundingSphere();
  caps.computeBoundingSphere();

  // Jagged Obsidian-Basalt Rocks
  const rockGeo = new THREE.DodecahedronGeometry(1.18, 0);
  rockGeo.translate(0, 0.65, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, mats.basaltRock, rockCoords.length);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  for (let i = 0; i < rockCoords.length; i++) {
    const r = rockCoords[i];
    const y = groundHeightAt(r.x, r.z);
    dummy.position.set(r.x, y - 0.15, r.z);
    dummy.rotation.set((i % 3) * 0.2, r.rot, (i % 2) * 0.15);
    dummy.scale.set(r.scale * 1.15, r.scale * 0.85, r.scale);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.62, 0.24, 0.18 + (i % 4) * 0.03);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();

  scene.add(stalks, caps, rocks);
  return [stalks, caps, rocks];
}

/**
 * RF-Inspired Colossal World Pit Boss: "Belpheron, Penjaga Kuno" (inspired by Belphegor / Herodian Pit Bosses).
 * Towering 4.4m obsidian-and-crimson cyber-titan with horned visor, glowing plasma chest core, and heavy claws.
 */
export function createPitBossMesh(mats: MaterialLibrary): {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  halo: THREE.Mesh;
  flashMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  addContactShadow(root, mats, 2.5);

  const body = new THREE.Group();
  root.add(body);

  const flashMat = new THREE.MeshStandardMaterial({
    color: 0x26172f,
    metalness: 0.72,
    roughness: 0.32,
    flatShading: true,
  });

  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.3,
    roughness: 0.15,
  });

  // Towering armored legs
  for (const lx of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.85, 6), flashMat);
    leg.position.set(lx, 0.95, 0);
    leg.castShadow = true;
    body.add(leg);
    const shinGlow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.45), magmaMat);
    shinGlow.position.set(lx, 0.95, 0.35);
    body.add(shinGlow);
  }

  // Massive jagged upper torso + magma reactor chest
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.05, 2.0, 6), flashMat);
  torso.position.y = 2.75;
  torso.castShadow = true;
  body.add(torso);

  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), magmaMat);
  coreCrystal.position.set(0, 2.8, 1.05);
  body.add(coreCrystal);

  // Horned cyber-skull head with glowing crimson visor
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), flashMat);
  head.position.set(0, 4.15, 0.15);
  body.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.28), magmaMat);
  visor.position.set(0, 4.18, 0.68);
  body.add(visor);

  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.25, 5), magmaMat);
    horn.position.set(side * 0.62, 4.78, 0.05);
    horn.rotation.z = -side * 0.45;
    horn.rotation.x = 0.22;
    body.add(horn);

    // Massive spiked shoulder pauldrons
    const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.35, 5), flashMat);
    pauldron.position.set(side * 1.72, 3.65, 0);
    pauldron.rotation.z = -side * 0.55;
    body.add(pauldron);
  }

  // Twin colossal clawed arms
  const makeBossArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.85, 3.25, 0);
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.95, 0.72), flashMat);
    forearm.position.y = -0.85;
    forearm.castShadow = true;
    arm.add(forearm);
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.45, 4), magmaMat);
    blade.position.set(0, -2.0, 0.35);
    blade.rotation.x = Math.PI * 0.75;
    arm.add(blade);
    return arm;
  };
  const leftArm = makeBossArm(-1);
  const rightArm = makeBossArm(1);
  body.add(leftArm, rightArm);

  // Orbiting crimson Pit Boss halo behind shoulders
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.11, 8, 28), magmaMat);
  halo.position.set(0, 3.4, -0.95);
  body.add(halo);

  return { root, body, leftArm, rightArm, halo, flashMat };
}

/**
 * RF-Inspired "Penjaga Aetherstone" (Holystone Keeper / HSK equivalent) hovering above Crag Basin Altar.
 * Shifts its glowing energy core to match the victorious Core War faction and defends their miners!
 */
export function createAetherstoneKeeperMesh(mats: MaterialLibrary): {
  root: THREE.Group;
  ringOuter: THREE.Mesh;
  ringInner: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    metalness: 0.2,
    roughness: 0.12,
    flatShading: true,
  });

  // Faceted sacred crystal monolith core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), coreMat);
  core.scale.set(0.85, 1.85, 0.85);
  root.add(core);

  // 4 floating dark-titanium sentinel armor petals around the crystal
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const petal = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.35, 0.85), mats.ironSteel);
    petal.position.set(Math.cos(a) * 1.75, 0.1, Math.sin(a) * 1.75);
    petal.rotation.y = -a;
    petal.rotation.z = 0.22;
    root.add(petal);
  }

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.1, 8, 32), coreMat);
  ringOuter.rotation.x = Math.PI * 0.35;
  root.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.08, 8, 24), mats.astralMagentaCrystal);
  ringInner.rotation.x = -Math.PI * 0.35;
  root.add(ringInner);

  return { root, ringOuter, ringInner, coreMat };
}

/**
 * Second World Pit Boss: "Kalliana, Ratu Aether" (RF-Online inspired cyber-assassin queen).
 * Sleek floating violet-and-cyan armored silhouette with twin crescent plasma blades and orbiting crown halo.
 */
export function createKallianaBossMesh(mats: MaterialLibrary): {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  halo: THREE.Mesh;
  flashMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();
  addContactShadow(root, mats, 2.1);

  const body = new THREE.Group();
  root.add(body);

  const flashMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    metalness: 0.78,
    roughness: 0.24,
    flatShading: true,
  });

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 2.35,
    roughness: 0.14,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.1,
    roughness: 0.14,
  });

  // Floating tapered cyber-gown lower chassis (hovering 0.6m off ground)
  const lowerSkirt = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1, 6), flashMat);
  lowerSkirt.position.y = 1.65;
  lowerSkirt.castShadow = true;
  body.add(lowerSkirt);

  const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 20), cyanGlowMat);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.y = 0.65;
  body.add(hoverRing);

  // Sleek V-armored torso + cyan energy core
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.45, 1.45, 6), flashMat);
  torso.position.y = 3.05;
  torso.castShadow = true;
  body.add(torso);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), bladeMat);
  chestGem.position.set(0, 3.15, 0.62);
  body.add(chestGem);

  // Regal cyber-crest helm
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.54, 1), flashMat);
  head.position.set(0, 4.18, 0.05);
  body.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.2), cyanGlowMat);
  visor.position.set(0, 4.18, 0.46);
  body.add(visor);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.35, 4), cyanGlowMat);
    fin.position.set(side * 0.45, 4.72, -0.08);
    fin.rotation.z = -side * 0.38;
    body.add(fin);

    // Swept crystalline cyber-wings
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.36, 2.55, 4), bladeMat);
    wing.position.set(side * 1.42, 3.35, -0.62);
    wing.rotation.z = -side * 1.05;
    wing.rotation.x = -0.22;
    body.add(wing);
  }

  // Twin Crescent Energy Blade Arms
  const makeBladeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 1.15, 3.4, 0.05);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 1.25, 6), flashMat);
    sleeve.position.y = -0.58;
    arm.add(sleeve);
    const scythe = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.85, 4), bladeMat);
    scythe.scale.set(0.45, 1, 1.3);
    scythe.position.set(0, -1.42, 0.55);
    scythe.rotation.x = Math.PI * 0.62;
    arm.add(scythe);
    return arm;
  };
  const leftArm = makeBladeArm(-1);
  const rightArm = makeBladeArm(1);
  body.add(leftArm, rightArm);

  // Orbiting amethyst-cyan halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.09, 8, 28), cyanGlowMat);
  halo.position.set(0, 3.6, -0.82);
  body.add(halo);

  return { root, body, leftArm, rightArm, halo, flashMat };
}

/**
 * RF-style Ground Target Lock-On Reticle (glowing concentric ring + 4 rotating corner chevrons).
 */
export function createTargetReticleMesh(): {
  root: THREE.Group;
  outerRing: THREE.Mesh;
  chevrons: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
} {
  const root = new THREE.Group();
  root.visible = false;

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.38, 32), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.14;
  root.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.86, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.15;
  root.add(innerRing);

  const chevrons = new THREE.Group();
  chevrons.position.y = 0.18;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 3), ringMat);
    cone.position.set(Math.cos(a) * 1.72, 0, Math.sin(a) * 1.72);
    cone.rotation.z = Math.PI / 2;
    cone.rotation.y = -a + Math.PI;
    chevrons.add(cone);
  }
  root.add(chevrons);

  return { root, outerRing, chevrons, ringMat };
}

/**
 * Glowing 3D RF Loot Capsule dropped by Pit Bosses and Elite Mutants, with vertical holographic light pillar.
 */
export function createLootCapsuleMesh(colorHex: number): {
  root: THREE.Group;
  crystal: THREE.Mesh;
} {
  const root = new THREE.Group();

  const crystalMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 2.3,
    metalness: 0.35,
    roughness: 0.14,
    flatShading: true,
  });

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), crystalMat);
  crystal.scale.set(0.95, 1.3, 0.95);
  crystal.position.y = 0.9;
  root.add(crystal);

  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.78, 20),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.12;
  root.add(baseRing);

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.24, 6.2, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beam.position.y = 3.2;
  root.add(beam);

  return { root, crystal };
}


