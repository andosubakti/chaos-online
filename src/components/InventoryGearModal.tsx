import { useMemo, useState } from 'react';
import { Award, X } from 'lucide-react';
import {
  ARMOR_CATALOG,
  ARMOR_SLOTS,
  CLASS_CONFIGS,
  FACTION_CONFIGS,
  getArmorById,
  getCharacterJobTitle,
  getEquippedArmorTotals,
  getWeaponById,
  getWeaponTier,
  JOB_SELECT_LEVEL,
  WEAPON_CATALOG,
} from '../game/rules';
import type {
  AccessoryItem,
  ArmorItem,
  ArmorSlot,
  FactionId,
  HudSnapshot,
  WeaponItem,
} from '../game/types';
import { BagItemIconSvg, WeaponIconSvg } from './WeaponItemIcons';

interface InventoryGearModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquipWeapon: (weaponId: string) => { ok: boolean; message: string };
  onEquipArmor: (armorId: string) => { ok: boolean; message: string };
  onEquipAccessory: (itemId: string | null, slot: 'ring' | 'amulet') => void;
  onUsePotion: (kind: 'hp' | 'fp') => void;
  onOpenJobModal: () => void;
}

type BagTab = 'all' | 'weapons' | 'armors' | 'accessories' | 'items';

interface BagCellItem {
  key: string;
  category: 'weapon' | 'armor' | 'accessory' | 'material' | 'consumable';
  name: string;
  shortLabel: string;
  subtitle: string;
  rarityColor: string;
  rarityLabel: string;
  count?: number;
  upgradeBadge?: string;
  equipped?: boolean;
  lockedReason?: string;
  desc: string;
  statsLine?: string;
  weapon?: WeaponItem;
  armor?: ArmorItem;
  accessory?: AccessoryItem;
  potionKind?: 'hp' | 'fp';
  iconKind?:
    | 'helm'
    | 'armor'
    | 'gloves'
    | 'boots'
    | 'primeOre'
    | 'ignis'
    | 'favor'
    | 'stabilizer'
    | 'hpPotion'
    | 'fpPotion'
    | 'lootCore'
    | 'ring'
    | 'amulet';
}

function getArmorSlotIcon(slot: ArmorSlot): 'helm' | 'armor' | 'gloves' | 'boots' {
  if (slot === 'helm') return 'helm';
  if (slot === 'gloves') return 'gloves';
  if (slot === 'boots') return 'boots';
  return 'armor';
}

const FACTION_PORTRAITS: Record<FactionId, string> = {
  iron: '/src/assets/images/faction_iron_dark_scifi_1797174009363.jpg',
  terra: '/src/assets/images/faction_terra_dark_scifi_1797174010600.jpg',
  astral: '/src/assets/images/faction_astral_dark_scifi_1797174013967.jpg',
};

const RARITY_STYLES: Record<string, { color: string; label: string }> = {
  normal: { color: '#94a3b8', label: 'Tipe-A Normal' },
  intense: { color: '#f59e0b', label: 'Tipe-B Intense' },
  relic: { color: '#22d3ee', label: 'Relik Legendaris' },
  rare: { color: '#60a5fa', label: 'Langka' },
  epic: { color: '#c084fc', label: 'Epik' },
  legendary: { color: '#facc15', label: 'Relik Pit Boss' },
};

