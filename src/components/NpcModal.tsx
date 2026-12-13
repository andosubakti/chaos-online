import { useState } from 'react';
import { Award, Shield, Swords, X } from 'lucide-react';
import {
  AETHERIS_LORE_CHAPTERS,
  canChooseFirstJob,
  canPromoteSecondJob,
  CLASS_CONFIGS,
  FACTION_CONFIGS,
  getArmorsForFaction,
  getWeaponTier,
  JOB_PROMOTE_LEVEL,
  JOB_SELECT_LEVEL,
  MERCHANT_PRICES,
  STABILIZER_COST,
  WEAPON_CATALOG,
} from '../game/rules';
import type { ArmorTier, FactionId, HudSnapshot, NpcRole } from '../game/types';
import { BagItemIconSvg, WeaponIconSvg } from './WeaponItemIcons';

interface NpcModalProps {
  npc: { role: NpcRole; faction: FactionId; name: string; title: string };
  hud: HudSnapshot;
  onClose: () => void;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onOpenJobModal: () => void;
  onPromoteClass: () => { ok: boolean; message: string };
  onRefineOre: (batches: number, talikKind: 'ignis' | 'favor') => { ok: boolean; message: string };
  onUpgradeWeapon: (
    useStabilizer: boolean,
  ) => { ok: boolean; outcome: string; message: string; newLevel: number };
  onUpgradeArmor: (
    useStabilizer: boolean,
  ) => { ok: boolean; outcome: string; message: string; newLevel: number };
  onBuyItem: (
    item: 'hpPotion' | 'fpPotion' | 'stabilizer',
    qty: number,
  ) => { ok: boolean; message: string };
  onBuyWeapon: (weaponId: string) => { ok: boolean; message: string };
  onBuyArmor: (armorId: string) => { ok: boolean; message: string };
  onSellLoot: () => { ok: boolean; message: string };
}

