import type {
  AccessoryItem,
  ClassConfig,
  ClassId,
  CoreWarState,
  FactionConfig,
  FactionId,
  InventoryState,
  MilitaryRank,
  PersistedProgress,
  PtStats,
  PtType,
  PtXp,
  QuestObjective,
  RegionId,
  WeaponItem,
  WeaponUpgradeTier,
} from './types';

export const WORLD_PLAYABLE_RADIUS = 96;
export const WORLD_TERRAIN_SIZE = 320;
export const CORE_WAR_INTERVAL_SEC = 180; // 3 minutes cycle
export const CORE_WAR_INITIAL_COUNTDOWN_SEC = 75;
export const CORE_WAR_DURATION_SEC = 90;
export const CORE_WAR_BUFF_DURATION_SEC = 75;

// Authentic RF-inspired job milestones (paced for fast ARPG progression)
export const JOB_SELECT_LEVEL = 3; // Pilih Job Pertama (1st Job Change)
export const JOB_PROMOTE_LEVEL = 5; // Promosi Kelas Elit (2nd Job Promotion)

export const BASE_POSITIONS: Record<FactionId, { x: number; z: number }> = {
  iron: { x: -58, z: -44 },
  terra: { x: 58, z: -44 },
  astral: { x: 0, z: 68 },
};

export const CORE_POSITIONS: Record<FactionId, { x: number; z: number }> = {
  iron: { x: -14, z: -10 },
  terra: { x: 14, z: -10 },
  astral: { x: 0, z: 16 },
};

export const REGION_NAMES: Record<RegionId, string> = {
  iron_bastion: 'Iron Bastion (Markas Barat Laut)',
  terra_citadel: 'Terra Citadel (Markas Timur Laut)',
  astral_sanctuary: 'Astral Sanctuary (Markas Selatan)',
  mid_wilds: 'Lembah Cartella (Zona Perburuan)',
  crag_basin: 'Crag Basin (Kawah Tambang & Perang Inti)',
};

export const AETHERIS_LORE_CHAPTERS: Array<{ title: string; body: string }> = [
  {
    title: 'I. Planet Aetheris & Warisan Bangsa Aetherian',
    body: 'Ribuan tahun lalu, peradaban purba Aetherian meninggalkan tambang kristal Aetherstone di Kawah Crag Basin sebelum lenyap dari galaksi. Kini tiga bangsa koloni—Iron Dominion, Terra Union, dan Astral Order—terjebak dalam perang tiga arah demi menguasai sumber energi tersebut.',
  },
  {
    title: 'II. Perang Inti & Penjaga Aetherstone',
    body: 'Setiap siklus Perang Inti, ketiga Control Core di Crag Basin membuka perisai holografiknya. Prajurit yang menghancurkan Core lawan menyandang gelar Pemecah Inti dan wajib mengantar Core Orb ke Altar Tengah agar Penjaga Aetherstone berpihak, melindungi penambang bangsa pemenang dengan meriam plasma.',
  },
  {
    title: 'III. Batu Talik, Arsenal Senjata & Pit Boss',
    body: 'Prime Ore dari Crag Basin dimurnikan menjadi Batu Talik Ignis (Senjata) dan Talik Favor (Zirah) untuk menempa perlengkapan hingga tingkat Legendaris +7. Di Lembah Cartella, Pit Boss Belpheron dan Kalliana menjaga relik senjata serta aksesoris elemental langka.',
  },
];

// --- Multi-Weapon RF Online Arsenal (7 Distinct Weapon Classes, 12 Weapons) ---
export const WEAPON_CATALOG: Record<string, WeaponItem> = {
  sword_aether_blade: {
    id: 'sword_aether_blade',
    name: 'Bilah Plasma Aether',
    type: 'sword',
    typeLabel: 'Pedang (Melee)',
    rarity: 'normal',
    ptType: 'melee',
    minLevel: 1,
    attackBonus: 4,
    range: 4.8,
    attackSpeed: 0.42,
    critPct: 0.04,
    aoeRadius: 2.2,
    price: 90,
    desc: 'Pedang plasma standar dengan ayunan cepat dan seimbang untuk melatih Melee PT.',
    accentHex: '#38bdf8',
  },
  gun_rail_mk2: {
    id: 'gun_rail_mk2',
    name: 'Senapan Rail Mk-II',
    type: 'gun',
    typeLabel: 'Senapan (Ranged)',
    rarity: 'normal',
    ptType: 'ranged',
    minLevel: 1,
    attackBonus: 3,
    range: 11.5,
    attackSpeed: 0.46,
    critPct: 0.05,
    price: 95,
    desc: 'Senapan elektromagnetik berkecepatan tembak tinggi untuk melatih Ranged PT.',
    accentHex: '#f97316',
  },
  bow_shadow_recurve: {
    id: 'bow_shadow_recurve',
    name: 'Busur Foton Bayangan',
    type: 'bow',
    typeLabel: 'Busur (Ranged)',
    rarity: 'normal',
    ptType: 'ranged',
    minLevel: 1,
    attackBonus: 5,
    range: 13.0,
    attackSpeed: 0.44,
    critPct: 0.11,
    price: 120,
    desc: 'Busur energi ringan dengan akurasi tinggi dan peluang serangan kritikal besar.',
    accentHex: '#a78bfa',
  },
  staff_aether_crystal: {
    id: 'staff_aether_crystal',
    name: 'Tongkat Force Aether',
    type: 'staff',
    typeLabel: 'Tongkat (Force)',
    rarity: 'normal',
    ptType: 'force',
    minLevel: 1,
    attackBonus: 6,
    range: 12.2,
    attackSpeed: 0.50,
    critPct: 0.06,
    price: 110,
    desc: 'Tongkat kristal pemfokus energi Force untuk serangan jarak jauh & melatih Force PT.',
    accentHex: '#22d3ee',
  },
  axe_titan_cleaver: {
    id: 'axe_titan_cleaver',
    name: 'Kapak Ganda Titan',
    type: 'axe',
    typeLabel: 'Kapak Berat (Melee)',
    rarity: 'intense',
    ptType: 'melee',
    minLevel: 2,
    attackBonus: 13,
    range: 5.0,
    attackSpeed: 0.58,
    critPct: 0.08,
    aoeRadius: 3.6,
    price: 240,
    desc: 'Tipe-B Intense: Kapak tempur raksasa dengan tebasan area lebar & daya rusak brutal.',
    accentHex: '#f59e0b',
  },
  launcher_siege_rocket: {
    id: 'launcher_siege_rocket',
    name: 'Peluncur Roket Siege',
    type: 'launcher',
    typeLabel: 'Peluncur (Launcher)',
    rarity: 'intense',
    ptType: 'ranged',
    minLevel: 2,
    attackBonus: 15,
    range: 15.5,
    attackSpeed: 0.66,
    critPct: 0.07,
    aoeRadius: 4.8,
    price: 290,
    desc: 'Tipe-B Intense: Peluncur artileri berat yang meledakkan kelompok musuh dari jarak jauh.',
    accentHex: '#fb923c',
  },
  sword_obsidian_edge: {
    id: 'sword_obsidian_edge',
    name: 'Pedang Inti Obsidian',
    type: 'sword',
    typeLabel: 'Pedang (Melee)',
    rarity: 'intense',
    ptType: 'melee',
    minLevel: 2,
    attackBonus: 11,
    range: 5.1,
    attackSpeed: 0.39,
    critPct: 0.12,
    aoeRadius: 2.5,
    price: 260,
    desc: 'Tipe-B Intense: Bilah tempaan vulkanik dengan kecepatan tebas superior & kritis tajam.',
    accentHex: '#e879f9',
  },
  spear_vanguard_pike: {
    id: 'spear_vanguard_pike',
    name: 'Tombak Foton Vanguard',
    type: 'spear',
    typeLabel: 'Tombak (Melee)',
    rarity: 'intense',
    ptType: 'melee',
    minLevel: 3,
    attackBonus: 17,
    range: 6.4,
    attackSpeed: 0.50,
    critPct: 0.10,
    aoeRadius: 3.2,
    price: 380,
    desc: 'Tipe-B Intense: Tombak energi berjangkauan ekstra panjang yang menembus barisan musuh.',
    accentHex: '#34d399',
  },
  gun_nova_sniper: {
    id: 'gun_nova_sniper',
    name: 'Senapan Jitu Nova',
    type: 'gun',
    typeLabel: 'Senapan Jitu (Ranged)',
    rarity: 'intense',
    ptType: 'ranged',
    minLevel: 3,
    attackBonus: 16,
    range: 16.2,
    attackSpeed: 0.52,
    critPct: 0.18,
    price: 400,
    desc: 'Tipe-B Intense: Senapan rail jarak ekstrem dengan peluang tembakan kritikal sangat tinggi.',
    accentHex: '#60a5fa',
  },
  staff_isara_scepter: {
    id: 'staff_isara_scepter',
    name: 'Tongkat Agung Isara',
    type: 'staff',
    typeLabel: 'Tongkat (Force)',
    rarity: 'intense',
    ptType: 'force',
    minLevel: 3,
    attackBonus: 19,
    range: 14.0,
    attackSpeed: 0.52,
    critPct: 0.12,
    aoeRadius: 3.4,
    price: 410,
    desc: 'Tipe-B Intense: Tongkat suci berkristal ganda yang memicu ledakan Force area.',
    accentHex: '#c084fc',
  },
  launcher_omega_cannon: {
    id: 'launcher_omega_cannon',
    name: 'Meriam Orbital Omega',
    type: 'launcher',
    typeLabel: 'Peluncur Relik',
    rarity: 'relic',
    ptType: 'ranged',
    minLevel: 4,
    attackBonus: 26,
    range: 18.0,
    attackSpeed: 0.68,
    critPct: 0.14,
    aoeRadius: 5.8,
    price: 680,
    desc: 'Relik Legendaris: Meriam plasma kaliber berat dengan daya hancur ledakan paling dahsyat.',
    accentHex: '#f43f5e',
  },
  sword_leon_relic: {
    id: 'sword_leon_relic',
    name: 'Bilah Relik Aetherian',
    type: 'sword',
    typeLabel: 'Pedang Relik',
    rarity: 'relic',
    ptType: 'melee',
    minLevel: 4,
    attackBonus: 24,
    range: 5.8,
    attackSpeed: 0.37,
    critPct: 0.20,
    aoeRadius: 3.4,
    price: 660,
    desc: 'Relik Legendaris: Pedang peninggalan bangsa Aetherian dengan tebasan super cepat & mematikan.',
    accentHex: '#22d3ee',
  },
};

