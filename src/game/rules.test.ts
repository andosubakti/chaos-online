import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attemptArmorUpgrade,
  attemptWeaponUpgrade,
  buyMerchantItem,
  buyWeaponFromShop,
  calculateCombatPower,
  calculateDamage,
  canChooseFirstJob,
  canPromoteSecondJob,
  completeCoreOrbDelivery,
  createDefaultInventory,
  createInitialCoreWarState,
  ELEMENTAL_ACCESSORIES,
  gainCharacterXp,
  gainPt,
  getCharacterJobTitle,
  getMilitaryRank,
  getRegionAt,
  getWeaponById,
  groundHeightAt,
  JOB_PROMOTE_LEVEL,
  JOB_SELECT_LEVEL,
  refinePrimeOre,
  sellAllLootCores,
  tickCoreWar,
  WEAPON_CATALOG,
} from './rules';

test('terrain heightfield flattens bases and depresses Crag Basin crater', () => {
  const craterCenter = groundHeightAt(0, 0);
  const ironBase = groundHeightAt(-58, -44);
  const terraBase = groundHeightAt(58, -44);
  const astralBase = groundHeightAt(0, 68);

  assert.ok(craterCenter < 0, `expected negative crater center, got ${craterCenter}`);
  assert.ok(Math.abs(ironBase - 2.2) < 0.2, `expected Iron Bastion plateau ~2.2, got ${ironBase}`);
  assert.ok(Math.abs(terraBase - 2.2) < 0.2, `expected Terra Citadel plateau ~2.2, got ${terraBase}`);
  assert.ok(Math.abs(astralBase - 2.2) < 0.2, `expected Astral Sanctuary plateau ~2.2, got ${astralBase}`);

  assert.equal(getRegionAt(0, 0), 'crag_basin');
  assert.equal(getRegionAt(-58, -44), 'iron_bastion');
  assert.equal(getRegionAt(58, -44), 'terra_citadel');
  assert.equal(getRegionAt(0, 68), 'astral_sanctuary');
  assert.equal(getRegionAt(-35, 10), 'mid_wilds');
});

test('character XP and PT progression remain separate and scale cleanly', () => {
  const xpRes = gainCharacterXp(1, 0, 250);
  assert.equal(xpRes.leveledUp, true);
  assert.ok(xpRes.level >= 2);

  const ptRes = gainPt(
    { melee: 1, ranged: 1, force: 1, defense: 1 },
    { melee: 0, ranged: 0, force: 0, defense: 0 },
    'force',
    120,
  );
  assert.equal(ptRes.leveledUp, true);
  assert.ok(ptRes.pt.force > 1);
  assert.equal(ptRes.pt.melee, 1);
});

test('multi-weapon catalog supports 7 weapon types, shopping, and damage scaling', () => {
  const types = new Set(Object.values(WEAPON_CATALOG).map((w) => w.type));
  assert.equal(types.size, 7, 'should have 7 distinct weapon types (sword, axe, spear, gun, bow, launcher, staff)');

  const inv = { ...createDefaultInventory('iron'), credits: 400 };
  const bought = buyWeaponFromShop(inv, 'axe_titan_cleaver');
  assert.equal(bought.ok, true);
  assert.ok(bought.inventory.weapons.includes('axe_titan_cleaver'));
  assert.equal(bought.inventory.credits, 400 - WEAPON_CATALOG.axe_titan_cleaver.price);

  const dup = buyWeaponFromShop(bought.inventory, 'axe_titan_cleaver');
  assert.equal(dup.ok, false);

  const starterDmg = calculateDamage({
    faction: 'iron',
    level: 4,
    pt: { melee: 5, ranged: 5, force: 1, defense: 3 },
    weaponLevel: 0,
    equippedWeaponId: 'sword_aether_blade',
    skillMultiplier: 1,
    attackPtType: 'melee',
    targetDefense: 10,
    critRoll: 0.99,
  });
  const relicDmg = calculateDamage({
    faction: 'iron',
    level: 4,
    pt: { melee: 5, ranged: 5, force: 1, defense: 3 },
    weaponLevel: 0,
    equippedWeaponId: 'sword_leon_relic',
    skillMultiplier: 1,
    attackPtType: 'melee',
    targetDefense: 10,
    critRoll: 0.99,
  });
  assert.ok(relicDmg.damage > starterDmg.damage, 'Relic weapon must deal significantly higher damage');
  assert.equal(getWeaponById('launcher_siege_rocket', 'iron').type, 'launcher');
});