export function NpcModal({
  npc,
  hud,
  onClose,
  onAcceptQuest,
  onClaimQuest,
  onOpenJobModal,
  onPromoteClass,
  onRefineOre,
  onUpgradeWeapon,
  onUpgradeArmor,
  onBuyItem,
  onBuyWeapon,
  onBuyArmor,
  onSellLoot,
}: NpcModalProps) {
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'warn' | 'err' } | null>(
    null,
  );
  const [commanderTab, setCommanderTab] = useState<'quests' | 'lore'>('quests');
  const [merchantTab, setMerchantTab] = useState<'supplies' | 'weapons' | 'armors'>('supplies');
  const [refineKind, setRefineKind] = useState<'ignis' | 'favor'>('ignis');
  const [forgeTab, setForgeTab] = useState<'weapon' | 'armor'>('weapon');
  const [useStabilizer, setUseStabilizer] = useState(false);

  const cfg = FACTION_CONFIGS[hud.faction];
  const cls = hud.classId ? CLASS_CONFIGS[hud.classId] : null;
  const readyFirstJob = canChooseFirstJob(hud.level, hud.classId);
  const readyPromote = canPromoteSecondJob(hud.level, hud.classId, hud.promoted);
  const activeLevel = forgeTab === 'weapon' ? hud.weaponLevel : hud.armorLevel;
  const curTier = getWeaponTier(activeLevel);
  const nextTier = activeLevel < 7 ? getWeaponTier(activeLevel + 1) : null;
  const maxRefinable = Math.floor(hud.inventory.primeOre / 2);
  const hasStockStab = hud.inventory.stabilizers > 0;
  const nextCreditCost = nextTier
    ? (forgeTab === 'weapon' ? nextTier.creditCost : Math.round(nextTier.creditCost * 0.85)) +
      (useStabilizer && !hasStockStab ? STABILIZER_COST : 0)
    : 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b14]/75"
      role="dialog"
      aria-modal="true"
      aria-label={npc.name}
    >
      <div
        className="w-full max-w-xl rounded-md overflow-hidden"
        style={{
          backgroundColor: '#111829',
          border: '1px solid rgba(148, 163, 184, 0.38)',
          boxShadow: '0 22px 48px rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0b101d] border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-50">{npc.name}</h2>
            <p className="text-xs text-slate-400">{npc.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Dialog"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-slate-800/80 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto aetheris-scroll">
          {/* Inventory summary strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xs bg-[#0a0f1c] border border-slate-800 text-xs">
            <span>
              Ore: <strong className="font-mono-num text-cyan-300">{hud.inventory.primeOre}</strong>
            </span>
            <span>
              Ignis: <strong className="font-mono-num text-amber-300">{hud.inventory.batuTempa}</strong>
            </span>
            <span>
              Favor: <strong className="font-mono-num text-sky-300">{hud.inventory.talikFavor}</strong>
            </span>
            <span>
              {cfg.currencyName}:{' '}
              <strong className="font-mono-num text-slate-100">{hud.inventory.credits}</strong>
            </span>
          </div>

          {feedback && (
            <div
              className={`px-3 py-2 rounded-xs text-xs font-medium border ${
                feedback.tone === 'ok'
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                  : feedback.tone === 'warn'
                    ? 'bg-amber-950/70 border-amber-500/60 text-amber-200'
                    : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* 1. KOMANDAN BANGSA (Quest Giver + Lv.3 Job Select / Lv.5 Promotion + Kronik Aetheris) */}
          {npc.role === 'commander' && (
            <div className="space-y-3">
              {/* Career Stage Banner */}
              <div
                className="p-3 rounded-xs bg-[#0c1324] flex items-center justify-between gap-3"
                style={{
                  border: hud.promoted
                    ? '1px solid rgba(52, 211, 153, 0.5)'
                    : readyFirstJob || readyPromote
                      ? '1px solid rgba(34, 211, 238, 0.85)'
                      : '1px solid rgba(100, 116, 139, 0.35)',
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-300">
                    <Award className="w-4 h-4 shrink-0" />
                    {!cls
                      ? `Tahap 1: Pilih Job Bangsa (Lv.${JOB_SELECT_LEVEL})`
                      : `Tahap 2: Promosi Kelas Elit (Lv.${JOB_PROMOTE_LEVEL})`}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {!cls
                      ? readyFirstJob
                        ? 'Level 3 tercapai! Pilih 1 dari 3 cabang Job Bangsa & buka Jurus Ultimate [4].'
                        : `Saat ini Rekrut Lv.${hud.level}. Capai Lv.${JOB_SELECT_LEVEL} untuk memilih spesialisasi Job.`
                      : hud.promoted
                        ? `Aktif: ${cls.promotedName} (+15% ATK, DEF & HP)`
                        : `${cls.name} → ${cls.promotedName} (+15% seluruh stat tempur)`}
                  </div>
                </div>
                {!cls ? (
                  <button
                    type="button"
                    onClick={onOpenJobModal}
                    className={`px-3 py-1.5 rounded-xs text-xs font-display font-bold cursor-pointer whitespace-nowrap ${
                      readyFirstJob
                        ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                        : 'bg-slate-800 text-slate-200 border border-slate-600 hover:border-cyan-400'
                    }`}
                  >
                    {readyFirstJob ? 'Pilih Job [J]' : `Pohon Job (Lv.${hud.level}/${JOB_SELECT_LEVEL})`}
                  </button>
                ) : !hud.promoted ? (
                  <button
                    type="button"
                    disabled={!readyPromote}
                    onClick={() => {
                      const res = onPromoteClass();
                      setFeedback({ text: res.message, tone: res.ok ? 'ok' : 'warn' });
                    }}
                    className="px-3 py-1.5 rounded-xs text-xs font-display font-bold bg-amber-400 text-slate-950 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    {readyPromote ? 'Promosikan!' : `Lv.${hud.level}/${JOB_PROMOTE_LEVEL}`}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-300 whitespace-nowrap">
                    Tercapai
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <button
                  type="button"
                  onClick={() => setCommanderTab('quests')}
                  className={`px-3 py-1 rounded-xs text-xs font-display font-bold cursor-pointer ${
                    commanderTab === 'quests'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  Misi Tempur ({hud.quests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCommanderTab('lore')}
                  className={`px-3 py-1 rounded-xs text-xs font-display font-bold cursor-pointer ${
                    commanderTab === 'lore'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  Kronik Planet Aetheris
                </button>
              </div>

              {commanderTab === 'lore' ? (
                <div className="space-y-3">
                  <div
                    className="p-3.5 rounded-xs bg-[#0c1220]"
                    style={{ border: `1px solid ${cfg.accentHex}55` }}
                  >
                    <div className="text-[11px] font-display font-bold" style={{ color: cfg.accentHex }}>
                      Arsip Bangsa: {cfg.name} ({cfg.leaderTitle})
                    </div>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">{cfg.loreChronicle}</p>
                  </div>
                  {AETHERIS_LORE_CHAPTERS.map((ch) => (
                    <div key={ch.title} className="p-3.5 rounded-xs bg-[#0c1220] border border-slate-800">
                      <h3 className="font-display font-bold text-xs text-cyan-300">{ch.title}</h3>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">{ch.body}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    &ldquo;Prajurit {cfg.name}! Atas mandat {cfg.leaderTitle}, kuasai Crag Basin, buru Pit Boss Belpheron &amp; Kalliana, dan rebut hak Penjaga Aetherstone!&rdquo;
                  </p>
                  {hud.quests.map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xs bg-[#0c1220] border border-slate-800 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display font-bold text-sm text-slate-100">{q.title}</h3>
                          <p className="text-xs text-slate-400 mt-0.5">{q.description}</p>
                        </div>
                        <span className="font-mono-num text-xs text-cyan-300 shrink-0">
                          {q.progress}/{q.target}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                        <span className="text-[11px] text-slate-400">
                          Hadiah: +{q.rewardXp} XP · +{q.rewardCredits} {cfg.currencyName} · +{q.rewardBatuTempa} Talik
                        </span>
                        {q.status === 'available' && (
                          <button
                            type="button"
                            onClick={() => {
                              onAcceptQuest(q.id);
                              setFeedback({ text: `Misi "${q.title}" diterima!`, tone: 'ok' });
                            }}
                            className="px-3 py-1.5 rounded-xs text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer whitespace-nowrap"
                          >
                            Terima Misi
                          </button>
                        )}
                        {q.status === 'active' && (
                          <span className="text-xs text-amber-300 font-medium whitespace-nowrap">
                            Sedang Berjalan
                          </span>
                        )}
                        {q.status === 'completed' && (
                          <button
                            type="button"
                            onClick={() => {
                              onClaimQuest(q.id);
                              setFeedback({ text: `Hadiah misi "${q.title}" berhasil diklaim!`, tone: 'ok' });
                            }}
                            className="px-3 py-1.5 rounded-xs text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer whitespace-nowrap"
                          >
                            Klaim Hadiah
                          </button>
                        )}
                        {q.status === 'claimed' && (
                          <span className="text-xs text-slate-500 whitespace-nowrap">Tuntas</span>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* 2. AHLI TAMBANG (Refiner: Talik Ignis or Talik Favor) */}
          {npc.role === 'refiner' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                &ldquo;Pilih jenis kristal Talik hasil pemurnian Prime Ore: Talik Ignis untuk menempa senjata, atau Talik Favor untuk memperkuat zirah tempur.&rdquo;
              </p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRefineKind('ignis')}
                  className={`p-2.5 rounded-xs text-left cursor-pointer border ${
                    refineKind === 'ignis'
                      ? 'bg-amber-950/50 border-amber-400 text-amber-200'
                      : 'bg-[#0c1220] border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="font-display font-bold text-xs">Talik Ignis (Senjata)</div>
                  <div className="text-[11px] mt-0.5">Stok: {hud.inventory.batuTempa}</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRefineKind('favor')}
                  className={`p-2.5 rounded-xs text-left cursor-pointer border ${
                    refineKind === 'favor'
                      ? 'bg-sky-950/50 border-sky-400 text-sky-200'
                      : 'bg-[#0c1220] border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="font-display font-bold text-xs">Talik Favor (Zirah)</div>
                  <div className="text-[11px] mt-0.5">Stok: {hud.inventory.talikFavor}</div>
                </button>
              </div>

              <div className="p-4 rounded-xs bg-[#0c1220] border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Resep Pemurnian</div>
                  <div className="font-display font-bold text-base text-slate-100 mt-0.5">
                    2 Prime Ore → 1 {refineKind === 'ignis' ? 'Talik Ignis' : 'Talik Favor'}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Dapat dimurnikan: <strong className="font-mono-num text-cyan-300">{maxRefinable}×</strong>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={maxRefinable < 1}
                    onClick={() => {
                      const r = onRefineOre(1, refineKind);
                      setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'err' });
                    }}
                    className="px-4 py-2 rounded-xs text-xs font-semibold bg-cyan-400 text-slate-950 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Murnikan 1×
                  </button>
                  <button
                    type="button"
                    disabled={maxRefinable < 2}
                    onClick={() => {
                      const r = onRefineOre(maxRefinable, refineKind);
                      setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'err' });
                    }}
                    className="px-4 py-1.5 rounded-xs text-xs font-semibold bg-slate-800 text-slate-100 border border-slate-600 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Murnikan Semua ({maxRefinable}×)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. PANDAI BESI (Blacksmith +1..+7 for both Weapon & Armor) */}
          {npc.role === 'blacksmith' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForgeTab('weapon')}
                  className={`py-2 px-3 rounded-xs text-xs font-display font-bold cursor-pointer border ${
                    forgeTab === 'weapon'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#0c1220] text-slate-300 border-slate-800'
                  }`}
                >
                  Senjata (+{hud.weaponLevel}) · Ignis
                </button>
                <button
                  type="button"
                  onClick={() => setForgeTab('armor')}
                  className={`py-2 px-3 rounded-xs text-xs font-display font-bold cursor-pointer border ${
                    forgeTab === 'armor'
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#0c1220] text-slate-300 border-slate-800'
                  }`}
                >
                  Zirah (+{hud.armorLevel}) · Favor
                </button>
              </div>

              <div className="p-4 rounded-xs bg-[#0c1220] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-400">
                      {forgeTab === 'weapon' ? 'Tingkat Senjata Talik' : 'Tingkat Zirah Favor'}
                    </div>
                    <div className="font-display text-xl font-bold flex items-center gap-2 mt-0.5">
                      <span style={{ color: forgeTab === 'weapon' ? curTier.auraHex : '#38bdf8' }}>
                        +{activeLevel}
                      </span>
                      <span className="text-sm text-slate-200">
                        {forgeTab === 'weapon'
                          ? curTier.auraLabel
                          : `+${curTier.armorDefenseBonus} DEF / +${curTier.armorHpBonus} HP`}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-400">
                      {forgeTab === 'weapon' ? 'Pengali ATK' : 'Bonus HP'}
                    </div>
                    <div className="font-mono-num text-base font-bold text-slate-100">
                      {forgeTab === 'weapon'
                        ? `×${curTier.damageMultiplier.toFixed(2)}`
                        : `+${curTier.armorHpBonus}`}
                    </div>
                  </div>
                </div>

                {/* RF-Style 7 Talic Socket Slots */}
                <div className="grid grid-cols-7 gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5, 6, 7].map((slot) => {
                    const filled = activeLevel >= slot;
                    const slotColor = forgeTab === 'weapon' ? getWeaponTier(slot).auraHex : '#38bdf8';
                    return (
                      <div
                        key={slot}
                        className="h-7 rounded-xs flex items-center justify-center font-mono-num text-[11px] font-bold"
                        style={{
                          backgroundColor: filled ? `${slotColor}26` : '#080d18',
                          border: filled
                            ? `1.5px solid ${slotColor}`
                            : '1px solid rgba(100, 116, 139, 0.35)',
                          color: filled ? slotColor : '#475569',
                        }}
                      >
                        +{slot}
                      </div>
                    );
                  })}
                </div>

                {nextTier ? (
                  <>
                    <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="bg-[#090e1a] p-2 rounded-xs border border-slate-800">
                        <div className="text-slate-400 text-[11px]">Peluang Sukses</div>
                        <div className="font-mono-num font-bold text-emerald-400 text-sm mt-0.5">
                          {Math.min(
                            99,
                            Math.round((nextTier.successRate + (forgeTab === 'armor' ? 0.04 : 0)) * 100),
                          )}
                          %
                        </div>
                      </div>
                      <div className="bg-[#090e1a] p-2 rounded-xs border border-slate-800">
                        <div className="text-slate-400 text-[11px]">Risiko Turun</div>
                        <div className="font-mono-num font-bold text-amber-400 text-sm mt-0.5">
                          {Math.round(nextTier.downgradeChance * (useStabilizer ? 50 : 100))}%
                        </div>
                      </div>
                      <div className="bg-[#090e1a] p-2 rounded-xs border border-slate-800">
                        <div className="text-slate-400 text-[11px]">Risiko Pecah (+0)</div>
                        <div className="font-mono-num font-bold text-rose-400 text-sm mt-0.5">
                          {Math.round(nextTier.breakChance * (useStabilizer ? 50 : 100))}%
                        </div>
                      </div>
                    </div>

                    <label className="flex items-center justify-between px-3 py-2 rounded-xs bg-[#090f1d] border border-slate-800 text-xs cursor-pointer">
                      <span className="flex items-center gap-2 text-slate-200">
                        <input
                          type="checkbox"
                          checked={useStabilizer}
                          onChange={(e) => setUseStabilizer(e.target.checked)}
                          className="accent-cyan-400"
                        />
                        Katalis Stabilizer (-50% risiko)
                      </span>
                      <span className="font-mono-num text-cyan-300">
                        {hasStockStab
                          ? `Pakai Stok (${hud.inventory.stabilizers})`
                          : `+${STABILIZER_COST} ${cfg.currencyName}`}
                      </span>
                    </label>

                    <div className="flex items-center justify-between pt-2">
                      <div className="text-xs text-slate-300">
                        Biaya:{' '}
                        <strong className="font-mono-num text-amber-300">
                          {nextTier.batuCost} {forgeTab === 'weapon' ? 'Ignis' : 'Favor'}
                        </strong>{' '}
                        ·{' '}
                        <strong className="font-mono-num text-slate-100">
                          {nextCreditCost} {cfg.currencyName}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res =
                            forgeTab === 'weapon'
                              ? onUpgradeWeapon(useStabilizer)
                              : onUpgradeArmor(useStabilizer);
                          setFeedback({
                            text: res.message,
                            tone:
                              res.outcome === 'success'
                                ? 'ok'
                                : res.outcome === 'insufficient'
                                  ? 'warn'
                                  : 'err',
                          });
                        }}
                        className="px-5 py-2 rounded-xs font-display font-bold text-sm text-slate-950 cursor-pointer whitespace-nowrap"
                        style={{
                          backgroundColor: forgeTab === 'weapon' ? nextTier.auraHex : '#38bdf8',
                        }}
                      >
                        Tempa +{nextTier.level}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-2 text-sm font-display font-bold text-cyan-300">
                    Perlengkapan telah mencapai 7 Slot Talik Legendaris +7!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. PEDAGANG LOGISTIK & TOKO SENJATA (Merchant: Supplies + 12 Weapons) */}
          {npc.role === 'merchant' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
                <button
                  type="button"
                  onClick={() => setMerchantTab('supplies')}
                  className={`px-3 py-1.5 rounded-xs text-xs font-display font-bold cursor-pointer ${
                    merchantTab === 'supplies'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  Perbekalan &amp; Jual
                </button>
                <button
                  type="button"
                  onClick={() => setMerchantTab('weapons')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-display font-bold cursor-pointer ${
                    merchantTab === 'weapons'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  Toko Senjata ({Object.values(WEAPON_CATALOG).length})
                </button>
                <button
                  type="button"
                  onClick={() => setMerchantTab('armors')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-display font-bold cursor-pointer ${
                    merchantTab === 'armors'
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  Toko Zirah ({getArmorsForFaction(hud.faction).length})
                </button>
              </div>

              {merchantTab === 'supplies' ? (
                <>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    &ldquo;Siapkan perbekalan sebelum terjun ke Lembah Cartella atau Perang Inti! Aku juga membeli Inti Monster hasil buruanmu.&rdquo;
                  </p>

                  {/* Sell Monster Salvage */}
                  <div className="p-3.5 rounded-xs bg-emerald-950/35 border border-emerald-500/40 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-display font-bold text-sm text-emerald-300">
                        Jual Rampasan: Inti Monster ({hud.inventory.lootCores})
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Nilai jual: +{MERCHANT_PRICES.sellLootCore} {cfg.currencyName} per Inti (Total +
                        {hud.inventory.lootCores * MERCHANT_PRICES.sellLootCore})
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={hud.inventory.lootCores <= 0}
                      onClick={() => {
                        const r = onSellLoot();
                        setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'warn' });
                      }}
                      className="px-3.5 py-2 rounded-xs text-xs font-display font-bold bg-emerald-400 text-slate-950 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      Jual Semua
                    </button>
                  </div>

                  {/* Shop Items */}
                  {(
                    [
                      {
                        id: 'hpPotion' as const,
                        name: 'Ramuan HP (+45% HP) [Q]',
                        stock: hud.inventory.hpPotions,
                        price: MERCHANT_PRICES.hpPotion,
                        accent: '#34d399',
                      },
                      {
                        id: 'fpPotion' as const,
                        name: 'Ramuan Energi (+55% FP) [Z]',
                        stock: hud.inventory.fpPotions,
                        price: MERCHANT_PRICES.fpPotion,
                        accent: '#38bdf8',
                      },
                      {
                        id: 'stabilizer' as const,
                        name: 'Katalis Stabilizer (-50% Risiko Tempa)',
                        stock: hud.inventory.stabilizers,
                        price: MERCHANT_PRICES.stabilizer,
                        accent: '#c084fc',
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xs bg-[#0c1220] border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-display font-bold text-xs" style={{ color: item.accent }}>
                          {item.name}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Dimiliki: <strong className="font-mono-num text-slate-200">{item.stock}</strong> ·
                          Harga: <strong className="font-mono-num text-amber-300">{item.price}</strong> {cfg.currencyName}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const r = onBuyItem(item.id, 1);
                            setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'err' });
                          }}
                          className="px-2.5 py-1.5 rounded-xs text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
                        >
                          Beli 1×
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const r = onBuyItem(item.id, 3);
                            setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'err' });
                          }}
                          className="px-2.5 py-1.5 rounded-xs text-xs font-semibold bg-slate-800 text-slate-100 border border-slate-600 hover:border-slate-400 cursor-pointer"
                        >
                          3×
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              ) : merchantTab === 'weapons' ? (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Setiap jenis senjata mengubah tampilan 3D di tangan, jarak serang, dan PT yang dilatih. Pasang senjata yang sudah dibeli melalui jendela <strong className="text-amber-300">Inventory [I]</strong>.
                  </p>
                  <div className="space-y-2">
                    {Object.values(WEAPON_CATALOG).map((w) => {
                      const owned = hud.inventory.weapons.includes(w.id);
                      const equipped = hud.equippedWeaponId === w.id;
                      const rarityColor =
                        w.rarity === 'relic'
                          ? '#f97316'
                          : w.rarity === 'intense'
                            ? '#fbbf24'
                            : '#94a3b8';
                      return (
                        <div
                          key={w.id}
                          className="p-2.5 rounded-xs bg-[#0c1220] border border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-10 h-10 shrink-0 rounded-xs flex items-center justify-center bg-[#070c17]"
                              style={{ border: `1px solid ${rarityColor}77` }}
                            >
                              <WeaponIconSvg type={w.type} color={rarityColor} className="w-6 h-6" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="font-display font-bold text-xs truncate"
                                  style={{ color: rarityColor }}
                                >
                                  {w.name}
                                </span>
                                <span className="text-[10px] px-1 py-0.2 rounded-xs bg-slate-800 text-slate-300 shrink-0">
                                  {w.typeLabel}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                ATK <strong className="text-slate-200">+{w.attackBonus}</strong> · Jarak{' '}
                                <strong className="text-slate-200">{w.range}m</strong> · PT{' '}
                                <strong className="text-cyan-300 uppercase">{w.ptType}</strong> · Min{' '}
                                <strong className="text-amber-300">Lv.{w.minLevel}</strong>
                                {w.factionOnly && (
                                  <span className="ml-1 text-rose-300">
                                    · Khusus {FACTION_CONFIGS[w.factionOnly].name}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            {equipped ? (
                              <span className="px-2.5 py-1 rounded-xs text-[11px] font-display font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                                Terpasang
                              </span>
                            ) : owned ? (
                              <span className="px-2.5 py-1 rounded-xs text-[11px] font-display font-semibold bg-slate-800 text-slate-300 border border-slate-600">
                                Dimiliki
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={
                                  hud.inventory.credits < w.price ||
                                  (Boolean(w.factionOnly) && w.factionOnly !== hud.faction)
                                }
                                onClick={() => {
                                  const r = onBuyWeapon(w.id);
                                  setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'err' });
                                }}
                                className="px-3 py-1.5 rounded-xs text-xs font-display font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                              >
                                {w.price} {cfg.currencyName}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Setiap bagian Zirah (Helm, Atasan, Bawahan, Tangan, Sepatu) langsung mengubah penampilan 3D karaktermu! Kumpulkan 5/5 set Lv.3 atau Lv.5 untuk <strong className="text-sky-300">Bonus Set Zirah</strong>, lalu pasang lewat <strong className="text-amber-300">Inventory [I]</strong>.
                  </p>
                  {([1, 2, 3] as ArmorTier[]).map((tier) => {
                    const tierItems = getArmorsForFaction(hud.faction).filter((a) => a.tier === tier);
                    const tierHeading =
                      tier === 1
                        ? 'Tingkat 1 · Zirah Rekrut (Min Lv.1)'
                        : tier === 2
                          ? 'Tingkat 2 · Tipe-B Intense (Min Lv.3 · Set +15% DEF, +60 HP)'
                          : 'Tingkat 3 · Relik Archon Elit (Min Lv.5 · Set +30% DEF, +160 HP, +40 FP)';
                    return (
                      <div key={tier} className="space-y-1.5">
                        <div className="text-[11px] font-display font-bold text-slate-300 border-b border-slate-800 pb-1">
                          {tierHeading}
                        </div>
                        {tierItems.map((a) => {
                          const owned = hud.inventory.armors.includes(a.id);
                          const equipped = hud.equippedArmor[a.slot] === a.id;
                          const iconKind =
                            a.slot === 'helm'
                              ? 'helm'
                              : a.slot === 'gloves'
                                ? 'gloves'
                                : a.slot === 'boots'
                                  ? 'boots'
                                  : 'armor';
                          return (
                            <div
                              key={a.id}
                              className="p-2.5 rounded-xs bg-[#0c1220] border border-slate-800 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className="w-10 h-10 shrink-0 rounded-xs flex items-center justify-center bg-[#070c17]"
                                  style={{ border: `1px solid ${a.accentHex}77` }}
                                >
                                  <BagItemIconSvg
                                    kind={iconKind}
                                    color={a.accentHex}
                                    className="w-6 h-6"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="font-display font-bold text-xs truncate"
                                      style={{ color: a.accentHex }}
                                    >
                                      {a.name}
                                    </span>
                                    <span className="text-[10px] px-1 rounded-xs bg-slate-800 text-slate-300 shrink-0">
                                      {a.slotLabel}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 mt-0.5">
                                    DEF <strong className="text-sky-300">+{a.defBonus}</strong> · HP{' '}
                                    <strong className="text-rose-300">+{a.hpBonus}</strong>
                                    {a.energyBonus > 0 && (
                                      <>
                                        {' '}
                                        · FP <strong className="text-cyan-300">+{a.energyBonus}</strong>
                                      </>
                                    )}{' '}
                                    · Min <strong className="text-amber-300">Lv.{a.minLevel}</strong>
                                  </div>
                                </div>
                              </div>
                              <div className="shrink-0 text-right">
                                {equipped ? (
                                  <span className="px-2.5 py-1 rounded-xs text-[11px] font-display font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                                    Terpasang
                                  </span>
                                ) : owned ? (
                                  <span className="px-2.5 py-1 rounded-xs text-[11px] font-display font-semibold bg-slate-800 text-slate-300 border border-slate-600">
                                    Dimiliki
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={hud.inventory.credits < a.price}
                                    onClick={() => {
                                      const r = onBuyArmor(a.id);
                                      setFeedback({ text: r.message, tone: r.ok ? 'ok' : 'err' });
                                    }}
                                    className="px-3 py-1.5 rounded-xs text-xs font-display font-bold bg-sky-400 text-slate-950 hover:bg-sky-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                                  >
                                    {a.price} {cfg.currencyName}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
