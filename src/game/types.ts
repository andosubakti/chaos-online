export type FactionId = 'iron' | 'terra' | 'astral';

export type ClassId =
  | 'iron_warrior'
  | 'iron_striker'
  | 'iron_tech'
  | 'terra_knight'
  | 'terra_driver'
  | 'terra_psion'
  | 'astral_grazier'
  | 'astral_templar'
  | 'astral_ranger';

export type WeaponType = 'sword' | 'axe' | 'spear' | 'gun' | 'bow' | 'launcher' | 'staff';

export type MapId = 'iron_hq' | 'terra_hq' | 'astral_hq' | 'crag_mine';

export type RegionId =
  | 'iron_bastion'
  | 'terra_citadel'
  | 'astral_sanctuary'
  | 'mid_wilds'
  | 'crag_basin';

export interface PortalDef {
  id: string;
  label: string;
  shortLabel: string;
  directionLabel: string;
  x: number;
  z: number;
  targetMap: MapId;
  accentHex: string;
  colorNum: number;
}

export interface MapConfig {
  id: MapId;
  name: string;
  shortName: string;
  subtitle: string;
  ownerFaction: FactionId | null;
  isWarzone: boolean;
  hasMining: boolean;
  bgHex: number;
  fogHex: number;
  fogDensity: number;
  accentHex: string;
  hqPos?: { x: number; z: number };
  defaultSpawn: { x: number; z: number; yaw: number };
  portals: PortalDef[];
  description: string;
}

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type PtType = 'melee' | 'ranged' | 'force' | 'defense';

export type NpcRole = 'commander' | 'refiner' | 'blacksmith' | 'merchant';

export type MutantArchetype = 'stalker' | 'spitter' | 'brute';

export interface PtStats {
  melee: number;
  ranged: number;
  force: number;
  defense: number;
}

export interface PtXp {
  melee: number;
  ranged: number;
  force: number;
  defense: number;
}

export interface WeaponItem {
  id: string;
  name: string;
  type: WeaponType;
  typeLabel: string;
  rarity: 'normal' | 'intense' | 'relic';
  ptType: PtType;
  minLevel: number;
  factionOnly?: FactionId;
  attackBonus: number;
  range: number;
  attackSpeed: number; // cooldown seconds
  critPct: number;
  aoeRadius?: number;
  price: number;
  desc: string;
  accentHex: string;
}

export type ArmorSlot = 'helm' | 'upper' | 'lower' | 'gloves' | 'boots';

export type ArmorTier = 1 | 2 | 3;

export interface ArmorItem {
  id: string;
  name: string;
  faction: FactionId;
  slot: ArmorSlot;
  slotLabel: string;
  tier: ArmorTier;
  tierLabel: string;
  rarity: 'normal' | 'intense' | 'relic';
  minLevel: number;
  defBonus: number;
  hpBonus: number;
  energyBonus: number;
  price: number;
  desc: string;
  accentHex: string;
}

export type EquippedArmorSet = Record<ArmorSlot, string>;

export interface AccessoryItem {
  id: string;
  name: string;
  slot: 'ring' | 'amulet';
  rarity: 'rare' | 'epic' | 'legendary';
  atkPct: number;
  defFlat: number;
  critPct: number;
  desc: string;
}

export interface InventoryState {
  primeOre: number;
  batuTempa: number; // Batu Talik Ignis (Weapon +1..+7)
  talikFavor: number; // Batu Talik Favor (Armor +1..+7)
  credits: number;
  hpPotions: number;
  fpPotions: number;
  stabilizers: number;
  lootCores: number; // Monster salvage cores sellable at Pedagang Logistik
  weapons: string[]; // Owned WeaponItem IDs in Inventory
  armors: string[]; // Owned ArmorItem IDs in Inventory
  accessories: AccessoryItem[];
}

export interface ClassConfig {
  id: ClassId;
  faction: FactionId;
  name: string;
  promotedName: string;
  roleLabel: string;
  recommendedWeapon: string;
  shortDesc: string;
  bonusHp: number;
  bonusEnergy: number;
  bonusAttack: number;
  bonusDefense: number;
  bonusSpeed: number;
  preferredPt: PtType;
  ultimateName: string;
  ultimateDesc: string;
}

export interface MilitaryRank {
  id: string;
  name: string;
  minCpt: number;
  atkBonusPct: number;
  defBonusPct: number;
  badgeColor: string;
}

export interface LockedTargetInfo {
  id: string;
  kind: 'mutant' | 'pit_boss' | 'soldier' | 'core';
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  distance: number;
  color: string;
  isBoss?: boolean;
}

export interface QuestObjective {
  id: string;
  title: string;
  description: string;
  kind: 'hunt_mutants' | 'mine_ore' | 'hunt_pit_boss' | 'core_damage' | 'core_deliver';
  target: number;
  progress: number;
  rewardXp: number;
  rewardCredits: number;
  rewardOre: number;
  rewardBatuTempa: number;
  rewardCpt?: number;
  status: 'available' | 'active' | 'completed' | 'claimed';
}