export function getWeaponById(id?: string | null, fallbackFaction: FactionId = 'iron'): WeaponItem {
  if (id && WEAPON_CATALOG[id]) return WEAPON_CATALOG[id];
  const defId = FACTION_CONFIGS[fallbackFaction].starterWeaponId;
  return WEAPON_CATALOG[defId] ?? WEAPON_CATALOG.sword_aether_blade;
}

export function getStarterWeaponIds(faction: FactionId): string[] {
  if (faction === 'iron') {
    return ['gun_rail_mk2', 'sword_aether_blade', 'launcher_siege_rocket'];
  }
  if (faction === 'terra') {
    return ['sword_aether_blade', 'gun_rail_mk2', 'axe_titan_cleaver'];
  }
  return ['staff_aether_crystal', 'bow_shadow_recurve', 'sword_aether_blade'];
}

export const CLASS_CONFIGS: Record<ClassId, ClassConfig> = {
  iron_striker: {
    id: 'iron_striker',
    faction: 'iron',
    name: 'Penembak Siege',
    promotedName: 'Striker Peluncur',
    roleLabel: 'Peluncur Jarak Jauh',
    recommendedWeapon: 'Peluncur Roket / Senapan Rail',
    shortDesc: 'Spesialis Siege Kit Mk-IV & peluncur plasma berat penghancur barisan.',
    bonusHp: 0,
    bonusEnergy: 15,
    bonusAttack: 6,
    bonusDefense: 2,
    bonusSpeed: 0,
    preferredPt: 'ranged',
    ultimateName: 'Barrage Orbital',
    ultimateDesc: 'Menembakkan rentetan 3 proyektil plasma orbital berdaya ledak masif.',
  },
  iron_warrior: {
    id: 'iron_warrior',
    faction: 'iron',
    name: 'Prajurit Baja',
    promotedName: 'Gladiator Sibernetik',
    roleLabel: 'Garda Depan Tank',
    recommendedWeapon: 'Kapak Ganda / Tombak Foton',
    shortDesc: 'Pelindung baja berat dengan HP tertinggi dan ketahanan benturan ekstrem.',
    bonusHp: 85,
    bonusEnergy: 0,
    bonusAttack: 4,
    bonusDefense: 8,
    bonusSpeed: -0.2,
    preferredPt: 'melee',
    ultimateName: 'Hantaman Seismik',
    ultimateDesc: 'Gelombang kejut baja radius besar yang memulihkan 20% HP saat mengenai musuh.',
  },
  iron_tech: {
    id: 'iron_tech',
    faction: 'iron',
    name: 'Teknisi Tempur',
    promotedName: 'Arsitek Perang',
    roleLabel: 'Taktis & Ekonomi',
    recommendedWeapon: 'Senapan Jitu / Peluncur',
    shortDesc: 'Ahli pertambangan dan kalibrasi senjata dengan energi besar & kecepatan gerak.',
    bonusHp: 30,
    bonusEnergy: 40,
    bonusAttack: 3,
    bonusDefense: 4,
    bonusSpeed: 0.8,
    preferredPt: 'ranged',
    ultimateName: 'Pulsa EMP Aether',
    ultimateDesc: 'Melepaskan pulsa elektromagnetik area luas yang merusak musuh & memulihkan Energi.',
  },
  terra_driver: {
    id: 'terra_driver',
    faction: 'terra',
    name: 'Pengendara MAU',
    promotedName: 'Komandan Armor',
    roleLabel: 'Pilot Unit MAU',
    recommendedWeapon: 'Senapan Rail / Busur Foton',
    shortDesc: 'Pilot andalan MAU Golem-X dengan kapasitas Perisai Mech paling tebal.',
    bonusHp: 35,
    bonusEnergy: 20,
    bonusAttack: 5,
    bonusDefense: 5,
    bonusSpeed: 0.2,
    preferredPt: 'ranged',
    ultimateName: 'Salvo Golem-X',
    ultimateDesc: 'Hujan roket & peluru vulcan 360° yang sekaligus mengisi ulang Perisai Mech.',
  },
  terra_knight: {
    id: 'terra_knight',
    faction: 'terra',
    name: 'Kesatria Federasi',
    promotedName: 'Berserker Terra',
    roleLabel: 'Petarung Jarak Dekat',
    recommendedWeapon: 'Pedang Plasma / Kapak Ganda',
    shortDesc: 'Serangan tebasan plasma agresif dengan keseimbangan daya tahan dan mobilitas.',
    bonusHp: 65,
    bonusEnergy: 10,
    bonusAttack: 7,
    bonusDefense: 5,
    bonusSpeed: 0.4,
    preferredPt: 'melee',
    ultimateName: 'Badai Bilah Terra',
    ultimateDesc: 'Putaran pedang plasma energi tinggi yang menghantam semua musuh di sekitar.',
  },
  terra_psion: {
    id: 'terra_psion',
    faction: 'terra',
    name: 'Psionik Federasi',
    promotedName: 'Cendekiawan Aether',
    roleLabel: 'Force & Dukungan',
    recommendedWeapon: 'Tongkat Force Aether',
    shortDesc: 'Menggabungkan teknologi Federasi dengan energi Force dan regenerasi tinggi.',
    bonusHp: 15,
    bonusEnergy: 50,
    bonusAttack: 6,
    bonusDefense: 2,
    bonusSpeed: 0.5,
    preferredPt: 'force',
    ultimateName: 'Kubah Aegis Suci',
    ultimateDesc: 'Ledakan Force emas yang merusak lawan dan memulihkan 35% HP secara instan.',
  },
  astral_grazier: {
    id: 'astral_grazier',
    faction: 'astral',
    name: 'Pemanggil Spiritus',
    promotedName: 'Arch-Grazier',
    roleLabel: 'Pengendali Spiritus',
    recommendedWeapon: 'Tongkat Agung Isara',
    shortDesc: 'Memperkuat entitas Spiritus Isara dengan cadangan energi Force terdalam.',
    bonusHp: 20,
    bonusEnergy: 45,
    bonusAttack: 6,
    bonusDefense: 2,
    bonusSpeed: 0.3,
    preferredPt: 'force',
    ultimateName: 'Panggilan Bintang',
    ultimateDesc: 'Memanggil badai energi Spiritus yang meledak di sekitar target & memperpanjang Guardian.',
  },
  astral_templar: {
    id: 'astral_templar',
    faction: 'astral',
    name: 'Kesatria Gelap',
    promotedName: 'Templar Astral',
    roleLabel: 'Bilah Force Kritis',
    recommendedWeapon: 'Pedang Obsidian / Tombak Foton',
    shortDesc: 'Prajurit pedang sihir dengan serangan kritikal mematikan dan zirah obsidian.',
    bonusHp: 60,
    bonusEnergy: 15,
    bonusAttack: 7,
    bonusDefense: 5,
    bonusSpeed: 0.4,
    preferredPt: 'melee',
    ultimateName: 'Tebasan Gerhana',
    ultimateDesc: 'Serangan Force-Melee menghancurkan pertahanan lawan dalam radius besar.',
  },
  astral_ranger: {
    id: 'astral_ranger',
    faction: 'astral',
    name: 'Pemanah Bayangan',
    promotedName: 'Infiltrator Aether',
    roleLabel: 'Penembak Jitu Cepat',
    recommendedWeapon: 'Busur Foton / Senapan Jitu',
    shortDesc: 'Gerakan paling lincah di Planet Aetheris dengan serangan jarak jauh presisi.',
    bonusHp: 15,
    bonusEnergy: 20,
    bonusAttack: 7,
    bonusDefense: 2,
    bonusSpeed: 1.0,
    preferredPt: 'ranged',
    ultimateName: 'Hujan Panah Foton',
    ultimateDesc: 'Rentetan proyektil foton berkecepatan tinggi dengan peluang kritikal berlipat.',
  },
};