test('job selection is strictly gated at Level 3 and elite promotion at Level 5', () => {
  assert.equal(JOB_SELECT_LEVEL, 3);
  assert.equal(JOB_PROMOTE_LEVEL, 5);

  assert.equal(canChooseFirstJob(1, null), false);
  assert.equal(canChooseFirstJob(2, null), false);
  assert.equal(canChooseFirstJob(3, null), true);
  assert.equal(canChooseFirstJob(3, 'iron_striker'), false);

  assert.equal(canPromoteSecondJob(4, 'iron_striker', false), false);
  assert.equal(canPromoteSecondJob(5, null, false), false);
  assert.equal(canPromoteSecondJob(5, 'iron_striker', false), true);
  assert.equal(canPromoteSecondJob(5, 'iron_striker', true), false);

  assert.equal(getCharacterJobTitle('iron', null, false), 'Rekrut Iron');
  assert.equal(getCharacterJobTitle('iron', 'iron_striker', false), 'Penembak Siege');
  assert.equal(getCharacterJobTitle('iron', 'iron_striker', true), 'Striker Peluncur');
});

test('refining Prime Ore supports both Talik Ignis and Talik Favor', () => {
  const startInv = { ...createDefaultInventory('iron'), primeOre: 6, batuTempa: 0, talikFavor: 0 };
  const ignis = refinePrimeOre(startInv, 2, 'ignis');
  assert.equal(ignis.ok, true);
  assert.equal(ignis.inventory.primeOre, 2);
  assert.equal(ignis.inventory.batuTempa, 2);

  const favor = refinePrimeOre(ignis.inventory, 1, 'favor');
  assert.equal(favor.ok, true);
  assert.equal(favor.inventory.primeOre, 0);
  assert.equal(favor.inventory.talikFavor, 1);
});

test('weapon and armor upgrading handle success, downgrade, and break deterministically', () => {
  const richInv = {
    ...createDefaultInventory('terra'),
    primeOre: 0,
    batuTempa: 10,
    talikFavor: 10,
    credits: 3000,
    stabilizers: 0,
  };

  const success = attemptWeaponUpgrade(0, richInv, () => 0.1);
  assert.equal(success.ok, true);
  assert.equal(success.outcome, 'success');
  assert.equal(success.newWeaponLevel, 1);

  const rollsBreak = [0.99, 0.05];
  let idx = 0;
  const broken = attemptWeaponUpgrade(4, richInv, () => rollsBreak[idx++]);
  assert.equal(broken.outcome, 'broken');
  assert.equal(broken.newWeaponLevel, 0);

  const armorSuccess = attemptArmorUpgrade(0, richInv, () => 0.1);
  assert.equal(armorSuccess.ok, true);
  assert.equal(armorSuccess.outcome, 'success');
  assert.equal(armorSuccess.newWeaponLevel, 1);
});

test('military rank, accessories, and promotion scale combat power & merchant trades work', () => {
  assert.equal(getMilitaryRank(0).id, 'recruit');
  assert.equal(getMilitaryRank(300).id, 'corporal');
  assert.equal(getMilitaryRank(6000).id, 'archon');

  const pt = { melee: 5, ranged: 5, force: 5, defense: 5 };
  const baseCp = calculateCombatPower('astral', 5, pt, 2, false, {
    classId: null,
    promoted: false,
    armorLevel: 0,
    cpt: 0,
    equippedWeaponId: 'staff_aether_crystal',
  });
  const deckedCp = calculateCombatPower('astral', 5, pt, 2, false, {
    classId: 'astral_grazier',
    promoted: true,
    armorLevel: 3,
    cpt: 1800,
    equippedWeaponId: 'staff_isara_scepter',
    equippedRing: ELEMENTAL_ACCESSORIES.ring_kalliana,
    equippedAmulet: ELEMENTAL_ACCESSORIES.amulet_magma,
  });
  assert.ok(deckedCp > baseCp * 1.4, `expected decked CP (${deckedCp}) >> base CP (${baseCp})`);

  const inv = { ...createDefaultInventory('astral'), credits: 200, lootCores: 3 };
  const bought = buyMerchantItem(inv, 'hpPotion', 2);
  assert.equal(bought.ok, true);
  assert.equal(bought.inventory.hpPotions, inv.hpPotions + 2);

  const sold = sellAllLootCores(bought.inventory);
  assert.equal(sold.ok, true);
  assert.equal(sold.inventory.lootCores, 0);
  assert.equal(sold.earned, 135);
});

test('Core War state transitions cleanly from countdown to active and orb delivery', () => {
  const initial = createInitialCoreWarState();
  assert.equal(initial.phase, 'countdown');

  const started = tickCoreWar(initial, initial.timer + 1);
  assert.equal(started.event, 'war_started');
  assert.equal(started.state.phase, 'active');

  const won = completeCoreOrbDelivery(started.state, 'iron');
  assert.equal(won.phase, 'countdown');
  assert.equal(won.winnerFaction, 'iron');
  assert.ok(won.buffRemaining > 0);
});