export interface FactionConfig {
  id: FactionId;
  name: string;
  baseName: string;
  archetypeLabel: string;
  leaderTitle: string;
  currencyName: string;
  armorSetName: string;
  boosterName: string;
  offhandName: string;
  shortDesc: string;
  loreChronicle: string;
  tacticalStrengths: string[];
  accentHex: string;
  secondaryHex: string;
  colorNum: number;
  emissiveNum: number;
  spawnPos: { x: number; z: number };
  spawnFacing: number; // radians
  defaultClassId: ClassId;
  starterWeaponId: string;
  baseStats: {
    maxHp: number;
    maxEnergy: number;
    attack: number;
    defense: number;
    speed: number;
    attackRange: number;
    attackPtType: PtType;
  };
  skills: {
    s1: {
      name: string;
      shortDesc: string;
      energyCost: number;
      cooldown: number;
    };
    s2: {
      name: string;
      shortDesc: string;
      energyCost: number;
      cooldown: number;
    };
    s3: {
      name: string;
      shortDesc: string;
      energyCost: number;
      cooldown: number;
    };
  };
}

export interface WeaponUpgradeTier {
  level: number;
  successRate: number;
  downgradeChance: number;
  breakChance: number;
  batuCost: number;
  creditCost: number;
  damageMultiplier: number;
  armorDefenseBonus: number;
  armorHpBonus: number;
  auraHex: string;
  auraColorNum: number;
  auraLabel: string;
  hasPointLight: boolean;
}

export interface CoreWarState {
  phase: 'countdown' | 'active';
  timer: number;
  winnerFaction: FactionId | null;
  buffRemaining: number;
  orbActive: boolean;
  orbX: number;
  orbZ: number;
  orbCarrierId: string | null;
  orbCarrierFaction: FactionId | null;
  cores: Record<
    FactionId,
    {
      hp: number;
      maxHp: number;
      destroyed: boolean;
      x: number;
      z: number;
    }
  >;
}

export interface NearbyInteraction {
  kind: 'npc' | 'ore' | 'orb' | 'altar' | 'loot' | 'portal';
  id: string;
  label: string;
  sublabel: string;
  npcRole?: NpcRole;
  faction?: FactionId;
  targetMap?: MapId;
}

export interface CombatLogEntry {
  id: number;
  time: string;
  text: string;
  tone: 'info' | 'combat' | 'reward' | 'warning' | 'war';
}

export interface MinimapEntity {
  x: number;
  z: number;
  kind:
    | 'player'
    | 'npc'
    | 'ore'
    | 'mutant'
    | 'pit_boss'
    | 'keeper'
    | 'soldier'
    | 'core'
    | 'orb'
    | 'altar'
    | 'loot'
    | 'portal';
  faction?: FactionId;
  depleted?: boolean;
  label?: string;
  accentHex?: string;
}

export interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  name: string;
  sublabel?: string;
  hpRatio?: number;
  shieldRatio?: number;
  color: string;
  isBossOrCore?: boolean;
}

export interface FloatingDamageNumber {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  isCrit?: boolean;
}

export interface HudSnapshot {
  faction: FactionId;
  classId: ClassId | null; // null at Lv.1-2 ("Rekrut"), chosen at Lv.3+
  promoted: boolean; // Elite job promotion at Lv.5+
  currentMap: MapId;
  currentMapName: string;
  region: RegionId;
  regionName: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  pt: PtStats;
  cpt: number;
  rank: MilitaryRank;
  inventory: InventoryState;
  equippedWeaponId: string;
  equippedArmor: EquippedArmorSet;
  weaponLevel: number;
  armorLevel: number;
  equippedRing: AccessoryItem | null;
  equippedAmulet: AccessoryItem | null;
  kills: number;
  oreMined: number;
  siegeMode: boolean;
  mechActive: boolean;
  mechShield: number;
  mechMaxShield: number;
  guardianActive: boolean;
  guardianRemaining: number;
  buffRemaining: number;
  carryingOrb: boolean;
  autoAttack: boolean;
  lockedTarget: LockedTargetInfo | null;
  skillCooldowns: [number, number, number];
  skillMaxCooldowns: [number, number, number];
  skill4Cooldown: number;
  skill4MaxCooldown: number;
  potionCooldowns: [number, number];
  attackCooldown: number;
  dominance: Record<FactionId, number>;
  coreWar: CoreWarState;
  nearby: NearbyInteraction | null;
  quests: QuestObjective[];
  logs: CombatLogEntry[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  minimapEntities: MinimapEntity[];
  labels: ProjectedLabel[];
  damageNumbers: FloatingDamageNumber[];
  combatPower: number;
  isMuted: boolean;
  miningProgress: number;
  keeperFaction: FactionId | null;
  pitBossAlive: boolean;
  warBanner: { text: string; subtext: string; accentHex: string } | null;
}

export interface PersistedProgress {
  faction: FactionId;
  classId?: ClassId | null;
  promoted?: boolean;
  level: number;
  xp: number;
  pt: PtStats;
  ptXp: PtXp;
  cpt?: number;
  inventory: Partial<InventoryState> & {
    primeOre: number;
    batuTempa: number;
    credits: number;
  };
  equippedWeaponId?: string;
  equippedArmor?: Partial<EquippedArmorSet>;
  weaponLevel: number;
  armorLevel?: number;
  equippedRing?: AccessoryItem | null;
  equippedAmulet?: AccessoryItem | null;
  kills: number;
  oreMined: number;
  dominance: Record<FactionId, number>;
  currentMap?: MapId;
}