export function getClassesForFaction(faction: FactionId): ClassConfig[] {
  return Object.values(CLASS_CONFIGS).filter((c) => c.faction === faction);
}

export function getCharacterJobTitle(
  faction: FactionId,
  classId: ClassId | null,
  promoted: boolean,
): string {
  if (!classId || !CLASS_CONFIGS[classId]) {
    return `Rekrut ${FACTION_CONFIGS[faction].name.split(' ')[0]}`;
  }
  const cls = CLASS_CONFIGS[classId];
  return promoted ? cls.promotedName : cls.name;
}

export function canChooseFirstJob(level: number, classId: ClassId | null): boolean {
  return level >= JOB_SELECT_LEVEL && !classId;
}

export function canPromoteSecondJob(
  level: number,
  classId: ClassId | null,
  promoted: boolean,
): boolean {
  return level >= JOB_PROMOTE_LEVEL && Boolean(classId) && !promoted;
}

export const MILITARY_RANKS: MilitaryRank[] = [
  { id: 'recruit', name: 'Rekrut', minCpt: 0, atkBonusPct: 0, defBonusPct: 0, badgeColor: '#94a3b8' },
  { id: 'corporal', name: 'Kopral', minCpt: 250, atkBonusPct: 0.04, defBonusPct: 0.04, badgeColor: '#38bdf8' },
  { id: 'sergeant', name: 'Sersan', minCpt: 750, atkBonusPct: 0.08, defBonusPct: 0.07, badgeColor: '#34d399' },
  { id: 'captain', name: 'Kapten', minCpt: 1600, atkBonusPct: 0.13, defBonusPct: 0.11, badgeColor: '#facc15' },
  { id: 'commander', name: 'Komandan', minCpt: 3000, atkBonusPct: 0.18, defBonusPct: 0.16, badgeColor: '#f97316' },
  { id: 'archon', name: 'Kandidat Archon', minCpt: 5500, atkBonusPct: 0.25, defBonusPct: 0.22, badgeColor: '#e879f9' },
];

export function getMilitaryRank(cpt: number): MilitaryRank {
  let rank = MILITARY_RANKS[0];
  for (const r of MILITARY_RANKS) {
    if (cpt >= r.minCpt) rank = r;
  }
  return rank;
}

export const ELEMENTAL_ACCESSORIES: Record<string, AccessoryItem> = {
  amulet_magma: {
    id: 'amulet_magma',
    name: 'Amulet Magma Belpheron',
    slot: 'amulet',
    rarity: 'legendary',
    atkPct: 0.16,
    defFlat: 6,
    critPct: 0.05,
    desc: 'Relik Pit Boss Belpheron: +16% Serangan, +6 Pertahanan, +5% Kritis.',
  },
  ring_kalliana: {
    id: 'ring_kalliana',
    name: 'Cincin Aether Kalliana',
    slot: 'ring',
    rarity: 'legendary',
    atkPct: 0.10,
    defFlat: 10,
    critPct: 0.12,
    desc: 'Relik Pit Boss Kalliana: +10% Serangan, +10 Pertahanan, +12% Kritis.',
  },
  ring_cartella: {
    id: 'ring_cartella',
    name: 'Cincin Kristal Cartella',
    slot: 'ring',
    rarity: 'rare',
    atkPct: 0.06,
    defFlat: 4,
    critPct: 0.05,
    desc: 'Cincin elemental langka: +6% Serangan, +4 Pertahanan, +5% Kritis.',
  },
  amulet_vanguard: {
    id: 'amulet_vanguard',
    name: 'Amulet Garda Inti',
    slot: 'amulet',
    rarity: 'epic',
    atkPct: 0.08,
    defFlat: 12,
    critPct: 0.03,
    desc: 'Amulet perang Crag Basin: +8% Serangan, +12 Pertahanan, +3% Kritis.',
  },
};

export const MERCHANT_PRICES = {
  hpPotion: 35,
  fpPotion: 30,
  stabilizer: 95,
  sellLootCore: 45,
};

export function createDefaultInventory(faction: FactionId = 'iron'): InventoryState {
  return {
    primeOre: 2,
    batuTempa: 1,
    talikFavor: 1,
    credits: 220,
    hpPotions: 5,
    fpPotions: 5,
    stabilizers: 1,
    lootCores: 0,
    weapons: getStarterWeaponIds(faction),
    accessories: [],
  };
}

