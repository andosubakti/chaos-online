import { useEffect, useState } from 'react';
import {
  Award,
  Backpack,
  Camera,
  Crosshair,
  Home,
  Map as MapIcon,
  Pause,
  ScrollText,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  canChooseFirstJob,
  canPromoteSecondJob,
  CLASS_CONFIGS,
  FACTION_CONFIGS,
  getCharacterJobTitle,
  getWeaponById,
  getWeaponTier,
  JOB_SELECT_LEVEL,
  MAP_CONFIGS,
} from '../game/rules';
import type { HudSnapshot } from '../game/types';
import { FactionCrestSvg, SkillIconSvg } from './FactionIcons';
import { RadarMinimap } from './RadarMinimap';

interface GameHudProps {
  hud: HudSnapshot;
  onTriggerSkill: (slot: 1 | 2 | 3) => void;
  onTriggerUltimate: () => void;
  onTriggerAttack: () => void;
  onTriggerInteract: () => void;
  onUsePotion: (kind: 'hp' | 'fp') => void;
  onCycleTarget: () => void;
  onToggleAutoAttack: () => void;
  onOpenInventory: () => void;
  onOpenJobModal: () => void;
  onOpenMap: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onTeleportBase: () => void;
  onCycleCamera: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${String(ss).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  onTriggerSkill,
  onTriggerUltimate,
  onTriggerAttack,
  onTriggerInteract,
  onUsePotion,
  onCycleTarget,
  onToggleAutoAttack,
  onOpenInventory,
  onOpenJobModal,
  onOpenMap,
  onPause,
  onToggleMute,
  onTeleportBase,
  onCycleCamera,
}: GameHudProps) {
  const [logExpanded, setLogExpanded] = useState(false);
  const [ghostHpRatio, setGhostHpRatio] = useState(1);

  const hpRatio = hud.maxHp > 0 ? Math.max(0, Math.min(1, hud.hp / hud.maxHp)) : 0;
  const energyRatio = hud.maxEnergy > 0 ? Math.max(0, Math.min(1, hud.energy / hud.maxEnergy)) : 0;
  const xpRatio = hud.xpToNext > 0 ? Math.max(0, Math.min(1, hud.xp / hud.xpToNext)) : 0;
  const shieldRatio =
    hud.mechMaxShield > 0 ? Math.max(0, Math.min(1, hud.mechShield / hud.mechMaxShield)) : 0;

  useEffect(() => {
    const id = window.setTimeout(() => {
      setGhostHpRatio(hpRatio);
    }, 260);
    return () => window.clearTimeout(id);
  }, [hpRatio]);

  const cfg = FACTION_CONFIGS[hud.faction];
  const cls = hud.classId ? CLASS_CONFIGS[hud.classId] : null;
  const jobTitle = getCharacterJobTitle(hud.faction, hud.classId, hud.promoted);
  const equippedWeapon = getWeaponById(hud.equippedWeaponId);
  const weaponTier = getWeaponTier(hud.weaponLevel);
  const jobAlert =
    canChooseFirstJob(hud.level, hud.classId) ||
    canPromoteSecondJob(hud.level, hud.classId, hud.promoted);
  const ultUnlocked = Boolean(cls) && hud.level >= JOB_SELECT_LEVEL;
  const s1Kind: 'siege' | 'mech' | 'guardian' =
    hud.faction === 'iron' ? 'siege' : hud.faction === 'terra' ? 'mech' : 'guardian';
  const s1Active =
    (hud.faction === 'iron' && hud.siegeMode) ||
    (hud.faction === 'terra' && hud.mechActive) ||
    (hud.faction === 'astral' && hud.guardianActive);

  const activeQuests = hud.quests.filter((q) => q.status === 'active' || q.status === 'completed');

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* Low HP peripheral vignette */}
      {hpRatio < 0.3 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(225, 29, 72, 0.45)',
          }}
        />
      )}

      {/* 3D Projected World Labels (NPCs, Mutants, Pit Bosses, Loot Capsules, Control Cores) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {hud.labels.map((lbl) => (
          <div
            key={lbl.id}
            className="absolute -translate-x-1/2 -translate-y-full text-center"
            style={{ left: `${lbl.x}px`, top: `${lbl.y}px` }}
          >
            <div
              className="text-[11px] font-display font-bold whitespace-nowrap hud-stroke"
              style={{ color: lbl.color }}
            >
              {lbl.name}
            </div>
            {lbl.sublabel && (
              <div className="text-[10px] text-slate-300 whitespace-nowrap hud-stroke -mt-0.5">
                {lbl.sublabel}
              </div>
            )}
            {typeof lbl.hpRatio === 'number' && (
              <div className="mt-0.5 mx-auto w-16 h-1.5 bg-[#090e1a] border border-slate-600/70 rounded-xs overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(0, Math.min(100, lbl.hpRatio * 100))}%`,
                    backgroundColor: lbl.color,
                  }}
                />
              </div>
            )}
          </div>
        ))}

        {/* Floating Damage Numbers */}
        {hud.damageNumbers.map((pop) => (
          <div
            key={pop.id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 font-display font-bold whitespace-nowrap hud-stroke ${
              pop.isCrit ? 'text-base' : 'text-xs'
            }`}
            style={{
              left: `${pop.x}px`,
              top: `${pop.y}px`,
              color: pop.color,
              opacity: Math.min(1, pop.life * 1.4),
            }}
          >
            {pop.text}
          </div>
        ))}
      </div>

      {/* TOP-LEFT: Player Portrait Badge, Rank, Class, Vitals, Level & Compact PT Bars */}
      <section
        aria-label="Status Pemain"
        className="fixed top-3 left-3 w-[282px] p-3 rounded-md pointer-events-auto"
        style={{
          backgroundColor: 'rgba(13, 19, 34, 0.88)',
          border: `1px solid ${cfg.accentHex}66`,
          boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.8)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            <FactionCrestSvg faction={hud.faction} className="w-11 h-11" />
            <span
              className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-xs font-mono-num text-[10px] font-bold text-slate-950"
              style={{ backgroundColor: cfg.accentHex }}
            >
              {hud.level}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="font-display font-bold text-sm text-slate-50 truncate">
                {jobTitle}
              </span>
              <span
                className="font-display text-[10px] font-bold px-1.5 py-0.5 rounded-xs shrink-0"
                style={{
                  color: hud.rank.badgeColor,
                  backgroundColor: 'rgba(8, 13, 24, 0.9)',
                  border: `1px solid ${hud.rank.badgeColor}66`,
                }}
              >
                {hud.rank.name}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-0.5">
              <span>
                Daya <strong className="font-mono-num text-slate-200">{hud.combatPower}</strong> · CPT{' '}
                <strong className="font-mono-num text-amber-300">{hud.cpt}</strong>
              </span>
              <span className="font-mono-num text-[10px]" style={{ color: weaponTier.auraHex }}>
                +{hud.weaponLevel}/+{hud.armorLevel}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-0.5 truncate">
              <span className="truncate text-slate-300">{equippedWeapon.name}</span>
              <span className="text-cyan-300/90 shrink-0 ml-1">{equippedWeapon.typeLabel}</span>
            </div>
            {/* XP hairline bar */}
            <div className="mt-1 h-1 bg-slate-800 rounded-xs overflow-hidden">
              <div
                className="h-full bg-indigo-400"
                style={{ width: `${Math.round(xpRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* HP Bar with trailing damage ghost */}
        <div className="mt-2.5 space-y-1.5">
          <div>
            <div className="flex justify-between text-[11px] leading-none mb-1">
              <span className="text-slate-300 font-medium">HP</span>
              <span className="font-mono-num text-slate-100 font-semibold">
                {hud.hp} / {hud.maxHp}
              </span>
            </div>
            <div className="relative h-2.5 bg-[#080d18] border border-slate-700/80 rounded-xs overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-amber-300/75 transition-all duration-300"
                style={{ width: `${Math.round(ghostHpRatio * 100)}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-rose-500"
                style={{ width: `${Math.round(hpRatio * 100)}%` }}
              />
            </div>
          </div>

          {/* Terra Union Battle Mech Separate Shield HP Bar */}
          {hud.mechActive && (
            <div>
              <div className="flex justify-between text-[11px] leading-none mb-1">
                <span className="text-amber-300 font-semibold">Perisai MAU</span>
                <span className="font-mono-num text-amber-200 font-semibold">
                  {hud.mechShield} / {hud.mechMaxShield}
                </span>
              </div>
              <div className="h-2 bg-[#080d18] border border-amber-500/60 rounded-xs overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${Math.round(shieldRatio * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Energy (FP) Bar */}
          <div>
            <div className="flex justify-between text-[11px] leading-none mb-1">
              <span className="text-slate-300 font-medium">Energi (FP)</span>
              <span className="font-mono-num text-cyan-200 font-semibold">
                {hud.energy} / {hud.maxEnergy}
              </span>
            </div>
            <div className="h-2 bg-[#080d18] border border-slate-700/80 rounded-xs overflow-hidden">
              <div
                className="h-full bg-cyan-400"
                style={{ width: `${Math.round(energyRatio * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Compact PT Bars */}
        <div className="mt-2 pt-2 border-t border-slate-700/60 grid grid-cols-4 gap-1.5 text-center">
          {(
            [
              { label: 'Melee', val: hud.pt.melee, col: '#f97316' },
              { label: 'Ranged', val: hud.pt.ranged, col: '#eab308' },
              { label: 'Force', val: hud.pt.force, col: '#22d3ee' },
              { label: 'Def', val: hud.pt.defense, col: '#a78bfa' },
            ] as const
          ).map((item) => (
            <div key={item.label} className="bg-[#090f1d] rounded-xs py-1 px-1 border border-slate-800">
              <div className="text-[10px] text-slate-400 leading-none">{item.label}</div>
              <div className="font-mono-num text-xs font-bold mt-0.5" style={{ color: item.col }}>
                {item.val}
              </div>
            </div>
          ))}
        </div>

        {/* Compact Inventory Row */}
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-300">
          <span>
            Ore <strong className="font-mono-num text-cyan-300">{hud.inventory.primeOre}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>
            Ignis <strong className="font-mono-num text-amber-300">{hud.inventory.batuTempa}</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>
            {cfg.currencyName}{' '}
            <strong className="font-mono-num text-slate-100">{hud.inventory.credits}</strong>
          </span>
        </div>
      </section>

      {/* TOP-CENTER: Faction Dominance Bar & Core War Countdown + RF Target Lock-On Status Bar */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[min(430px,calc(100vw-350px))] hidden sm:flex flex-col items-center gap-2 pointer-events-none">
        <section
          aria-label="Dominasi Faksi dan Perang Inti"
          className="w-full px-3.5 py-2 rounded-md pointer-events-auto"
          style={{
            backgroundColor: 'rgba(13, 19, 34, 0.88)',
            border:
              hud.coreWar.phase === 'active'
                ? '1px solid rgba(244, 63, 94, 0.85)'
                : '1px solid rgba(148, 163, 184, 0.3)',
            boxShadow: '0 8px 20px -6px rgba(0, 0, 0, 0.8)',
          }}
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-bold tracking-wide text-slate-100">
              {hud.coreWar.phase === 'active' ? 'PERANG INTI AKTIF' : 'Menuju Perang Inti'}
            </span>
            <span
              className={`font-mono-num font-bold text-sm ${
                hud.coreWar.phase === 'active' ? 'text-rose-400' : 'text-cyan-300'
              }`}
            >
              {formatTimer(hud.coreWar.timer)}
            </span>
          </div>

          <div className="mt-1.5 h-2 flex rounded-xs overflow-hidden bg-slate-900">
            <div style={{ width: `${hud.dominance.iron}%`, backgroundColor: '#f97316' }} />
            <div style={{ width: `${hud.dominance.terra}%`, backgroundColor: '#eab308' }} />
            <div style={{ width: `${hud.dominance.astral}%`, backgroundColor: '#22d3ee' }} />
          </div>

          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-300 font-mono-num">
            <span style={{ color: '#fb923c' }}>Iron {hud.dominance.iron}%</span>
            <span style={{ color: '#fde047' }}>Terra {hud.dominance.terra}%</span>
            <span style={{ color: '#67e8f9' }}>Astral {hud.dominance.astral}%</span>
          </div>

          {hud.coreWar.orbActive && (
            <div className="mt-1.5 text-[11px] font-semibold text-cyan-200 text-center bg-cyan-950/80 border border-cyan-500/50 rounded-xs py-0.5 px-2">
              {hud.carryingOrb
                ? 'Anda membawa Core Orb! Bawa ke Altar Tengah (0, 0)!'
                : hud.coreWar.orbCarrierFaction
                  ? `Core Orb dibawa oleh ${FACTION_CONFIGS[hud.coreWar.orbCarrierFaction].name}!`
                  : 'Core Orb terjatuh di Crag Basin — ambil dengan [E]!'}
            </div>
          )}
          {!hud.coreWar.orbActive && hud.coreWar.winnerFaction && hud.coreWar.buffRemaining > 0 && (
            <div className="mt-1 text-[11px] text-amber-200 text-center">
              Penjaga Aetherstone: {FACTION_CONFIGS[hud.coreWar.winnerFaction].name} (
              {Math.ceil(hud.coreWar.buffRemaining)} dtk)
            </div>
          )}
        </section>

        {/* RF-Style Target Lock-On Bar */}
        {hud.lockedTarget && (
          <section
            aria-label="Target Terkunci"
            className="w-[min(360px,100%)] px-3 py-2 rounded-md pointer-events-auto"
            style={{
              backgroundColor: 'rgba(13, 18, 32, 0.92)',
              border: `1.5px solid ${hud.lockedTarget.color}`,
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.82)',
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div
                  className="font-display font-bold truncate leading-tight"
                  style={{ color: hud.lockedTarget.color }}
                >
                  {hud.lockedTarget.name}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {hud.lockedTarget.title} · {Math.round(hud.lockedTarget.distance)}m
                </div>
              </div>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleAutoAttack();
                }}
                className={`px-2 py-1 rounded-xs text-[10px] font-display font-bold cursor-pointer whitespace-nowrap ${
                  hud.autoAttack
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-800 text-slate-200 border border-slate-600'
                }`}
              >
                [F] {hud.autoAttack ? 'Auto: ON' : 'Auto-Serang'}
              </button>
            </div>
            <div className="mt-1.5 relative h-2.5 bg-[#080d18] border border-slate-700 rounded-xs overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hud.lockedTarget.hp / Math.max(1, hud.lockedTarget.maxHp)) * 100),
                  )}%`,
                  backgroundColor: hud.lockedTarget.color,
                }}
              />
              <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9px] font-bold text-white hud-stroke">
                {hud.lockedTarget.hp} / {hud.lockedTarget.maxHp}
              </span>
            </div>
          </section>
        )}

        {/* GLOBAL RF-STYLE WAR BROADCAST BANNER */}
        {hud.warBanner && (
          <div
            role="status"
            aria-live="polite"
            className="px-5 py-2 rounded-md text-center w-full"
            style={{
              backgroundColor: 'rgba(10, 15, 28, 0.94)',
              borderTop: `2px solid ${hud.warBanner.accentHex}`,
              borderBottom: `2px solid ${hud.warBanner.accentHex}`,
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.85)',
            }}
          >
            <div
              className="font-display font-bold text-xs md:text-sm tracking-wider hud-stroke"
              style={{ color: hud.warBanner.accentHex }}
            >
              {hud.warBanner.text}
            </div>
            <div className="text-[11px] text-slate-200 mt-0.5">{hud.warBanner.subtext}</div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Circular 2D Radar Minimap + Utility Buttons + Quest Tracker + Log */}
      <aside
        aria-label="Radar dan Navigasi"
        className="fixed top-3 right-3 flex flex-col items-end gap-2 pointer-events-auto"
      >
        <div
          className="p-2 rounded-full"
          style={{
            backgroundColor: 'rgba(13, 19, 34, 0.9)',
            border: '1px solid rgba(148, 163, 184, 0.35)',
            boxShadow: '0 8px 22px -6px rgba(0, 0, 0, 0.85)',
          }}
        >
          <RadarMinimap
            currentMap={hud.currentMap}
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            playerFaction={hud.faction}
            entities={hud.minimapEntities}
            onClick={onOpenMap}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            title={`Peta Zona & Dunia [M] · ${hud.currentMapName}`}
            className="px-2 py-1 rounded-xs text-[11px] font-display font-semibold text-slate-200 bg-[#0d1322]/90 border border-slate-700/80 hover:border-cyan-400 cursor-pointer whitespace-nowrap flex items-center gap-1.5"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: MAP_CONFIGS[hud.currentMap].accentHex }}
            />
            {MAP_CONFIGS[hud.currentMap].shortName}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="Buka Peta Dunia dan Portal (M)"
            title="Peta Zona & Dunia [M]"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-[#0d1322]/90 border border-cyan-400/70 text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            aria-label="Buka Inventory (I)"
            title="Inventory [I]"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-[#0d1322]/90 border border-amber-400/70 text-amber-300 hover:bg-amber-500/20 cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenJobModal();
            }}
            aria-label="Buka Pohon Job dan Promosi (J)"
            title="Pohon Job & Promosi [J]"
            className={`relative w-8 h-8 flex items-center justify-center rounded-xs cursor-pointer ${
              jobAlert
                ? 'bg-cyan-400/25 border border-cyan-300 text-cyan-200'
                : 'bg-[#0d1322]/90 border border-slate-700/80 text-slate-200 hover:border-cyan-400'
            }`}
          >
            <Award className="w-4 h-4" />
            {jobAlert && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            aria-label="Ubah Sudut Kamera (C)"
            title="Sudut Kamera [C] · Reset [R]"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-[#0d1322]/90 border border-slate-700/80 text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTeleportBase();
            }}
            aria-label="Kembali ke Markas"
            title="Kembali ke Markas"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-[#0d1322]/90 border border-slate-700/80 text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.isMuted ? 'Aktifkan Suara' : 'Bisukan Suara'}
            title="Suara [N]"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-[#0d1322]/90 border border-slate-700/80 text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            {hud.isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Jeda Permainan"
            title="Jeda [P / Esc]"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-[#0d1322]/90 border border-slate-700/80 text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        {/* Compact Quest Tracker */}
        <div
          className="w-[240px] p-2.5 rounded-md hidden md:block"
          style={{
            backgroundColor: 'rgba(13, 19, 34, 0.86)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
          }}
        >
          <div className="flex items-center justify-between text-[11px] font-display font-bold text-amber-300 tracking-wide">
            <span>Pelacak Misi</span>
            <span className="font-mono-num text-slate-400">{activeQuests.length} Aktif</span>
          </div>
          {activeQuests.length === 0 ? (
            <p className="mt-1.5 text-[11px] text-slate-400">
              Temui Komandan Bangsa di markas untuk misi baru.
            </p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {activeQuests.slice(0, 3).map((q) => (
                <li key={q.id} className="text-[11px]">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-100 font-medium truncate">{q.title}</span>
                    <span
                      className={`font-mono-num shrink-0 ${
                        q.status === 'completed' ? 'text-emerald-400 font-bold' : 'text-cyan-300'
                      }`}
                    >
                      {q.status === 'completed' ? 'Selesai' : `${q.progress}/${q.target}`}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Collapsible Mini Combat / System Log */}
        <div className="w-[240px] hidden md:block">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setLogExpanded((v) => !v);
            }}
            aria-expanded={logExpanded}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xs text-[11px] font-display font-semibold text-slate-200 bg-[#0d1322]/90 border border-slate-700/80 hover:border-slate-500 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <ScrollText className="w-3.5 h-3.5 text-cyan-300" />
              Log Pertempuran
            </span>
            <span className="text-slate-400">{logExpanded ? 'Tutup' : 'Buka'}</span>
          </button>
          {logExpanded && (
            <div
              className="mt-1 p-2 rounded-xs max-h-36 overflow-y-auto aetheris-scroll space-y-1 text-[11px]"
              style={{
                backgroundColor: 'rgba(10, 15, 28, 0.92)',
                border: '1px solid rgba(148, 163, 184, 0.25)',
              }}
            >
              {hud.logs.slice(0, 10).map((entry) => (
                <div
                  key={entry.id}
                  className={`leading-snug ${
                    entry.tone === 'war'
                      ? 'text-rose-300 font-semibold'
                      : entry.tone === 'reward'
                        ? 'text-emerald-300'
                        : entry.tone === 'warning'
                          ? 'text-amber-300'
                          : 'text-slate-300'
                  }`}
                >
                  <span className="font-mono-num text-[10px] text-slate-500 mr-1.5">{entry.time}</span>
                  {entry.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* BOTTOM-CENTER: Proximity Prompt + Mining Progress + Full RF Skill & Potion Hotbar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-none max-w-[98vw]">
        {(hud.siegeMode || hud.guardianActive || hud.buffRemaining > 0) && (
          <div className="flex items-center gap-3 text-xs font-display font-semibold hud-stroke">
            {hud.siegeMode && <span className="text-orange-300">Mode Pengepungan Aktif</span>}
            {hud.guardianActive && (
              <span className="text-cyan-300">
                Spiritus Isara ({Math.ceil(hud.guardianRemaining)} dtk)
              </span>
            )}
            {hud.buffRemaining > 0 && (
              <span className="text-amber-300">
                Buff +35% ({Math.ceil(hud.buffRemaining)} dtk)
              </span>
            )}
          </div>
        )}

        {hud.miningProgress > 0 && (
          <div
            className="w-56 px-3 py-1.5 rounded-xs"
            style={{
              backgroundColor: 'rgba(13, 19, 34, 0.92)',
              border: '1px solid rgba(34, 211, 238, 0.7)',
            }}
          >
            <div className="flex justify-between text-[11px] text-cyan-200 mb-1">
              <span>Menambang Prime Ore...</span>
              <span className="font-mono-num">{Math.round(hud.miningProgress * 100)}%</span>
            </div>
            <div className="h-1.5 bg-slate-900 rounded-xs overflow-hidden">
              <div
                className="h-full bg-cyan-400"
                style={{ width: `${Math.round(hud.miningProgress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {hud.nearby && hud.miningProgress === 0 && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerInteract();
            }}
            className="pointer-events-auto flex items-center gap-2.5 px-4 py-2 rounded-md cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: 'rgba(14, 22, 40, 0.94)',
              border: '1px solid rgba(34, 211, 238, 0.8)',
              boxShadow: '0 6px 18px rgba(0, 0, 0, 0.75)',
            }}
          >
            <span className="px-1.5 py-0.5 rounded-xs font-mono-num text-xs font-bold bg-cyan-400 text-slate-950">
              E
            </span>
            <span className="text-left">
              <span className="block text-xs font-display font-bold text-slate-50 leading-tight">
                {hud.nearby.label}
              </span>
              <span className="block text-[10px] text-slate-300 leading-tight">
                {hud.nearby.sublabel}
              </span>
            </span>
          </button>
        )}

        {/* RF Action Hotbar: [Spasi] [1] [2] [3] [4 Ult] | [Q HP] [Z FP] [Tab Target] [E Aksi] */}
        <div
          className="pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-md"
          style={{
            backgroundColor: 'rgba(13, 19, 34, 0.92)',
            border: '1px solid rgba(148, 163, 184, 0.34)',
            boxShadow: '0 10px 24px -6px rgba(0, 0, 0, 0.85)',
          }}
        >
          {/* Basic Attack [Spasi] */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAttack();
            }}
            aria-label="Serangan Dasar (Spasi)"
            className="relative w-13 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] border border-slate-600/80 hover:border-slate-300 cursor-pointer"
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[9px] text-slate-400">
              Spasi
            </span>
            <SkillIconSvg kind="attack" color={cfg.accentHex} />
            <span className="text-[9px] text-slate-200 mt-0.5 leading-none">Serang</span>
          </button>

          {/* Skill [1], [2], [3] */}
          {(
            [
              {
                slot: 1 as const,
                key: '1',
                name: cfg.skills.s1.name,
                cost: cfg.skills.s1.energyCost,
                kind: s1Kind,
                active: s1Active,
              },
              {
                slot: 2 as const,
                key: '2',
                name: cfg.skills.s2.name,
                cost: cfg.skills.s2.energyCost,
                kind: 'strike' as const,
                active: false,
              },
              {
                slot: 3 as const,
                key: '3',
                name: cfg.skills.s3.name,
                cost: cfg.skills.s3.energyCost,
                kind: 'buff' as const,
                active: hud.buffRemaining > 0,
              },
            ]
          ).map((sk) => {
            const cd = hud.skillCooldowns[sk.slot - 1];
            const maxCd = hud.skillMaxCooldowns[sk.slot - 1] || 1;
            const onCd = cd > 0.05 && !sk.active;
            return (
              <button
                key={sk.key}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerSkill(sk.slot);
                }}
                aria-label={`Skill ${sk.key}: ${sk.name}`}
                title={`${sk.name} (${sk.cost} FP)`}
                className="relative w-14 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] cursor-pointer overflow-hidden px-1"
                style={{
                  border: sk.active
                    ? `2px solid ${cfg.accentHex}`
                    : '1px solid rgba(148, 163, 184, 0.45)',
                }}
              >
                <span className="absolute top-0.5 left-1 font-mono-num text-[10px] font-bold text-slate-200">
                  {sk.key}
                </span>
                <span className="absolute top-0.5 right-1 font-mono-num text-[9px] text-cyan-300">
                  {sk.cost}
                </span>
                <SkillIconSvg kind={sk.kind} color={sk.active ? cfg.accentHex : '#e2e8f0'} />
                <span className="text-[9px] text-slate-200 mt-0.5 leading-none truncate w-full text-center">
                  {sk.name.split(' ')[0]}
                </span>
                {onCd && (
                  <>
                    <div
                      className="absolute inset-x-0 bottom-0 bg-[#050812]/80"
                      style={{
                        height: `${Math.round((cd / maxCd) * 100)}%`,
                        borderTop: `2px solid ${cfg.accentHex}`,
                      }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center font-mono-num text-xs font-bold text-slate-100 hud-stroke">
                      {cd.toFixed(1)}
                    </span>
                  </>
                )}
              </button>
            );
          })}

          {/* Skill [4] Class Ultimate (Unlocked after Job Selection at Lv.3) */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerUltimate();
            }}
            aria-label={
              cls
                ? `Skill 4 Ultimate: ${cls.ultimateName}`
                : 'Skill 4 Ultimate: Pilih Job di Level 3'
            }
            title={
              cls
                ? `${cls.ultimateName} (Lv.${JOB_SELECT_LEVEL} · 48 FP)`
                : `Buka setelah memilih Job di Level ${JOB_SELECT_LEVEL} [J]`
            }
            className="relative w-14 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] cursor-pointer overflow-hidden px-1"
            style={{
              border: ultUnlocked
                ? '1.5px solid rgba(250, 204, 21, 0.8)'
                : '1px solid rgba(100, 116, 139, 0.35)',
              opacity: ultUnlocked ? 1 : 0.65,
            }}
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[10px] font-bold text-amber-300">
              4
            </span>
            <span className="absolute top-0.5 right-1 font-mono-num text-[8px] text-amber-200">
              {ultUnlocked ? '48' : `Lv.${JOB_SELECT_LEVEL}`}
            </span>
            <Sparkles className="w-5 h-5 text-amber-300" />
            <span className="text-[9px] text-amber-200 mt-0.5 leading-none truncate w-full text-center">
              {ultUnlocked ? 'Ulti' : 'Job'}
            </span>
            {hud.skill4Cooldown > 0.05 && (
              <>
                <div
                  className="absolute inset-x-0 bottom-0 bg-[#050812]/80"
                  style={{
                    height: `${Math.round((hud.skill4Cooldown / hud.skill4MaxCooldown) * 100)}%`,
                    borderTop: '2px solid #facc15',
                  }}
                />
                <span className="absolute inset-0 flex items-center justify-center font-mono-num text-xs font-bold text-slate-100 hud-stroke">
                  {hud.skill4Cooldown.toFixed(1)}
                </span>
              </>
            )}
          </button>

          <div className="w-px h-9 bg-slate-700/80 mx-0.5" aria-hidden="true" />

          {/* Potion [Q] HP */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUsePotion('hp');
            }}
            aria-label="Ramuan HP (Q)"
            title="Ramuan HP +45% [Q]"
            className="relative w-12 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] border border-emerald-500/60 hover:border-emerald-300 cursor-pointer overflow-hidden"
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-emerald-300">
              Q
            </span>
            <span className="font-mono-num text-sm font-bold text-emerald-300">
              {hud.inventory.hpPotions}
            </span>
            <span className="text-[9px] text-slate-300 leading-none">HP Pot</span>
            {hud.potionCooldowns[0] > 0.05 && (
              <span className="absolute inset-0 bg-[#050812]/75 flex items-center justify-center font-mono-num text-xs font-bold text-emerald-200">
                {hud.potionCooldowns[0].toFixed(1)}
              </span>
            )}
          </button>

          {/* Potion [Z] FP */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUsePotion('fp');
            }}
            aria-label="Ramuan Energi (Z)"
            title="Ramuan Energi +55% [Z]"
            className="relative w-12 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] border border-cyan-500/60 hover:border-cyan-300 cursor-pointer overflow-hidden"
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-cyan-300">
              Z
            </span>
            <span className="font-mono-num text-sm font-bold text-cyan-300">
              {hud.inventory.fpPotions}
            </span>
            <span className="text-[9px] text-slate-300 leading-none">FP Pot</span>
            {hud.potionCooldowns[1] > 0.05 && (
              <span className="absolute inset-0 bg-[#050812]/75 flex items-center justify-center font-mono-num text-xs font-bold text-cyan-200">
                {hud.potionCooldowns[1].toFixed(1)}
              </span>
            )}
          </button>

          {/* Target Lock [Tab] */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleTarget();
            }}
            aria-label="Kunci Target Musuh (Tab)"
            title="Kunci Target Terdekat [Tab] · Auto-Serang [F]"
            className="relative w-12 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] cursor-pointer"
            style={{
              border: hud.lockedTarget
                ? '1.5px solid #f43f5e'
                : '1px solid rgba(148, 163, 184, 0.35)',
            }}
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[8px] font-bold text-rose-300">
              Tab
            </span>
            <Crosshair
              className={`w-4 h-4 mt-1 ${hud.lockedTarget ? 'text-rose-400' : 'text-slate-300'}`}
            />
            <span className="text-[9px] text-slate-200 mt-0.5 leading-none">Target</span>
          </button>

          {/* Interact / Mine [E] */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerInteract();
            }}
            aria-label="Interaksi atau Tambang (E)"
            className="relative w-12 h-13 flex flex-col items-center justify-center rounded-xs bg-[#0c1324] cursor-pointer"
            style={{
              border: hud.nearby
                ? '1.5px solid #22d3ee'
                : '1px solid rgba(148, 163, 184, 0.35)',
              opacity: hud.nearby ? 1 : 0.72,
            }}
          >
            <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-cyan-300">
              E
            </span>
            <SkillIconSvg kind="interact" color={hud.nearby ? '#22d3ee' : '#94a3b8'} />
            <span className="text-[9px] text-slate-200 mt-0.5 leading-none">Aksi</span>
          </button>
        </div>
      </div>
    </div>
  );
}