export function InventoryGearModal({
  hud,
  onClose,
  onEquipWeapon,
  onEquipArmor,
  onEquipAccessory,
  onUsePotion,
  onOpenJobModal,
}: InventoryGearModalProps) {
  const [activeBag, setActiveBag] = useState<BagTab>('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(`weapon_${hud.equippedWeaponId}`);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const cfg = FACTION_CONFIGS[hud.faction];
  const cls = hud.classId ? CLASS_CONFIGS[hud.classId] : null;
  const jobTitle = getCharacterJobTitle(hud.faction, hud.classId, hud.promoted);
  const equippedWeapon = getWeaponById(hud.equippedWeaponId, hud.faction);
  const wTier = getWeaponTier(hud.weaponLevel);
  const aTier = getWeaponTier(hud.armorLevel);
  const armorTotals = getEquippedArmorTotals(hud.equippedArmor, hud.faction);

  // Build Inventory Cell Items
  const allBagItems = useMemo<BagCellItem[]>(() => {
    const list: BagCellItem[] = [];

    // 1. Owned Weapons
    for (const wid of hud.inventory.weapons) {
      const w = WEAPON_CATALOG[wid];
      if (!w) continue;
      const rStyle = RARITY_STYLES[w.rarity] ?? RARITY_STYLES.normal;
      const isEq = hud.equippedWeaponId === w.id;
      const lockedReason =
        hud.level < w.minLevel
          ? `Butuh Lv.${w.minLevel}`
          : w.factionOnly && w.factionOnly !== hud.faction
            ? `Khusus ${FACTION_CONFIGS[w.factionOnly].name}`
            : undefined;
      list.push({
        key: `weapon_${w.id}`,
        category: 'weapon',
        name: w.name,
        shortLabel: w.typeLabel.split(' ')[0],
        subtitle: `${w.typeLabel} · Min Lv.${w.minLevel}`,
        rarityColor: rStyle.color,
        rarityLabel: rStyle.label,
        upgradeBadge: isEq && hud.weaponLevel > 0 ? `+${hud.weaponLevel}` : undefined,
        equipped: isEq,
        lockedReason,
        desc: w.desc,
        statsLine: `+${w.attackBonus} ATK · Jarak ${w.range}m · Kritis +${Math.round(w.critPct * 100)}% · PT ${w.ptType.toUpperCase()}`,
        weapon: w,
      });
    }

    // 2. Owned Armor Pieces (Helm, Atasan, Bawahan, Tangan, Sepatu)
    for (const aid of hud.inventory.armors) {
      const a = ARMOR_CATALOG[aid];
      if (!a) continue;
      const rStyle = RARITY_STYLES[a.rarity] ?? RARITY_STYLES.normal;
      const isEq = hud.equippedArmor[a.slot] === a.id;
      const lockedReason =
        hud.level < a.minLevel
          ? `Butuh Lv.${a.minLevel}`
          : a.faction !== hud.faction
            ? `Khusus ${FACTION_CONFIGS[a.faction].name}`
            : undefined;
      list.push({
        key: `armor_${a.id}`,
        category: 'armor',
        name: a.name,
        shortLabel: `${a.slotLabel} T${a.tier}`,
        subtitle: `${a.slotLabel} · ${a.tierLabel} · Min Lv.${a.minLevel}`,
        rarityColor: a.accentHex || rStyle.color,
        rarityLabel: rStyle.label,
        upgradeBadge: isEq && hud.armorLevel > 0 ? `+${hud.armorLevel}` : `Lv.${a.minLevel}`,
        equipped: isEq,
        lockedReason,
        desc: a.desc,
        statsLine: `+${a.defBonus} DEF · +${a.hpBonus} HP${a.energyBonus > 0 ? ` · +${a.energyBonus} FP` : ''}`,
        armor: a,
        iconKind: getArmorSlotIcon(a.slot),
      });
    }

    // 2. Owned Elemental Accessories
    for (const acc of hud.inventory.accessories) {
      const rStyle = RARITY_STYLES[acc.rarity] ?? RARITY_STYLES.rare;
      const isEq =
        (acc.slot === 'ring' && hud.equippedRing?.id === acc.id) ||
        (acc.slot === 'amulet' && hud.equippedAmulet?.id === acc.id);
      list.push({
        key: `acc_${acc.id}`,
        category: 'accessory',
        name: acc.name,
        shortLabel: acc.slot === 'ring' ? 'Cincin' : 'Amulet',
        subtitle: acc.slot === 'ring' ? 'Aksesoris Cincin' : 'Aksesoris Amulet',
        rarityColor: rStyle.color,
        rarityLabel: rStyle.label,
        equipped: isEq,
        desc: acc.desc,
        statsLine: `+${Math.round(acc.atkPct * 100)}% ATK · +${acc.defFlat} DEF · +${Math.round(acc.critPct * 100)}% Kritis`,
        accessory: acc,
        iconKind: acc.slot,
      });
    }

    // 3. Consumables
    if (hud.inventory.hpPotions > 0) {
      list.push({
        key: 'cons_hp',
        category: 'consumable',
        name: 'Ramuan HP (45%)',
        shortLabel: 'HP Pot',
        subtitle: 'Konsumsi Cepat [Q]',
        rarityColor: '#34d399',
        rarityLabel: 'Konsumsi',
        count: hud.inventory.hpPotions,
        desc: 'Memulihkan 45% HP maksimal secara instan di tengah pertempuran.',
        statsLine: 'Cooldown 4.0 dtk · Tombol cepat [Q]',
        potionKind: 'hp',
        iconKind: 'hpPotion',
      });
    }
    if (hud.inventory.fpPotions > 0) {
      list.push({
        key: 'cons_fp',
        category: 'consumable',
        name: 'Ramuan Energi FP (55%)',
        shortLabel: 'FP Pot',
        subtitle: 'Konsumsi Cepat [Z]',
        rarityColor: '#38bdf8',
        rarityLabel: 'Konsumsi',
        count: hud.inventory.fpPotions,
        desc: 'Memulihkan 55% Energi Force secara instan untuk terus memakai skill.',
        statsLine: 'Cooldown 4.0 dtk · Tombol cepat [Z]',
        potionKind: 'fp',
        iconKind: 'fpPotion',
      });
    }

    // 4. RF Materials, Talics & Salvage
    if (hud.inventory.primeOre > 0) {
      list.push({
        key: 'mat_ore',
        category: 'material',
        name: 'Prime Ore (Bijih Aether)',
        shortLabel: 'Prime Ore',
        subtitle: 'Material Tambang Crag Basin',
        rarityColor: '#22d3ee',
        rarityLabel: 'Mineral',
        count: hud.inventory.primeOre,
        desc: 'Bawa ke Ahli Tambang di markas untuk dimurnikan (2 Ore → 1 Batu Talik).',
        statsLine: 'Hasil tambang Crag Basin',
        iconKind: 'primeOre',
      });
    }
    if (hud.inventory.batuTempa > 0) {
      list.push({
        key: 'mat_ignis',
        category: 'material',
        name: 'Batu Talik Ignis',
        shortLabel: 'Ignis',
        subtitle: 'Kristal Tempa Senjata (+1..+7)',
        rarityColor: '#f59e0b',
        rarityLabel: 'Talik',
        count: hud.inventory.batuTempa,
        desc: 'Gunakan di Pandai Besi untuk meningkatkan kekuatan & aura cahaya senjata hingga +7.',
        statsLine: 'Slot Talik Senjata',
        iconKind: 'ignis',
      });
    }
    if (hud.inventory.talikFavor > 0) {
      list.push({
        key: 'mat_favor',
        category: 'material',
        name: 'Batu Talik Favor',
        shortLabel: 'Favor',
        subtitle: 'Kristal Tempa Zirah (+1..+7)',
        rarityColor: '#38bdf8',
        rarityLabel: 'Talik',
        count: hud.inventory.talikFavor,
        desc: 'Gunakan di Pandai Besi untuk memperkuat Pertahanan & HP Zirah Tempur hingga +7.',
        statsLine: 'Slot Talik Zirah',
        iconKind: 'favor',
      });
    }
    if (hud.inventory.stabilizers > 0) {
      list.push({
        key: 'mat_stab',
        category: 'material',
        name: 'Katalis Stabilizer',
        shortLabel: 'Stabilizer',
        subtitle: 'Pelindung Tempa (-50% Risiko)',
        rarityColor: '#c084fc',
        rarityLabel: 'Katalis',
        count: hud.inventory.stabilizers,
        desc: 'Mengurangi risiko turun tingkat & pecah saat menempa +4 hingga +7 di Pandai Besi.',
        statsLine: 'Dipakai otomatis saat dicentang di Pandai Besi',
        iconKind: 'stabilizer',
      });
    }
    if (hud.inventory.lootCores > 0) {
      list.push({
        key: 'mat_loot',
        category: 'material',
        name: 'Inti Monster Cartella',
        shortLabel: 'Inti Loot',
        subtitle: 'Rampasan Perburuan',
        rarityColor: '#10b981',
        rarityLabel: 'Rampasan',
        count: hud.inventory.lootCores,
        desc: `Jual ke Pedagang Logistik di markas untuk memperoleh +45 ${cfg.currencyName} per butir.`,
        statsLine: `Total nilai jual: +${hud.inventory.lootCores * 45} ${cfg.currencyName}`,
        iconKind: 'lootCore',
      });
    }

    return list;
  }, [hud, cfg.currencyName]);

  const filteredItems = useMemo(() => {
    if (activeBag === 'all') return allBagItems;
    if (activeBag === 'weapons') return allBagItems.filter((i) => i.category === 'weapon');
    if (activeBag === 'armors') return allBagItems.filter((i) => i.category === 'armor');
    if (activeBag === 'accessories') return allBagItems.filter((i) => i.category === 'accessory');
    return allBagItems.filter((i) => i.category === 'material' || i.category === 'consumable');
  }, [allBagItems, activeBag]);

  const selectedItem =
    allBagItems.find((i) => i.key === selectedKey) ?? filteredItems[0] ?? null;

  // Classic 20-slot (5 cols × 4 rows) grid per bag tab
  const gridSlots: Array<BagCellItem | null> = Array.from({ length: 20 }, (_, idx) => {
    return filteredItems[idx] ?? null;
  });

  const handleActivateItem = (item: BagCellItem) => {
    if (item.weapon) {
      const res = onEquipWeapon(item.weapon.id);
      setFeedback({ text: res.message, tone: res.ok ? 'ok' : 'err' });
    } else if (item.armor) {
      const res = onEquipArmor(item.armor.id);
      setFeedback({ text: res.message, tone: res.ok ? 'ok' : 'err' });
    } else if (item.accessory) {
      const currentlyEquipped =
        (item.accessory.slot === 'ring' && hud.equippedRing?.id === item.accessory.id) ||
        (item.accessory.slot === 'amulet' && hud.equippedAmulet?.id === item.accessory.id);
      onEquipAccessory(currentlyEquipped ? null : item.accessory.id, item.accessory.slot);
      setFeedback({
        text: currentlyEquipped
          ? `${item.accessory.name} dilepas.`
          : `${item.accessory.name} dipasang!`,
        tone: 'ok',
      });
    } else if (item.potionKind) {
      onUsePotion(item.potionKind);
      setFeedback({ text: `Menggunakan ${item.name}.`, tone: 'ok' });
    }
  };

  const equippedArmorSlots = ARMOR_SLOTS.map((slot) => ({
    slot,
    item: getArmorById(hud.equippedArmor[slot], hud.faction, slot),
    icon: getArmorSlotIcon(slot),
  }));

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 md:p-5 bg-[#060a12]/80"
      role="dialog"
      aria-modal="true"
      aria-label="Jendela Karakter dan Inventory"
    >
      <div
        className="w-full max-w-5xl rounded-md overflow-hidden flex flex-col max-h-[92vh]"
        style={{
          backgroundColor: '#0d1526',
          border: `1.5px solid ${cfg.accentHex}80`,
          boxShadow: '0 28px 64px rgba(0, 0, 0, 0.92)',
        }}
      >
        {/* Classic RF Steel Window Titlebar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#080d18] border-b border-slate-700/90">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-2.5 h-2.5 rotate-45 shrink-0"
              style={{ backgroundColor: cfg.accentHex }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base md:text-lg font-bold text-slate-100 leading-tight truncate">
                Perlengkapan &amp; Inventory [I]
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {cfg.name} · {jobTitle} (Lv.{hud.level}) · Pangkat{' '}
                <span style={{ color: hud.rank.badgeColor }}>{hud.rank.name}</span> ({hud.cpt} CPT)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenJobModal}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xs text-[11px] font-display font-bold bg-[#141f36] border border-amber-400/60 text-amber-300 hover:bg-amber-400/15 cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5" />
              {hud.classId
                ? hud.promoted
                  ? 'Job Elit'
                  : 'Promosi Job [J]'
                : hud.level >= JOB_SELECT_LEVEL
                  ? 'Pilih Job [J]!'
                  : `Job (Lv.${hud.level}/${JOB_SELECT_LEVEL})`}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Inventory"
              className="w-8 h-8 flex items-center justify-center rounded-xs bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* DUAL-PANE RF LAYOUT: Left = Paper-Doll Character Equipment | Right = 5-Tab 20-Slot RF Bag */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto aetheris-scroll">
          {/* LEFT PANE (6 cols): AUTHENTIC RF PAPER-DOLL EQUIPMENT WINDOW */}
          <div className="lg:col-span-6 p-4 bg-[#0b1220] border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between gap-3">
            {/* Paper-Doll 3-Column Equipment Diagram */}
            <div className="grid grid-cols-12 gap-2.5 items-stretch">
              {/* Left Armor Column (5 Interactive Armor Slots) */}
              <div className="col-span-3 flex flex-col justify-between gap-1.5">
                {equippedArmorSlots.map(({ slot, item, icon }) => {
                  const isSel = selectedKey === `armor_${item.id}`;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setActiveBag('armors');
                        setSelectedKey(`armor_${item.id}`);
                      }}
                      className="relative h-14 rounded-xs bg-[#070c17] flex flex-col items-center justify-center p-1 cursor-pointer hover:bg-[#0e172a]"
                      style={{
                        border: isSel
                          ? '2px solid #facc15'
                          : `1.5px solid ${item.tier === 1 ? 'rgba(100, 116, 139, 0.7)' : item.accentHex}`,
                      }}
                      title={`${item.name} (${item.tierLabel})${hud.armorLevel > 0 ? ` +${hud.armorLevel}` : ''}`}
                    >
                      <BagItemIconSvg kind={icon} color={item.accentHex} className="w-6 h-6" />
                      <span className="text-[9px] text-slate-300 leading-none mt-0.5 truncate max-w-full">
                        {item.slotLabel}
                      </span>
                      <span
                        className="absolute top-0.5 left-1 font-mono-num text-[8px] font-bold"
                        style={{ color: item.accentHex }}
                      >
                        Lv.{item.minLevel}
                      </span>
                      {hud.armorLevel > 0 && (
                        <span className="absolute top-0.5 right-1 font-mono-num text-[9px] font-bold text-sky-300">
                          +{hud.armorLevel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Center Character Visual + Primary Weapon & Offhand */}
              <div className="col-span-6 flex flex-col justify-between gap-2">
                {/* Character Portrait Preview */}
                <div
                  className="relative flex-1 min-h-[210px] rounded-xs overflow-hidden bg-[#060a14] border border-slate-700"
                  style={{ boxShadow: `inset 0 0 26px ${cfg.accentHex}24` }}
                >
                  <img
                    src={FACTION_PORTRAITS[hud.faction]}
                    alt={`Karakter ${cfg.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070c17] via-transparent to-transparent" />
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-[10px] font-mono-num">
                    <span className="px-1.5 py-0.5 rounded-xs bg-[#080d18]/90 text-slate-200 border border-slate-700">
                      Lv.{hud.level}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-xs bg-[#080d18]/90 font-bold border"
                      style={{ color: hud.rank.badgeColor, borderColor: `${hud.rank.badgeColor}66` }}
                    >
                      {hud.rank.name}
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-2 right-2 text-center">
                    <div className="font-display font-bold text-sm text-slate-50 hud-stroke">
                      {jobTitle}
                    </div>
                    <div className="text-[10px] text-slate-300 hud-stroke">
                      Daya Tempur <strong className="font-mono-num text-amber-300">{hud.combatPower}</strong>
                    </div>
                  </div>
                </div>

                {/* Primary Weapon & Off-Hand Slot Pair (RF Bottom Center Slots) */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedKey(`weapon_${equippedWeapon.id}`)}
                    className="relative p-2 rounded-xs bg-[#070c17] text-left cursor-pointer hover:bg-[#0e172a]"
                    style={{
                      border: `1.5px solid ${hud.weaponLevel > 0 ? wTier.auraHex : equippedWeapon.accentHex}`,
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      <WeaponIconSvg
                        type={equippedWeapon.type}
                        color={hud.weaponLevel > 0 ? wTier.auraHex : equippedWeapon.accentHex}
                        className="w-7 h-7 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[9px] text-slate-400 leading-none">Senjata</div>
                        <div className="text-[10px] font-display font-bold text-slate-100 truncate mt-0.5">
                          {equippedWeapon.name}
                        </div>
                      </div>
                    </div>
                    {/* 7 Talic Ignis Dots */}
                    <div className="mt-1.5 flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                        <span
                          key={s}
                          className="h-1.5 flex-1 rounded-xs"
                          style={{
                            backgroundColor:
                              hud.weaponLevel >= s ? getWeaponTier(s).auraHex : '#1e293b',
                          }}
                        />
                      ))}
                    </div>
                    {hud.weaponLevel > 0 && (
                      <span
                        className="absolute top-1 right-1 font-mono-num text-[9px] font-bold"
                        style={{ color: wTier.auraHex }}
                      >
                        +{hud.weaponLevel}
                      </span>
                    )}
                  </button>

                  <div
                    className="p-2 rounded-xs bg-[#070c17] border border-slate-700/90 flex items-center gap-1.5"
                    title={cfg.offhandName}
                  >
                    <BagItemIconSvg kind="shield" color={cfg.accentHex} className="w-7 h-7 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[9px] text-slate-400 leading-none">Unit Sekunder</div>
                      <div className="text-[10px] font-display font-bold text-slate-200 truncate mt-0.5">
                        {cfg.offhandName}
                      </div>
                      <div className="text-[9px] text-sky-300 font-mono-num">
                        Zirah +{hud.armorLevel}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Booster + Ring + Amulet RF Slots */}
              <div className="col-span-3 flex flex-col justify-between gap-1.5">
                {/* Booster / Cloak Slot */}
                <div
                  className="h-14 rounded-xs bg-[#070c17] border border-slate-700/90 flex flex-col items-center justify-center p-1"
                  title={cfg.boosterName}
                >
                  <BagItemIconSvg kind="booster" color={cfg.accentHex} className="w-6 h-6" />
                  <span className="text-[9px] text-slate-300 leading-none mt-0.5 truncate max-w-full">
                    Booster
                  </span>
                </div>

                {/* Ring Slot 1 */}
                <button
                  type="button"
                  onClick={() => {
                    if (hud.equippedRing) setSelectedKey(`acc_${hud.equippedRing.id}`);
                  }}
                  className="h-14 rounded-xs bg-[#070c17] flex flex-col items-center justify-center p-1 cursor-pointer"
                  style={{
                    border: hud.equippedRing
                      ? '1.5px solid #facc15'
                      : '1px dashed rgba(100, 116, 139, 0.45)',
                  }}
                  title={hud.equippedRing ? hud.equippedRing.name : 'Slot Cincin (Kosong)'}
                >
                  <BagItemIconSvg
                    kind="ring"
                    color={hud.equippedRing ? '#facc15' : '#475569'}
                    className="w-6 h-6"
                  />
                  <span className="text-[9px] text-slate-300 leading-none mt-0.5 truncate max-w-full">
                    {hud.equippedRing ? 'Cincin Aktif' : 'Cincin I'}
                  </span>
                </button>

                {/* Amulet Slot 1 */}
                <button
                  type="button"
                  onClick={() => {
                    if (hud.equippedAmulet) setSelectedKey(`acc_${hud.equippedAmulet.id}`);
                  }}
                  className="h-14 rounded-xs bg-[#070c17] flex flex-col items-center justify-center p-1 cursor-pointer"
                  style={{
                    border: hud.equippedAmulet
                      ? '1.5px solid #22d3ee'
                      : '1px dashed rgba(100, 116, 139, 0.45)',
                  }}
                  title={hud.equippedAmulet ? hud.equippedAmulet.name : 'Slot Amulet (Kosong)'}
                >
                  <BagItemIconSvg
                    kind="amulet"
                    color={hud.equippedAmulet ? '#22d3ee' : '#475569'}
                    className="w-6 h-6"
                  />
                  <span className="text-[9px] text-slate-300 leading-none mt-0.5 truncate max-w-full">
                    {hud.equippedAmulet ? 'Amulet Aktif' : 'Amulet I'}
                  </span>
                </button>

                {/* Ring Slot 2 (Visual RF Slot) */}
                <div className="h-14 rounded-xs bg-[#070c17]/60 border border-dashed border-slate-800 flex flex-col items-center justify-center p-1">
                  <span className="text-[9px] text-slate-600">Cincin II</span>
                  <span className="text-[8px] text-slate-600">Kosong</span>
                </div>

                {/* Ultimate Status Slot */}
                <div
                  className="h-14 rounded-xs bg-[#070c17] border border-slate-700/90 flex flex-col items-center justify-center p-1 text-center"
                  title={cls ? cls.ultimateDesc : `Pilih Job di Lv.${JOB_SELECT_LEVEL}`}
                >
                  <span className="text-[9px] font-display font-bold text-amber-300 leading-tight">
                    Ulti [4]
                  </span>
                  <span className="text-[8px] text-slate-400 truncate max-w-full mt-0.5">
                    {cls ? cls.ultimateName.split(' ')[0] : `Lv.${JOB_SELECT_LEVEL}`}
                  </span>
                </div>
              </div>
            </div>

            {/* Character Stat Summary & PT Grid */}
            <div className="p-3 rounded-xs bg-[#070c17] border border-slate-800 space-y-2">
              <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                <div>
                  <div className="text-slate-500 text-[10px]">HP Maks</div>
                  <div className="font-mono-num font-bold text-rose-300">{hud.maxHp}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">Energi FP</div>
                  <div className="font-mono-num font-bold text-cyan-300">{hud.maxEnergy}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">DEF Zirah</div>
                  <div className="font-mono-num font-bold text-sky-300">
                    +{armorTotals.totalDef + aTier.armorDefenseBonus} DEF
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">Jarak Senjata</div>
                  <div className="font-mono-num font-bold text-amber-300">
                    {equippedWeapon.range}m
                  </div>
                </div>
              </div>
              {armorTotals.setBonusLabel && (
                <div className="px-2 py-1 rounded-xs bg-amber-950/40 border border-amber-400/50 text-center text-[10px] font-display font-bold text-amber-200">
                  {armorTotals.setBonusLabel}
                </div>
              )}
              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-800/80 text-center text-[10px]">
                <div className="bg-[#0b1220] py-1 rounded-xs">
                  <span className="text-slate-400">Melee PT </span>
                  <strong className="font-mono-num text-orange-400">{hud.pt.melee}</strong>
                </div>
                <div className="bg-[#0b1220] py-1 rounded-xs">
                  <span className="text-slate-400">Ranged PT </span>
                  <strong className="font-mono-num text-amber-300">{hud.pt.ranged}</strong>
                </div>
                <div className="bg-[#0b1220] py-1 rounded-xs">
                  <span className="text-slate-400">Force PT </span>
                  <strong className="font-mono-num text-cyan-300">{hud.pt.force}</strong>
                </div>
                <div className="bg-[#0b1220] py-1 rounded-xs">
                  <span className="text-slate-400">Def PT </span>
                  <strong className="font-mono-num text-violet-300">{hud.pt.defense}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT PANE (6 cols): AUTHENTIC RF 5-BAG 20-SLOT GRID + ITEM INSPECTOR */}
          <div className="lg:col-span-6 p-4 flex flex-col justify-between gap-3 bg-[#0d1526]">
            <div className="space-y-3">
              {/* 5-Tab Inventory Selector */}
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'all' as const, label: '1 · Semua' },
                    { id: 'weapons' as const, label: '2 · Senjata' },
                    { id: 'armors' as const, label: '3 · Zirah' },
                    { id: 'accessories' as const, label: '4 · Aksesori' },
                    { id: 'items' as const, label: '5 · Item' },
                  ] as const
                ).map((tab) => {
                  const active = activeBag === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setActiveBag(tab.id);
                        const nextList =
                          tab.id === 'all'
                            ? allBagItems
                            : tab.id === 'weapons'
                              ? allBagItems.filter((i) => i.category === 'weapon')
                              : tab.id === 'armors'
                                ? allBagItems.filter((i) => i.category === 'armor')
                                : tab.id === 'accessories'
                                  ? allBagItems.filter((i) => i.category === 'accessory')
                                  : allBagItems.filter(
                                      (i) => i.category === 'material' || i.category === 'consumable',
                                    );
                        if (nextList.length > 0) {
                          setSelectedKey(nextList[0].key);
                        }
                      }}
                      className={`py-1.5 px-1 rounded-xs text-[10px] font-display font-bold truncate cursor-pointer border ${
                        active
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-[#080d18] text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div
                  className={`px-3 py-1.5 rounded-xs text-xs border ${
                    feedback.tone === 'ok'
                      ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                      : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* 5 × 4 = 20 Visual RF Inventory Grid Cells */}
              <div className="p-2.5 rounded-xs bg-[#070b14] border border-slate-800">
                <div className="grid grid-cols-5 gap-1.5">
                  {gridSlots.map((item, idx) => {
                    if (!item) {
                      return (
                        <div
                          key={`empty_${idx}`}
                          className="h-14 rounded-xs bg-[#0b111f] border border-slate-800/80 shadow-inner"
                          aria-hidden="true"
                        />
                      );
                    }
                    const isSelected = selectedItem?.key === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        data-bag-cell={item.key}
                        onClick={() => setSelectedKey(item.key)}
                        onDoubleClick={() => handleActivateItem(item)}
                        aria-label={`${item.name}${item.equipped ? ' (Terpasang)' : ''}`}
                        className="relative h-14 rounded-xs bg-[#10192d] flex flex-col items-center justify-center p-1 transition-colors cursor-pointer hover:bg-[#16233d]"
                        style={{
                          border: isSelected
                            ? '2px solid #facc15'
                            : `1.5px solid ${item.equipped ? '#22d3ee' : `${item.rarityColor}75`}`,
                          boxShadow: isSelected ? '0 0 12px rgba(250, 204, 21, 0.35)' : 'none',
                        }}
                      >
                        {item.weapon ? (
                          <WeaponIconSvg
                            type={item.weapon.type}
                            color={item.weapon.accentHex}
                            className="w-7 h-7"
                          />
                        ) : (
                          item.iconKind && (
                            <BagItemIconSvg
                              kind={item.iconKind}
                              color={item.rarityColor}
                              className="w-7 h-7"
                            />
                          )
                        )}
                        <span className="text-[8px] text-slate-300 leading-none truncate w-full text-center mt-0.5">
                          {item.shortLabel}
                        </span>

                        {item.equipped && (
                          <span className="absolute top-0.5 left-0.5 px-1 rounded-xs bg-cyan-400 text-slate-950 font-mono-num text-[8px] font-bold leading-tight">
                            E
                          </span>
                        )}
                        {item.upgradeBadge && (
                          <span className="absolute top-0.5 right-0.5 font-mono-num text-[9px] font-bold text-amber-300">
                            {item.upgradeBadge}
                          </span>
                        )}
                        {typeof item.count === 'number' && (
                          <span className="absolute bottom-0.5 right-1 font-mono-num text-[10px] font-bold text-slate-100 hud-stroke">
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RF Bottom Item Inspector / Action Box */}
              <div className="p-3.5 rounded-xs bg-[#080e1a] border border-slate-700/90 min-h-[124px] flex flex-col justify-between gap-2.5">
                {selectedItem ? (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-display font-bold text-sm truncate"
                            style={{ color: selectedItem.rarityColor }}
                          >
                            {selectedItem.name}
                            {selectedItem.upgradeBadge ? ` ${selectedItem.upgradeBadge}` : ''}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {selectedItem.rarityLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {selectedItem.subtitle}
                        </div>
                      </div>
                      {selectedItem.equipped && (
                        <span className="text-[10px] font-display font-bold text-cyan-300 shrink-0">
                          TERPASANG
                        </span>
                      )}
                    </div>

                    {selectedItem.statsLine && (
                      <div className="text-[11px] font-mono-num text-emerald-300">
                        {selectedItem.statsLine}
                      </div>
                    )}
                    <p className="text-xs text-slate-300 leading-snug">{selectedItem.desc}</p>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800">
                      <span className="text-[10px] text-slate-500">
                        Klik ganda slot untuk aksi cepat
                      </span>

                      {selectedItem.weapon && (
                        <button
                          type="button"
                          disabled={selectedItem.equipped || Boolean(selectedItem.lockedReason)}
                          onClick={() => handleActivateItem(selectedItem)}
                          className="px-4 py-1.5 rounded-xs text-xs font-display font-bold bg-cyan-400 text-slate-950 hover:bg-cyan-300 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                        >
                          {selectedItem.equipped
                            ? 'Sedang Dipakai'
                            : selectedItem.lockedReason
                              ? selectedItem.lockedReason
                              : 'Pasang Senjata'}
                        </button>
                      )}

                      {selectedItem.armor && (
                        <button
                          type="button"
                          disabled={selectedItem.equipped || Boolean(selectedItem.lockedReason)}
                          onClick={() => handleActivateItem(selectedItem)}
                          className="px-4 py-1.5 rounded-xs text-xs font-display font-bold bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                        >
                          {selectedItem.equipped
                            ? 'Sedang Dipakai'
                            : selectedItem.lockedReason
                              ? selectedItem.lockedReason
                              : 'Pasang Zirah'}
                        </button>
                      )}

                      {selectedItem.accessory && (
                        <button
                          type="button"
                          onClick={() => handleActivateItem(selectedItem)}
                          className="px-4 py-1.5 rounded-xs text-xs font-display font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer whitespace-nowrap"
                        >
                          {selectedItem.equipped ? 'Lepas Aksesoris' : 'Pasang Aksesoris'}
                        </button>
                      )}

                      {selectedItem.potionKind && (
                        <button
                          type="button"
                          onClick={() => handleActivateItem(selectedItem)}
                          className="px-4 py-1.5 rounded-xs text-xs font-display font-bold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer whitespace-nowrap"
                        >
                          Gunakan Sekarang
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-500 my-auto text-center">
                    Slot tas ini kosong. Kalahkan monster atau kunjungi Pedagang Logistik di markas.
                  </div>
                )}
              </div>
            </div>

            {/* Classic RF Bottom Currency & Slot Counter Strip */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xs bg-[#080d18] border border-slate-800 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-slate-400">
                  {cfg.currencyName}:{' '}
                  <strong className="font-mono-num text-amber-300">{hud.inventory.credits}</strong>
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-slate-400">
                  CPT: <strong className="font-mono-num text-cyan-300">{hud.cpt}</strong>
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-400">
                Slot: {filteredItems.length}/20
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