export function normalizeInventory(
  raw?: Partial<InventoryState>,
  faction: FactionId = 'iron',
): InventoryState {
  const def = createDefaultInventory(faction);
  if (!raw) return def;
  const starterWeapons = getStarterWeaponIds(faction);
  const rawWeapons = Array.isArray(raw.weapons)
    ? raw.weapons.filter((id) => Boolean(WEAPON_CATALOG[id]))
    : [];
  const weapons = rawWeapons.length > 0 ? rawWeapons : starterWeapons;
  return {
    primeOre: raw.primeOre ?? def.primeOre,
    batuTempa: raw.batuTempa ?? def.batuTempa,
    talikFavor: raw.talikFavor ?? def.talikFavor,
    credits: raw.credits ?? def.credits,
    hpPotions: raw.hpPotions ?? def.hpPotions,
    fpPotions: raw.fpPotions ?? def.fpPotions,
    stabilizers: raw.stabilizers ?? def.stabilizers,
    lootCores: raw.lootCores ?? def.lootCores,
    weapons,
    accessories: Array.isArray(raw.accessories) ? raw.accessories : [],
  };
}

export const FACTION_CONFIGS: Record<FactionId, FactionConfig> = {
  iron: {
    id: 'iron',
    name: 'Iron Dominion',
    baseName: 'Iron Bastion',
    archetypeLabel: 'Kekaisaran Cyborg Peluncur Siege',
    leaderTitle: 'Konsul Agung Besi',
    currencyName: 'CP-Besi',
    armorSetName: 'Exo-Frame Titanium Mk-IV',
    boosterName: 'Jet-Pack Reaktor Besi',
    offhandName: 'Perisai Aegis Baja',
    shortDesc:
      'Tubuh mekanis penuh dengan pertahanan baja tertinggi dan Kit Pengepungan peluncur rail jarak jauh.',
    loreChronicle:
      'Warga Iron Dominion mengunggah kesadaran mereka ke rangka sibernetika murni demi bertahan di kerasnya sektor Aetheris. Tanpa kenal rasa takut, pasukan Peluncur mereka menghancurkan formasi musuh dari jarak ekstrem.',
    tacticalStrengths: [
      'HP & Pertahanan Baja tertinggi di antara ketiga bangsa',
      'Mode Pengepungan [1] membuka meriam bahu 3× jarak & ledakan area',
      'Cocok untuk gaya main Peluncur Artileri, Senapan Rail, atau Tank Baja',
    ],
    accentHex: '#f97316',
    secondaryHex: '#64748b',
    colorNum: 0x3b4859,
    emissiveNum: 0xf97316,
    spawnPos: { x: -48, z: -35 },
    spawnFacing: Math.atan2(48, 35),
    defaultClassId: 'iron_striker',
    starterWeaponId: 'gun_rail_mk2',
    baseStats: {
      maxHp: 340,
      maxEnergy: 120,
      attack: 24,
      defense: 16,
      speed: 9.2,
      attackRange: 6.5,
      attackPtType: 'ranged',
    },
    skills: {
      s1: {
        name: 'Siege Kit Mk-IV',
        shortDesc: 'Mengunci posisi, membuka peluncur bahu: 3× jarak & ledakan plasma area.',
        energyCost: 15,
        cooldown: 3,
      },
      s2: {
        name: 'Meriam Rail Plasma',
        shortDesc: 'Tembakan railgun berdaya hancur tinggi yang meledak di area luas.',
        energyCost: 30,
        cooldown: 8,
      },
      s3: {
        name: 'Overclock Reaktor',
        shortDesc: 'Memacu reaktor sibernetika: kecepatan & daya serang +35% selama 10 dtk.',
        energyCost: 25,
        cooldown: 16,
      },
    },
  },
  terra: {
    id: 'terra',
    name: 'Terra Union',
    baseName: 'Terra Citadel',
    archetypeLabel: 'Federasi Pilot MAU Golem-X',
    leaderTitle: 'Komandan Federasi',
    currencyName: 'Dalet',
    armorSetName: 'Zirah Tempur Federasi',
    boosterName: 'Thruster Ion Ganda',
    offhandName: 'Kunci Unit MAU Golem-X',
    shortDesc:
      'Federasi taktis seimbang dengan teknologi pemanggilan unit robot tempur MAU Golem-X berperisai.',
    loreChronicle:
      'Kaum penjelajah manusia di Terra Union memadukan rekayasa mekanis dan kecerdikan taktis. Unit lapis baja raksasa MAU Golem-X menjadi ujung tombak mereka saat menerobos blokade Crag Basin.',
    tacticalStrengths: [
      'Statistik paling seimbang antara serangan fisik, senjata api, & Force',
      'Memanggil & mengendarai Battle Mech MAU [1] dengan bilah Perisai terpisah',
      'Cocok untuk gaya main serba guna: Pilot Mech, Berserker, atau Psionik',
    ],
    accentHex: '#eab308',
    secondaryHex: '#b45309',
    colorNum: 0x9a6b32,
    emissiveNum: 0xfacc15,
    spawnPos: { x: 48, z: -35 },
    spawnFacing: Math.atan2(-48, 35),
    defaultClassId: 'terra_driver',
    starterWeaponId: 'sword_aether_blade',
    baseStats: {
      maxHp: 280,
      maxEnergy: 130,
      attack: 25,
      defense: 12,
      speed: 10.0,
      attackRange: 5.5,
      attackPtType: 'melee',
    },
    skills: {
      s1: {
        name: 'MAU Golem-X',
        shortDesc: 'Memanggil & mengendarai Battle Mech MAU dengan bilah Perisai terpisah.',
        energyCost: 25,
        cooldown: 10,
      },
      s2: {
        name: 'Rentetan Roket Kinetik',
        shortDesc: 'Menembakkan salvo roket & meriam gatling yang menghantam musuh.',
        energyCost: 28,
        cooldown: 7.5,
      },
      s3: {
        name: 'Generator Turbo',
        shortDesc: 'Mengaktifkan generator daya: kecepatan & serangan +35% selama 10 dtk.',
        energyCost: 25,
        cooldown: 15,
      },
    },
  },
  astral: {
    id: 'astral',
    name: 'Astral Order',
    baseName: 'Astral Sanctuary',
    archetypeLabel: 'Aliansi Pemanggil Spiritus Force',
    leaderTitle: 'Archon Dewan Suci',
    currencyName: 'Disen',
    armorSetName: 'Jubah Nano-Obsidian Suci',
    boosterName: 'Sayap Cahaya Aether',
    offhandName: 'Relik Pemanggil Spiritus',
    shortDesc:
      'Penguasa energi Force tertinggi yang memanggil entitas Spiritus Astral untuk bertarung mandiri.',
    loreChronicle:
      'Dipandu keyakinan spiritual kuno terhadap cahaya Aether, bangsa Astral Order menyalurkan energi Force murni dan memanggil penjaga dimensi Spiritus Isara untuk membela menara suci mereka.',
    tacticalStrengths: [
      'Daya serang Force & kapasitas Energi (FP) tertinggi di Planet Aetheris',
      'Memanggil Spiritus Isara [1] yang otomatis mengikuti & menghancurkan musuh',
      'Gerakan paling lincah — ideal untuk Penyihir Force, Pemanggil, atau Pemanah',
    ],
    accentHex: '#22d3ee',
    secondaryHex: '#e879f9',
    colorNum: 0x312e59,
    emissiveNum: 0x22d3ee,
    spawnPos: { x: 0, z: 55 },
    spawnFacing: Math.PI,
    defaultClassId: 'astral_grazier',
    starterWeaponId: 'staff_aether_crystal',
    baseStats: {
      maxHp: 235,
      maxEnergy: 170,
      attack: 31,
      defense: 8,
      speed: 10.4,
      attackRange: 10.5,
      attackPtType: 'force',
    },
    skills: {
      s1: {
        name: 'Spiritus Isara',
        shortDesc: 'Memanggil Astral Guardian bersayap cahaya yang menyerang musuh otomatis.',
        energyCost: 35,
        cooldown: 14,
      },
      s2: {
        name: 'Nova Aether',
        shortDesc: 'Melepaskan ledakan Force bintang yang menghancurkan kelompok musuh.',
        energyCost: 35,
        cooldown: 7,
      },
      s3: {
        name: 'Resonansi Kuasa',
        shortDesc: 'Memperkuat aliran Force & kecepatan gerak +35% selama 10 dtk.',
        energyCost: 25,
        cooldown: 15,
      },
    },
  },
};

