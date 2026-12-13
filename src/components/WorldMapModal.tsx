import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Flame,
  Gem,
  Globe,
  Map as MapIcon,
  Navigation,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  CORE_POSITIONS,
  FACTION_CONFIGS,
  getPortalsForMap,
  MAP_CONFIGS,
  MAP_ORDER,
  WORLD_PLAYABLE_RADIUS,
} from '../game/rules';
import type { FactionId, HudSnapshot, MapId } from '../game/types';

interface WorldMapModalProps {
  hud: HudSnapshot;
  onClose: () => void;
}

type MapTab = 'zone' | 'world';

const WORLD_NODE_POS: Record<MapId, { x: number; y: number }> = {
  iron_hq: { x: 18, y: 24 },
  terra_hq: { x: 82, y: 24 },
  crag_mine: { x: 50, y: 48 },
  astral_hq: { x: 50, y: 82 },
};

const WORLD_ROUTES: Array<[MapId, MapId, string]> = [
  ['iron_hq', 'crag_mine', '#22d3ee'],
  ['terra_hq', 'crag_mine', '#22d3ee'],
  ['astral_hq', 'crag_mine', '#22d3ee'],
  ['iron_hq', 'terra_hq', '#94a3b8'],
  ['iron_hq', 'astral_hq', '#94a3b8'],
  ['terra_hq', 'astral_hq', '#94a3b8'],
];

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${mm}:${String(ss).padStart(2, '0')}`;
}

export function WorldMapModal({ hud, onClose }: WorldMapModalProps) {
  const [tab, setTab] = useState<MapTab>('zone');
  const [inspectedMap, setInspectedMap] = useState<MapId>(hud.currentMap);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentCfg = MAP_CONFIGS[hud.currentMap];
  const currentPortals = getPortalsForMap(hud.currentMap);
  const inspectedCfg = MAP_CONFIGS[inspectedMap];
  const inspectedPortals = getPortalsForMap(inspectedMap);

  useEffect(() => {
    setInspectedMap(hud.currentMap);
  }, [hud.currentMap]);

  useEffect(() => {
    if (tab !== 'zone') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssSize = 460;
    if (canvas.width !== cssSize * dpr || canvas.height !== cssSize * dpr) {
      canvas.width = cssSize * dpr;
      canvas.height = cssSize * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, cssSize, cssSize);

    const cx = cssSize / 2;
    const cy = cssSize / 2;
    const radius = cssSize / 2 - 22;
    const scale = radius / (WORLD_PLAYABLE_RADIUS * 1.03);

    // Outer tactical frame background
    ctx.fillStyle = '#070b15';
    ctx.fillRect(0, 0, cssSize, cssSize);

    // Clip playable zone circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Biome-tinted radial backdrop
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, radius);
    if (hud.currentMap === 'iron_hq') {
      grad.addColorStop(0, '#1f171c');
      grad.addColorStop(0.65, '#131926');
      grad.addColorStop(1, '#0b0f19');
    } else if (hud.currentMap === 'terra_hq') {
      grad.addColorStop(0, '#221c18');
      grad.addColorStop(0.65, '#151927');
      grad.addColorStop(1, '#0c0f1b');
    } else if (hud.currentMap === 'astral_hq') {
      grad.addColorStop(0, '#1a1530');
      grad.addColorStop(0.65, '#12152a');
      grad.addColorStop(1, '#0a0d1c');
    } else {
      grad.addColorStop(0, '#182436');
      grad.addColorStop(0.42, '#1a1728');
      grad.addColorStop(1, '#0c101c');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cssSize, cssSize);

    // Tactical grid lines & range rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let step = -120; step <= 120; step += 40) {
      const gx = cx + step * scale;
      const gy = cy + step * scale;
      ctx.beginPath();
      ctx.moveTo(gx, cy - radius);
      ctx.lineTo(gx, cy + radius);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - radius, gy);
      ctx.lineTo(cx + radius, gy);
      ctx.stroke();
    }

    for (const ringR of [52, 102, 144]) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    const hubX = currentCfg.hqPos ? currentCfg.hqPos.x : 0;
    const hubZ = currentCfg.hqPos ? currentCfg.hqPos.z : 0;

    // Highways connecting Hub (HQ or Crag Center) to all 3 edge Portals
    for (const portal of currentPortals) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + hubX * scale, cy + hubZ * scale);
      ctx.lineTo(cx + portal.x * scale, cy + portal.z * scale);
      ctx.stroke();

      ctx.strokeStyle = portal.accentHex + '66';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(cx + hubX * scale, cy + hubZ * scale);
      ctx.lineTo(cx + portal.x * scale, cy + portal.z * scale);
      ctx.stroke();
      ctx.restore();
    }

    // Zone central feature: HQ Safe Zone OR Crag Basin Mining Crater
    if (currentCfg.hqPos && currentCfg.ownerFaction) {
      const hx = cx + currentCfg.hqPos.x * scale;
      const hy = cy + currentCfg.hqPos.z * scale;
      const accent = FACTION_CONFIGS[currentCfg.ownerFaction].accentHex;
      ctx.fillStyle = accent + '26';
      ctx.strokeStyle = accent + 'cc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 28 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MARKAS AMAN', hx, hy + 28 * scale + 12);
    } else {
      // Crag Basin mining crater
      ctx.fillStyle = 'rgba(34, 211, 238, 0.1)';
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 52 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Core territories
      (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
        const cp = CORE_POSITIONS[f];
        const fx = cx + cp.x * scale;
        const fy = cy + cp.z * scale;
        ctx.fillStyle = FACTION_CONFIGS[f].accentHex + '22';
        ctx.strokeStyle = FACTION_CONFIGS[f].accentHex + '99';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(fx, fy, 11 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      ctx.fillStyle = '#67e8f9';
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KAWAH TAMBANG CRAG BASIN', cx, cy - 54 * scale);
    }

    // Draw entities from hud.minimapEntities (excluding portals which we render with rich labels)
    for (const ent of hud.minimapEntities) {
      if (ent.kind === 'portal') continue;
      const ex = cx + ent.x * scale;
      const ey = cy + ent.z * scale;

      if (ent.kind === 'altar') {
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'ore') {
        ctx.fillStyle = ent.depleted ? '#475569' : '#22d3ee';
        ctx.fillRect(ex - 2.6, ey - 2.6, 5.2, 5.2);
      } else if (ent.kind === 'npc') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(ex, ey - 5);
        ctx.lineTo(ex + 5, ey);
        ctx.lineTo(ex, ey + 5);
        ctx.lineTo(ex - 5, ey);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'mutant') {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'soldier' && ent.faction) {
        ctx.fillStyle = FACTION_CONFIGS[ent.faction].accentHex;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'core' && ent.faction) {
        ctx.fillStyle = FACTION_CONFIGS[ent.faction].accentHex;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'pit_boss') {
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'keeper') {
        ctx.fillStyle = ent.faction ? FACTION_CONFIGS[ent.faction].accentHex : '#38bdf8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 6);
        ctx.lineTo(ex + 4.5, ey);
        ctx.lineTo(ex, ey + 6);
        ctx.lineTo(ex - 4.5, ey);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'loot') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(ex - 3.5, ey - 3.5, 7, 7);
      } else if (ent.kind === 'orb') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ex, ey, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Draw the 3 monumental Edge Portals with glow rings and destination pills
    for (const portal of currentPortals) {
      const px = cx + portal.x * scale;
      const py = cy + portal.z * scale;

      ctx.fillStyle = portal.accentHex + '38';
      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090f1d';
      ctx.strokeStyle = portal.accentHex;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Smart inward label offset so portal text never clips outside the circle
      const len = Math.hypot(portal.x, portal.z) || 1;
      const lx = px - (portal.x / len) * 28;
      const ly = py - (portal.z / len) * 22;

      ctx.font = '700 10px "Chakra Petch", sans-serif';
      const labelText = `→ ${portal.shortLabel}`;
      const metrics = ctx.measureText(labelText);
      const boxW = metrics.width + 10;
      const boxH = 16;

      ctx.fillStyle = 'rgba(7, 11, 21, 0.9)';
      ctx.strokeStyle = portal.accentHex + 'cc';
      ctx.lineWidth = 1;
      ctx.fillRect(lx - boxW / 2, ly - boxH / 2, boxW, boxH);
      ctx.strokeRect(lx - boxW / 2, ly - boxH / 2, boxW, boxH);

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, lx, ly + 0.5);
    }

    // Player live marker & directional arrow
    const plx = cx + hud.playerX * scale;
    const ply = cy + hud.playerZ * scale;

    ctx.fillStyle = FACTION_CONFIGS[hud.faction].accentHex + '35';
    ctx.beginPath();
    ctx.arc(plx, ply, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(plx, ply);
    ctx.rotate(-hud.playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = FACTION_CONFIGS[hud.faction].accentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(6, 6.5);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-6, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore(); // end circle clip

    // Outer compass ring & ticks
    ctx.strokeStyle = currentCfg.accentHex + '88';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UTARA (U)', cx, 11);
    ctx.fillText('SELATAN (S)', cx, cssSize - 11);
    ctx.fillText('B', 11, cy);
    ctx.fillText('T', cssSize - 11, cy);

    ctx.restore();
  }, [tab, hud.currentMap, hud.minimapEntities, hud.playerX, hud.playerZ, hud.playerYaw, hud.faction, currentCfg, currentPortals]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Peta Zona dan Peta Dunia Aetheris"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6"
      style={{ backgroundColor: 'rgba(4, 7, 15, 0.82)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-md overflow-hidden"
        style={{
          backgroundColor: 'rgba(9, 14, 26, 0.97)',
          border: `1.5px solid ${currentCfg.accentHex}88`,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.92)',
        }}
      >
        {/* Modal Header */}
        <header className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-[#070b15]">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-sm flex items-center justify-center shrink-0"
              style={{
                backgroundColor: currentCfg.accentHex + '20',
                border: `1px solid ${currentCfg.accentHex}88`,
                color: currentCfg.accentHex,
              }}
            >
              <MapIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-base md:text-lg text-slate-100 tracking-wide truncate">
                  {currentCfg.name}
                </h2>
                <span className="px-2 py-0.5 rounded-xs text-[10px] font-mono-num font-bold bg-slate-800 text-cyan-300 border border-slate-700">
                  X:{Math.round(hud.playerX)} · Z:{Math.round(hud.playerZ)}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">{currentCfg.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switcher */}
            <div className="flex items-center rounded-xs bg-[#0d1424] border border-slate-700/80 p-0.5">
              <button
                type="button"
                onClick={() => setTab('zone')}
                className={`px-3 py-1.5 rounded-xs text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'zone'
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/70'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Peta Zona Saat Ini
              </button>
              <button
                type="button"
                onClick={() => setTab('world')}
                className={`px-3 py-1.5 rounded-xs text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  tab === 'world'
                    ? 'bg-amber-500/25 text-amber-200 border border-amber-400/70'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                Peta Dunia (4 Zona)
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Peta (M / Esc)"
              className="w-9 h-9 rounded-xs flex items-center justify-center bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-5">
          {tab === 'zone' ? (
            <div className="grid grid-cols-1 lg:grid-cols-[460px_1fr] gap-5 items-start">
              {/* Left: Live Tactical Canvas */}
              <div className="flex flex-col items-center">
                <div className="p-2 rounded-md bg-[#050811] border border-slate-800 shadow-inner">
                  <canvas
                    ref={canvasRef}
                    style={{ width: 460, height: 460 }}
                    className="block max-w-full h-auto rounded-xs"
                    aria-label={`Peta Taktis ${currentCfg.name}`}
                  />
                </div>
                <div className="mt-2.5 w-full flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-[11px] text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-white border border-cyan-400 inline-block" />
                    Kamu
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#090f1d] border-2 border-cyan-400 inline-block" />
                    Gerbang Portal
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rotate-45 bg-yellow-300 inline-block" />
                    NPC Markas
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-cyan-400 inline-block" />
                    Tambang Bijih
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-yellow-300 inline-block" />
                    Pit Boss
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
                    Mutant
                  </span>
                </div>
              </div>

              {/* Right: Zone Info + Edge Portal Directory */}
              <div className="space-y-4">
                {/* Active Zone Summary */}
                <div className="p-4 rounded-sm bg-[#0c1324] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-display font-bold uppercase tracking-wider"
                      style={{ color: currentCfg.accentHex }}
                    >
                      {currentCfg.isWarzone ? 'Zona Pertempuran & Tambang Utama' : 'Zona Wilayah Bangsa'}
                    </span>
                    <span className="text-[11px] font-mono-num text-slate-400">
                      Radius {WORLD_PLAYABLE_RADIUS}m
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{currentCfg.description}</p>
                  {currentCfg.isWarzone ? (
                    <div className="pt-2 border-t border-slate-800/90 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-xs bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 flex items-center gap-1">
                        <Gem className="w-3 h-3" /> 12 Urat Tambang Prime Ore
                      </span>
                      <span className="px-2 py-0.5 rounded-xs bg-rose-500/15 border border-rose-400/40 text-rose-200 flex items-center gap-1">
                        <Swords className="w-3 h-3" />{' '}
                        {hud.coreWar.phase === 'active'
                          ? `Perang Inti AKTIF (${formatTimer(hud.coreWar.timer)})`
                          : `Perang Inti: ${formatTimer(hud.coreWar.timer)}`}
                      </span>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-slate-800/90 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded-xs bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 flex items-center gap-1">
                        <Shield className="w-3 h-3" /> 4 NPC Markas (Komandan, Tempa, Toko)
                      </span>
                      <span className="px-2 py-0.5 rounded-xs bg-amber-500/15 border border-amber-400/40 text-amber-200 flex items-center gap-1">
                        <Flame className="w-3 h-3" /> Lembah Mutant &amp; Boss Sektor
                      </span>
                    </div>
                  )}
                </div>

                {/* Edge Portals List */}
                <div className="p-4 rounded-sm bg-[#0c1324] border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-sm text-cyan-200 flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-cyan-400" />
                      Gerbang Portal Ujung Map (3 Jalur)
                    </h3>
                    <span className="text-[11px] text-slate-400">Dekati &amp; tekan [E]</span>
                  </div>

                  <div className="space-y-2.5">
                    {currentPortals.map((portal) => {
                      const dist = Math.round(
                        Math.hypot(portal.x - hud.playerX, portal.z - hud.playerZ),
                      );
                      const targetCfg = MAP_CONFIGS[portal.targetMap];
                      return (
                        <div
                          key={portal.id}
                          className="p-3 rounded-xs bg-[#080d1a] border border-slate-800/90 flex items-center justify-between gap-3"
                          style={{ borderLeft: `3px solid ${portal.accentHex}` }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="font-display font-bold text-xs md:text-sm truncate"
                                style={{ color: portal.accentHex }}
                              >
                                {portal.shortLabel}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-xs text-[10px] font-display font-semibold bg-slate-800 text-slate-300">
                                Arah {portal.directionLabel}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              {targetCfg.name}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono-num font-bold text-sm text-slate-100">
                              {dist}m
                            </div>
                            <div className="text-[10px] text-slate-400">
                              ({portal.x}, {portal.z})
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800/80">
                    Untuk berpindah map, ikuti jalan berpilar energi menuju gerbang portal di ujung
                    wilayah ini lalu masuki pusaran cahaya atau tekan{' '}
                    <strong className="text-cyan-300 font-mono-num">[E]</strong>.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: WORLD NETWORK MAP (ALL 4 INTERCONNECTED MAPS) */
            <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-5 items-stretch">
              {/* Interactive 4-Zone Connected Network Diagram */}
              <div className="relative min-h-[430px] rounded-sm bg-[#060a14] border border-slate-800 overflow-hidden p-4">
                <div className="absolute top-3 left-4 z-10">
                  <div className="text-[11px] font-display font-bold uppercase tracking-wider text-cyan-300">
                    Jaringan Portal Planet Aetheris
                  </div>
                  <div className="text-[11px] text-slate-400">
                    4 Zona saling terhubung dua arah via gerbang portal ujung map
                  </div>
                </div>

                {/* SVG Connection Routes */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {WORLD_ROUTES.map(([fromId, toId, color]) => {
                    const a = WORLD_NODE_POS[fromId];
                    const b = WORLD_NODE_POS[toId];
                    const touchesCurrent =
                      fromId === hud.currentMap || toId === hud.currentMap;
                    return (
                      <g key={`${fromId}-${toId}`}>
                        <line
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke={touchesCurrent ? color : '#475569'}
                          strokeWidth={touchesCurrent ? '0.85' : '0.45'}
                          strokeDasharray={fromId === 'crag_mine' || toId === 'crag_mine' ? undefined : '1.8 1.5'}
                          strokeOpacity={touchesCurrent ? 0.85 : 0.45}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* 4 Clickable Zone Nodes */}
                {MAP_ORDER.map((mapId) => {
                  const cfg = MAP_CONFIGS[mapId];
                  const pos = WORLD_NODE_POS[mapId];
                  const isCurrent = mapId === hud.currentMap;
                  const isSelected = mapId === inspectedMap;
                  return (
                    <button
                      key={mapId}
                      type="button"
                      onClick={() => setInspectedMap(mapId)}
                      style={{
                        left: `${pos.x}%`,
                        top: `${pos.y}%`,
                        transform: 'translate(-50%, -50%)',
                        borderColor: isSelected ? cfg.accentHex : cfg.accentHex + '70',
                        boxShadow: isCurrent
                          ? `0 0 24px ${cfg.accentHex}55`
                          : isSelected
                            ? `0 0 16px ${cfg.accentHex}38`
                            : '0 8px 20px rgba(0,0,0,0.75)',
                      }}
                      className={`absolute w-[190px] p-2.5 rounded-sm text-left cursor-pointer transition-transform hover:scale-[1.03] bg-[#0b1222]/95 border-2 ${
                        isSelected ? 'z-20' : 'z-10'
                      }`}
                    >
                      {isCurrent && (
                        <div className="mb-1">
                          <span className="inline-block px-1.5 py-0.5 rounded-xs text-[9px] font-display font-bold bg-emerald-500/25 text-emerald-200 border border-emerald-400/70">
                            POSISI KAMU
                          </span>
                        </div>
                      )}
                      <div
                        className="font-display font-bold text-xs leading-tight"
                        style={{ color: cfg.accentHex }}
                      >
                        {cfg.shortName}
                      </div>
                      <div className="text-[10px] text-slate-300 mt-0.5 line-clamp-1">
                        {cfg.isWarzone ? 'Tambang & Perang Inti' : `Markas ${FACTION_CONFIGS[cfg.ownerFaction!].name}`}
                      </div>
                      {cfg.isWarzone && (
                        <div className="mt-1.5 flex items-center gap-1 text-[10px] font-mono-num text-cyan-300">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          {hud.coreWar.phase === 'active'
                            ? `PERANG AKTIF ${formatTimer(hud.coreWar.timer)}`
                            : `Perang: ${formatTimer(hud.coreWar.timer)}`}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right: Inspected Zone Inspector */}
              <div className="p-4 rounded-sm bg-[#0c1324] border border-slate-800 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-xs font-display font-bold uppercase tracking-wider"
                      style={{ color: inspectedCfg.accentHex }}
                    >
                      {inspectedCfg.isWarzone ? 'Medan Tempur Utama' : 'Wilayah Markas Bangsa'}
                    </span>
                    {inspectedMap === hud.currentMap && (
                      <span className="px-2 py-0.5 rounded-xs text-[10px] font-display font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/60">
                        Sedang Berada Di Sini
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display font-bold text-lg text-slate-100">
                      {inspectedCfg.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{inspectedCfg.subtitle}</p>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {inspectedCfg.description}
                  </p>

                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <div className="text-xs font-display font-bold text-slate-200">
                      Jalur Portal dari {inspectedCfg.shortName}:
                    </div>
                    {inspectedPortals.map((p) => (
                      <div
                        key={p.id}
                        className="px-3 py-2 rounded-xs bg-[#080d1a] border border-slate-800/90 flex items-center justify-between text-xs"
                      >
                        <span className="font-display font-semibold" style={{ color: p.accentHex }}>
                          → {p.shortLabel}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Gerbang {p.directionLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xs bg-[#070b15] border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
                  {inspectedMap === hud.currentMap ? (
                    <>
                      Buka tab <strong className="text-cyan-300">Peta Zona Saat Ini</strong> untuk
                      melihat arah gerbang portal, jarak meter langsung, dan posisi monster sekitar.
                    </>
                  ) : (
                    <>
                      Untuk menuju <strong className="text-amber-300">{inspectedCfg.shortName}</strong>,
                      berjalanlah ke gerbang portal{' '}
                      <strong className="text-cyan-300">
                        {currentPortals.find((p) => p.targetMap === inspectedMap)?.directionLabel ??
                          'ujung map'}
                      </strong>{' '}
                      di zona tempatmu berada sekarang.
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