export const WEAPON_UPGRADE_TIERS: WeaponUpgradeTier[] = [
  {
    level: 0,
    successRate: 1.0,
    downgradeChance: 0,
    breakChance: 0,
    batuCost: 0,
    creditCost: 0,
    damageMultiplier: 1.0,
    armorDefenseBonus: 0,
    armorHpBonus: 0,
    auraHex: '#94a3b8',
    auraColorNum: 0x64748b,
    auraLabel: 'Standar',
    hasPointLight: false,
  },
  {
    level: 1,
    successRate: 0.95,
    downgradeChance: 0.0,
    breakChance: 0.0,
    batuCost: 1,
    creditCost: 50,
    damageMultiplier: 1.12,
    armorDefenseBonus: 4,
    armorHpBonus: 35,
    auraHex: '#60a5fa',
    auraColorNum: 0x3b82f6,
    auraLabel: '+1 Biru Baja',
    hasPointLight: false,
  },
  {
    level: 2,
    successRate: 0.85,
    downgradeChance: 0.2,
    breakChance: 0.0,
    batuCost: 1,
    creditCost: 90,
    damageMultiplier: 1.26,
    armorDefenseBonus: 9,
    armorHpBonus: 75,
    auraHex: '#38bdf8',
    auraColorNum: 0x0ea5e9,
    auraLabel: '+2 Kilau Sian',
    hasPointLight: false,
  },
  {
    level: 3,
    successRate: 0.75,
    downgradeChance: 0.35,
    breakChance: 0.0,
    batuCost: 2,
    creditCost: 150,
    damageMultiplier: 1.42,
    armorDefenseBonus: 15,
    armorHpBonus: 120,
    auraHex: '#34d399',
    auraColorNum: 0x10b981,
    auraLabel: '+3 Zamrud Aether',
    hasPointLight: false,
  },
  {
    level: 4,
    successRate: 0.60,
    downgradeChance: 0.45,
    breakChance: 0.15,
    batuCost: 2,
    creditCost: 240,
    damageMultiplier: 1.62,
    armorDefenseBonus: 22,
    armorHpBonus: 175,
    auraHex: '#fbbf24',
    auraColorNum: 0xf59e0b,
    auraLabel: '+4 Bara Emas',
    hasPointLight: true,
  },
  {
    level: 5,
    successRate: 0.45,
    downgradeChance: 0.45,
    breakChance: 0.25,
    batuCost: 3,
    creditCost: 360,
    damageMultiplier: 1.85,
    armorDefenseBonus: 30,
    armorHpBonus: 240,
    auraHex: '#fb7185',
    auraColorNum: 0xf43f5e,
    auraLabel: '+5 Delima Kritis',
    hasPointLight: true,
  },
  {
    level: 6,
    successRate: 0.32,
    downgradeChance: 0.40,
    breakChance: 0.35,
    batuCost: 3,
    creditCost: 520,
    damageMultiplier: 2.12,
    armorDefenseBonus: 40,
    armorHpBonus: 320,
    auraHex: '#e879f9',
    auraColorNum: 0xd946ef,
    auraLabel: '+6 Plasma Violet',
    hasPointLight: true,
  },
  {
    level: 7,
    successRate: 0.22,
    downgradeChance: 0.35,
    breakChance: 0.45,
    batuCost: 4,
    creditCost: 750,
    damageMultiplier: 2.48,
    armorDefenseBonus: 54,
    armorHpBonus: 430,
    auraHex: '#22d3ee',
    auraColorNum: 0x00ffff,
    auraLabel: '+7 Legenda Aetheris',
    hasPointLight: true,
  },
];

export function distanceToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
  const cx = ax + t * vx;
  const cz = az + t * vz;
  return Math.hypot(px - cx, pz - cz);
}

export function roadFactorAt(x: number, z: number): number {
  const dIron = distanceToSegment2D(x, z, BASE_POSITIONS.iron.x, BASE_POSITIONS.iron.z, 0, 0);
  const dTerra = distanceToSegment2D(x, z, BASE_POSITIONS.terra.x, BASE_POSITIONS.terra.z, 0, 0);
  const dAstral = distanceToSegment2D(x, z, BASE_POSITIONS.astral.x, BASE_POSITIONS.astral.z, 0, 0);
  const minD = Math.min(dIron, dTerra, dAstral);
  if (minD >= 6.5) return 0;
  if (minD <= 3.0) return 1;
  return 1 - (minD - 3.0) / 3.5;
}

export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);

  const wave =
    Math.sin(x * 0.055) * Math.cos(z * 0.055) * 2.1 +
    Math.sin(x * 0.12 + z * 0.08) * 0.75 +
    Math.cos(x * 0.03 - z * 0.04) * 1.2;

  let h = wave;

  if (r < 34) {
    const craterT = Math.min(1, r / 24);
    const craterFloor = -2.2 * (1 - craterT * craterT);
    const rimBump = Math.exp(-Math.pow((r - 27) / 4.2, 2)) * 3.1;
    h = h * 0.25 + craterFloor + rimBump;
  }

  const road = roadFactorAt(x, z);
  if (road > 0) {
    const targetRoadH = r < 24 ? -1.4 * (1 - (r / 24) * (r / 24)) : 0.4;
    h = h * (1 - road * 0.78) + targetRoadH * (road * 0.78);
  }

  const dIron = Math.hypot(x - BASE_POSITIONS.iron.x, z - BASE_POSITIONS.iron.z);
  const dTerra = Math.hypot(x - BASE_POSITIONS.terra.x, z - BASE_POSITIONS.terra.z);
  const dAstral = Math.hypot(x - BASE_POSITIONS.astral.x, z - BASE_POSITIONS.astral.z);
  const minBaseD = Math.min(dIron, dTerra, dAstral);
  if (minBaseD < 24) {
    const blend = minBaseD <= 15 ? 1 : 1 - (minBaseD - 15) / 9;
    const smooth = blend * blend * (3 - 2 * blend);
    h = h * (1 - smooth) + 2.2 * smooth;
  }

  if (r > WORLD_PLAYABLE_RADIUS - 6) {
    const t = (r - (WORLD_PLAYABLE_RADIUS - 6)) / 26;
    const ridgeNoise = 1 + 0.35 * Math.sin(Math.atan2(z, x) * 9 + r * 0.08);
    h += Math.min(26, t * t * 18 * ridgeNoise);
  }

  return h;
}

export function getRegionAt(x: number, z: number): RegionId {
  const r = Math.hypot(x, z);
  if (r < 27) return 'crag_basin';

  const dIron = Math.hypot(x - BASE_POSITIONS.iron.x, z - BASE_POSITIONS.iron.z);
  if (dIron < 23) return 'iron_bastion';

  const dTerra = Math.hypot(x - BASE_POSITIONS.terra.x, z - BASE_POSITIONS.terra.z);
  if (dTerra < 23) return 'terra_citadel';

  const dAstral = Math.hypot(x - BASE_POSITIONS.astral.x, z - BASE_POSITIONS.astral.z);
  if (dAstral < 23) return 'astral_sanctuary';

  return 'mid_wilds';
}

export function xpForNextLevel(level: number): number {
  return Math.round(100 * Math.pow(1.32, Math.max(0, level - 1)));
}

export function ptXpForNextLevel(ptLevel: number): number {
  return Math.round(35 + ptLevel * 22);
}

export function gainCharacterXp(
  level: number,
  xp: number,
  amount: number,
): { level: number; xp: number; leveledUp: boolean; levelsGained: number } {
  let curLevel = level;
  let curXp = xp + Math.max(0, amount);
  let levelsGained = 0;

  while (curXp >= xpForNextLevel(curLevel) && curLevel < 50) {
    curXp -= xpForNextLevel(curLevel);
    curLevel += 1;
    levelsGained += 1;
  }

  return {
    level: curLevel,
    xp: Math.round(curXp),
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function gainPt(
  pt: PtStats,
  ptXp: PtXp,
  type: PtType,
  amount: number,
): { pt: PtStats; ptXp: PtXp; leveledUp: boolean } {
  const nextPt = { ...pt };
  const nextPtXp = { ...ptXp };
  nextPtXp[type] += Math.max(0, amount);
  let leveledUp = false;

  while (nextPtXp[type] >= ptXpForNextLevel(nextPt[type]) && nextPt[type] < 99) {
    nextPtXp[type] -= ptXpForNextLevel(nextPt[type]);
    nextPt[type] += 1;
    leveledUp = true;
  }

  return { pt: nextPt, ptXp: nextPtXp, leveledUp };
}

export function getWeaponTier(weaponLevel: number): WeaponUpgradeTier {
  const idx = Math.max(0, Math.min(WEAPON_UPGRADE_TIERS.length - 1, Math.round(weaponLevel)));
  return WEAPON_UPGRADE_TIERS[idx];
}

export function calculateCombatPower(
  faction: FactionId,
  level: number,
  pt: PtStats,
  weaponLevel: number,
  hasWarBuff: boolean,
  opts?: {
    classId?: ClassId | null;
    promoted?: boolean;
    armorLevel?: number;
    cpt?: number;
    equippedWeaponId?: string;
    equippedRing?: AccessoryItem | null;
    equippedAmulet?: AccessoryItem | null;
  },
): number {
  const cfg = FACTION_CONFIGS[faction];
  const cls = opts?.classId ? CLASS_CONFIGS[opts.classId] : null;
  const weapon = getWeaponById(opts?.equippedWeaponId, faction);
  const wTier = getWeaponTier(weaponLevel);
  const aTier = getWeaponTier(opts?.armorLevel ?? 0);
  const rank = getMilitaryRank(opts?.cpt ?? 0);
  const accAtkPct = (opts?.equippedRing?.atkPct ?? 0) + (opts?.equippedAmulet?.atkPct ?? 0);
  const accDef = (opts?.equippedRing?.defFlat ?? 0) + (opts?.equippedAmulet?.defFlat ?? 0);
  const promoMult = opts?.promoted ? 1.15 : 1.0;

  const atkPt = pt[weapon.ptType];
  const rawAttack =
    (cfg.baseStats.attack + (cls?.bonusAttack ?? 0) + weapon.attackBonus + level * 3.5 + atkPt * 2.4) *
    wTier.damageMultiplier *
    (1 + rank.atkBonusPct + accAtkPct) *
    promoMult;
  const rawDefense =
    (cfg.baseStats.defense +
      (cls?.bonusDefense ?? 0) +
      level * 1.8 +
      pt.defense * 1.9 +
      aTier.armorDefenseBonus +
      accDef) *
    (1 + rank.defBonusPct) *
    promoMult;
  const buffMult = hasWarBuff ? 1.2 : 1.0;
  return Math.round((rawAttack * 2.2 + rawDefense * 1.5) * buffMult);
}

export function calculateDamage(params: {
  faction: FactionId;
  level: number;
  pt: PtStats;
  weaponLevel: number;
  skillMultiplier: number;
  attackPtType: PtType;
  targetDefense: number;
  classId?: ClassId | null;
  promoted?: boolean;
  cpt?: number;
  equippedWeaponId?: string;
  equippedRing?: AccessoryItem | null;
  equippedAmulet?: AccessoryItem | null;
  siegeActive?: boolean;
  mechActive?: boolean;
  buffActive?: boolean;
  warBuffActive?: boolean;
  critRoll?: number;
}): { damage: number; isCrit: boolean } {
  const cfg = FACTION_CONFIGS[params.faction];
  const cls = params.classId ? CLASS_CONFIGS[params.classId] : null;
  const weapon = getWeaponById(params.equippedWeaponId, params.faction);
  const tier = getWeaponTier(params.weaponLevel);
  const rank = getMilitaryRank(params.cpt ?? 0);
  const accAtkPct = (params.equippedRing?.atkPct ?? 0) + (params.equippedAmulet?.atkPct ?? 0);
  const accCritPct = (params.equippedRing?.critPct ?? 0) + (params.equippedAmulet?.critPct ?? 0);

  const ptBonus = params.pt[params.attackPtType] * 2.2;
  let dmg =
    (cfg.baseStats.attack + (cls?.bonusAttack ?? 0) + weapon.attackBonus + params.level * 3.2 + ptBonus) *
    tier.damageMultiplier;
  dmg *= 1 + rank.atkBonusPct + accAtkPct;
  if (params.promoted) dmg *= 1.15;
  dmg *= params.skillMultiplier;
  if (params.siegeActive) dmg *= 1.65;
  if (params.mechActive) dmg *= 1.35;
  if (params.buffActive) dmg *= 1.35;
  if (params.warBuffActive) dmg *= 1.2;

  const roll = params.critRoll ?? Math.random();
  const critChance = Math.min(
    0.72,
    0.10 + weapon.critPct + Math.min(0.25, params.pt[params.attackPtType] * 0.005) + accCritPct,
  );
  const isCrit = roll < critChance;
  if (isCrit) dmg *= 1.55;

  const mitigation = Math.max(0.25, 1 - params.targetDefense / (params.targetDefense + 85));
  return {
    damage: Math.max(4, Math.round(dmg * mitigation)),
    isCrit,
  };
}

export function buyWeaponFromShop(
  inventory: InventoryState,
  weaponId: string,
): { ok: boolean; inventory: InventoryState; message: string } {
  const weapon = WEAPON_CATALOG[weaponId];
  if (!weapon) {
    return { ok: false, inventory, message: 'Senjata tidak ditemukan di katalog.' };
  }
  if (inventory.weapons.includes(weaponId)) {
    return { ok: false, inventory, message: `${weapon.name} sudah ada di dalam Tas.` };
  }
  if (inventory.credits < weapon.price) {
    return {
      ok: false,
      inventory,
      message: `Mata uang tidak cukup! Butuh ${weapon.price} untuk membeli ${weapon.name}.`,
    };
  }
  return {
    ok: true,
    inventory: {
      ...inventory,
      credits: inventory.credits - weapon.price,
      weapons: [...inventory.weapons, weaponId],
    },
    message: `Membeli ${weapon.name} (-${weapon.price})! Buka Tas [I] untuk memasangnya.`,
  };
}

export function refinePrimeOre(
  inventory: InventoryState,
  batches = 1,
  talikKind: 'ignis' | 'favor' = 'ignis',
): { ok: boolean; inventory: InventoryState; refinedCount: number; message: string } {
  const orePerStone = 2;
  const maxPossible = Math.floor(inventory.primeOre / orePerStone);
  const count = Math.min(Math.max(1, batches), maxPossible);
  if (count <= 0) {
    return {
      ok: false,
      inventory,
      refinedCount: 0,
      message: 'Butuh minimal 2 Prime Ore untuk memurnikan 1 Batu Talik.',
    };
  }
  const next: InventoryState = {
    ...inventory,
    primeOre: inventory.primeOre - count * orePerStone,
    batuTempa: talikKind === 'ignis' ? inventory.batuTempa + count : inventory.batuTempa,
    talikFavor: talikKind === 'favor' ? inventory.talikFavor + count : inventory.talikFavor,
  };
  const stoneName = talikKind === 'ignis' ? 'Talik Ignis (Senjata)' : 'Talik Favor (Zirah)';
  return {
    ok: true,
    inventory: next,
    refinedCount: count,
    message: `Berhasil memurnikan ${count * orePerStone} Prime Ore menjadi ${count} ${stoneName}.`,
  };
}

export interface UpgradeOutcome {
  ok: boolean;
  outcome: 'insufficient' | 'maxed' | 'success' | 'unchanged' | 'downgraded' | 'broken';
  newWeaponLevel: number;
  inventory: InventoryState;
  message: string;
}

export const STABILIZER_COST = 80;

export function attemptWeaponUpgrade(
  currentLevel: number,
  inventory: InventoryState,
  rng: () => number = Math.random,
  useStabilizer = false,
): UpgradeOutcome {
  if (currentLevel >= 7) {
    return {
      ok: false,
      outcome: 'maxed',
      newWeaponLevel: 7,
      inventory,
      message: 'Senjata sudah mencapai batas legendaris +7 (7 Slot Talik Penuh)!',
    };
  }

  const nextTier = getWeaponTier(currentLevel + 1);
  const consumeStockStab = useStabilizer && inventory.stabilizers > 0;
  const extraCredit = useStabilizer && !consumeStockStab ? STABILIZER_COST : 0;
  const totalCredits = nextTier.creditCost + extraCredit;
  if (inventory.batuTempa < nextTier.batuCost || inventory.credits < totalCredits) {
    return {
      ok: false,
      outcome: 'insufficient',
      newWeaponLevel: currentLevel,
      inventory,
      message: `Butuh ${nextTier.batuCost} Talik Ignis dan ${totalCredits} Mata Uang untuk menempa ke +${nextTier.level}.`,
    };
  }

  const nextInv: InventoryState = {
    ...inventory,
    batuTempa: inventory.batuTempa - nextTier.batuCost,
    credits: inventory.credits - totalCredits,
    stabilizers: consumeStockStab ? inventory.stabilizers - 1 : inventory.stabilizers,
  };

  const successRoll = rng();
  if (successRoll < nextTier.successRate) {
    return {
      ok: true,
      outcome: 'success',
      newWeaponLevel: nextTier.level,
      inventory: nextInv,
      message: `Tempa Talik Ignis BERHASIL! Senjata meningkat ke +${nextTier.level} (${nextTier.auraLabel}).`,
    };
  }

  const riskScale = useStabilizer ? 0.5 : 1.0;
  const breakChance = nextTier.breakChance * riskScale;
  const downgradeChance = nextTier.downgradeChance * riskScale;
  const penaltyRoll = rng();
  if (penaltyRoll < breakChance) {
    return {
      ok: true,
      outcome: 'broken',
      newWeaponLevel: 0,
      inventory: nextInv,
      message: `Tempa GAGAL KRITIS! Kristal Talik pecah dan tingkat senjata kembali ke +0.`,
    };
  }
  if (penaltyRoll < breakChance + downgradeChance && currentLevel > 0) {
    const down = currentLevel - 1;
    return {
      ok: true,
      outcome: 'downgraded',
      newWeaponLevel: down,
      inventory: nextInv,
      message: `Tempa GAGAL! Resonansi Talik menurun, tingkat senjata turun ke +${down}.`,
    };
  }

  return {
    ok: true,
    outcome: 'unchanged',
    newWeaponLevel: currentLevel,
    inventory: nextInv,
    message: useStabilizer
      ? `Tempa gagal, namun Katalis Stabilizer menyelamatkan senjata di +${currentLevel}!`
      : `Tempa gagal, namun struktur senjata bertahan di +${currentLevel}.`,
  };
}

export function attemptArmorUpgrade(
  currentLevel: number,
  inventory: InventoryState,
  rng: () => number = Math.random,
  useStabilizer = false,
): UpgradeOutcome {
  if (currentLevel >= 7) {
    return {
      ok: false,
      outcome: 'maxed',
      newWeaponLevel: 7,
      inventory,
      message: 'Zirah sudah mencapai tingkat Legendaris +7 (7 Slot Talik Favor)!',
    };
  }

  const nextTier = getWeaponTier(currentLevel + 1);
  const consumeStockStab = useStabilizer && inventory.stabilizers > 0;
  const extraCredit = useStabilizer && !consumeStockStab ? STABILIZER_COST : 0;
  const totalCredits = Math.round(nextTier.creditCost * 0.85) + extraCredit;
  if (inventory.talikFavor < nextTier.batuCost || inventory.credits < totalCredits) {
    return {
      ok: false,
      outcome: 'insufficient',
      newWeaponLevel: currentLevel,
      inventory,
      message: `Butuh ${nextTier.batuCost} Talik Favor dan ${totalCredits} Mata Uang untuk menempa Zirah ke +${nextTier.level}.`,
    };
  }

  const nextInv: InventoryState = {
    ...inventory,
    talikFavor: inventory.talikFavor - nextTier.batuCost,
    credits: inventory.credits - totalCredits,
    stabilizers: consumeStockStab ? inventory.stabilizers - 1 : inventory.stabilizers,
  };

  const successRoll = rng();
  if (successRoll < nextTier.successRate + 0.04) {
    return {
      ok: true,
      outcome: 'success',
      newWeaponLevel: nextTier.level,
      inventory: nextInv,
      message: `Tempa Talik Favor BERHASIL! Zirah meningkat ke +${nextTier.level} (+${nextTier.armorDefenseBonus} Def, +${nextTier.armorHpBonus} HP).`,
    };
  }

  const riskScale = useStabilizer ? 0.5 : 1.0;
  const breakChance = nextTier.breakChance * riskScale;
  const downgradeChance = nextTier.downgradeChance * riskScale;
  const penaltyRoll = rng();
  if (penaltyRoll < breakChance) {
    return {
      ok: true,
      outcome: 'broken',
      newWeaponLevel: 0,
      inventory: nextInv,
      message: `Tempa Zirah GAGAL KRITIS! Kristal Favor pecah, Zirah kembali ke +0.`,
    };
  }
  if (penaltyRoll < breakChance + downgradeChance && currentLevel > 0) {
    const down = currentLevel - 1;
    return {
      ok: true,
      outcome: 'downgraded',
      newWeaponLevel: down,
      inventory: nextInv,
      message: `Tempa Zirah GAGAL! Tingkat zirah turun ke +${down}.`,
    };
  }

  return {
    ok: true,
    outcome: 'unchanged',
    newWeaponLevel: currentLevel,
    inventory: nextInv,
    message: `Tempa Zirah gagal, namun struktur zirah bertahan di +${currentLevel}.`,
  };
}

export function buyMerchantItem(
  inventory: InventoryState,
  item: 'hpPotion' | 'fpPotion' | 'stabilizer',
  qty = 1,
): { ok: boolean; inventory: InventoryState; message: string } {
  const unitCost = MERCHANT_PRICES[item];
  const cost = unitCost * qty;
  if (inventory.credits < cost) {
    return {
      ok: false,
      inventory,
      message: `Mata uang tidak cukup! Butuh ${cost} untuk membeli ${qty}× item ini.`,
    };
  }
  const next: InventoryState = {
    ...inventory,
    credits: inventory.credits - cost,
    hpPotions: item === 'hpPotion' ? inventory.hpPotions + qty : inventory.hpPotions,
    fpPotions: item === 'fpPotion' ? inventory.fpPotions + qty : inventory.fpPotions,
    stabilizers: item === 'stabilizer' ? inventory.stabilizers + qty : inventory.stabilizers,
  };
  const label =
    item === 'hpPotion' ? 'Ramuan HP' : item === 'fpPotion' ? 'Ramuan Energi' : 'Katalis Stabilizer';
  return {
    ok: true,
    inventory: next,
    message: `Membeli ${qty}× ${label} (-${cost}).`,
  };
}

export function sellAllLootCores(
  inventory: InventoryState,
): { ok: boolean; inventory: InventoryState; earned: number; message: string } {
  if (inventory.lootCores <= 0) {
    return { ok: false, inventory, earned: 0, message: 'Tidak ada Inti Monster untuk dijual.' };
  }
  const earned = inventory.lootCores * MERCHANT_PRICES.sellLootCore;
  return {
    ok: true,
    earned,
    inventory: {
      ...inventory,
      lootCores: 0,
      credits: inventory.credits + earned,
    },
    message: `Menjual ${inventory.lootCores} Inti Monster seharga +${earned}!`,
  };
}

export function createInitialQuests(): QuestObjective[] {
  return [
    {
      id: 'q_hunt_mutants',
      title: 'Pembersihan Lembah Cartella',
      description: 'Kalahkan 4 Cartella Mutants yang berkeliaran di Lembah Cartella.',
      kind: 'hunt_mutants',
      target: 4,
      progress: 0,
      rewardXp: 150,
      rewardCredits: 190,
      rewardOre: 2,
      rewardBatuTempa: 1,
      status: 'active',
    },
    {
      id: 'q_mine_ore',
      title: 'Ekstraksi Prime Ore',
      description: 'Tambang 3 kristal Prime Ore di kawah Crag Basin.',
      kind: 'mine_ore',
      target: 3,
      progress: 0,
      rewardXp: 140,
      rewardCredits: 160,
      rewardOre: 2,
      rewardBatuTempa: 1,
      status: 'available',
    },
    {
      id: 'q_pit_boss',
      title: 'Buruan Pit Boss: Belpheron',
      description: 'Tumbangkan Pit Boss Belpheron di Lembah Cartella untuk merebut Kapsul Talik langka.',
      kind: 'hunt_pit_boss',
      target: 1,
      progress: 0,
      rewardXp: 360,
      rewardCredits: 420,
      rewardOre: 4,
      rewardBatuTempa: 2,
      status: 'available',
    },
    {
      id: 'q_core_assault',
      title: 'Serbuan Perang Inti',
      description: 'Serang Control Core faksi lawan saat Core War berlangsung (500 damage).',
      kind: 'core_damage',
      target: 500,
      progress: 0,
      rewardXp: 260,
      rewardCredits: 320,
      rewardOre: 4,
      rewardBatuTempa: 2,
      status: 'available',
    },
    {
      id: 'q_core_orb',
      title: 'Pemecah Inti (Core Breaker)',
      description: 'Antarkan 1 Core Orb ke Altar Tengah agar Penjaga Aetherstone berpihak pada bangsamu.',
      kind: 'core_deliver',
      target: 1,
      progress: 0,
      rewardXp: 400,
      rewardCredits: 500,
      rewardOre: 6,
      rewardBatuTempa: 3,
      status: 'available',
    },
  ];
}

export function advanceQuestProgress(
  quests: QuestObjective[],
  kind: QuestObjective['kind'],
  amount: number,
): { quests: QuestObjective[]; newlyCompleted: QuestObjective[] } {
  const newlyCompleted: QuestObjective[] = [];
  const next = quests.map((q) => {
    if (q.status !== 'active' || q.kind !== kind) return q;
    const progress = Math.min(q.target, q.progress + amount);
    const completed = progress >= q.target;
    const updated: QuestObjective = {
      ...q,
      progress,
      status: completed ? 'completed' : 'active',
    };
    if (completed) newlyCompleted.push(updated);
    return updated;
  });
  return { quests: next, newlyCompleted };
}

export function createInitialCoreWarState(): CoreWarState {
  return {
    phase: 'countdown',
    timer: CORE_WAR_INITIAL_COUNTDOWN_SEC,
    winnerFaction: null,
    buffRemaining: 0,
    orbActive: false,
    orbX: 0,
    orbZ: 0,
    orbCarrierId: null,
    orbCarrierFaction: null,
    cores: {
      iron: { hp: 1200, maxHp: 1200, destroyed: false, ...CORE_POSITIONS.iron },
      terra: { hp: 1200, maxHp: 1200, destroyed: false, ...CORE_POSITIONS.terra },
      astral: { hp: 1200, maxHp: 1200, destroyed: false, ...CORE_POSITIONS.astral },
    },
  };
}

export function tickCoreWar(
  state: CoreWarState,
  dt: number,
): { state: CoreWarState; event: 'war_started' | 'war_ended_draw' | null } {
  let event: 'war_started' | 'war_ended_draw' | null = null;
  const next: CoreWarState = {
    ...state,
    buffRemaining: Math.max(0, state.buffRemaining - dt),
    timer: Math.max(0, state.timer - dt),
    cores: {
      iron: { ...state.cores.iron },
      terra: { ...state.cores.terra },
      astral: { ...state.cores.astral },
    },
  };

  if (next.buffRemaining === 0 && next.winnerFaction) {
    next.winnerFaction = null;
  }

  if (next.timer <= 0) {
    if (next.phase === 'countdown') {
      next.phase = 'active';
      next.timer = CORE_WAR_DURATION_SEC;
      next.orbActive = false;
      next.orbCarrierId = null;
      next.orbCarrierFaction = null;
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
        next.cores[f].hp = next.cores[f].maxHp;
        next.cores[f].destroyed = false;
      });
      event = 'war_started';
    } else {
      next.phase = 'countdown';
      next.timer = CORE_WAR_INTERVAL_SEC;
      next.orbActive = false;
      next.orbCarrierId = null;
      next.orbCarrierFaction = null;
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
        next.cores[f].hp = next.cores[f].maxHp;
        next.cores[f].destroyed = false;
      });
      event = 'war_ended_draw';
    }
  }

  return { state: next, event };
}

export function completeCoreOrbDelivery(
  state: CoreWarState,
  faction: FactionId,
): CoreWarState {
  return {
    ...state,
    phase: 'countdown',
    timer: CORE_WAR_INTERVAL_SEC,
    winnerFaction: faction,
    buffRemaining: CORE_WAR_BUFF_DURATION_SEC,
    orbActive: false,
    orbCarrierId: null,
    orbCarrierFaction: null,
    cores: {
      iron: { ...state.cores.iron, hp: state.cores.iron.maxHp, destroyed: false },
      terra: { ...state.cores.terra, hp: state.cores.terra.maxHp, destroyed: false },
      astral: { ...state.cores.astral, hp: state.cores.astral.maxHp, destroyed: false },
    },
  };
}

const STORAGE_KEY = 'aetheris_perang_inti_save_v1';

export function saveProgress(data: PersistedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota failures
  }
}

export function loadProgress(): PersistedProgress | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedProgress;
    if (!parsed || !parsed.faction || !FACTION_CONFIGS[parsed.faction]) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
