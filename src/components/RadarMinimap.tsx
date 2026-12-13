import { useEffect, useRef } from 'react';
import {
  CORE_POSITIONS,
  FACTION_CONFIGS,
  getPortalsForMap,
  MAP_CONFIGS,
  WORLD_PLAYABLE_RADIUS,
} from '../game/rules';
import type { FactionId, MapId, MinimapEntity } from '../game/types';

interface RadarMinimapProps {
  currentMap: MapId;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  playerFaction: FactionId;
  entities: MinimapEntity[];
  onClick?: () => void;
}

export function RadarMinimap({
  currentMap,
  playerX,
  playerZ,
  playerYaw,
  playerFaction,
  entities,
  onClick,
}: RadarMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 140;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 4;
    const scale = radius / (WORLD_PLAYABLE_RADIUS * 1.04);
    const mapCfg = MAP_CONFIGS[currentMap];
    const portals = getPortalsForMap(currentMap);

    ctx.clearRect(0, 0, size, size);
    ctx.save();

    // Circular radar clip
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Biome-tinted dark radar backdrop
    ctx.fillStyle =
      currentMap === 'iron_hq'
        ? '#12121b'
        : currentMap === 'terra_hq'
          ? '#151420'
          : currentMap === 'astral_hq'
            ? '#131024'
            : '#0c1524';
    ctx.fillRect(0, 0, size, size);

    // Range rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 85 * scale, 0, Math.PI * 2);
    ctx.stroke();

    const hubX = mapCfg.hqPos ? mapCfg.hqPos.x : 0;
    const hubZ = mapCfg.hqPos ? mapCfg.hqPos.z : 0;

    // 3 Highways connecting hub to the 3 edge portals
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 2;
    for (const portal of portals) {
      ctx.beginPath();
      ctx.moveTo(cx + hubX * scale, cy + hubZ * scale);
      ctx.lineTo(cx + portal.x * scale, cy + portal.z * scale);
      ctx.stroke();
    }

    // Active map centerpiece: HQ plateau OR Crag Basin crater
    if (mapCfg.hqPos && mapCfg.ownerFaction) {
      const accent = FACTION_CONFIGS[mapCfg.ownerFaction].accentHex;
      ctx.fillStyle = accent + '30';
      ctx.strokeStyle = accent + 'bb';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx + mapCfg.hqPos.x * scale, cy + mapCfg.hqPos.z * scale, 26 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.1)';
      ctx.beginPath();
      ctx.arc(cx, cy, 52 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
      ctx.stroke();

      (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
        const c = CORE_POSITIONS[f];
        ctx.fillStyle = FACTION_CONFIGS[f].accentHex + '28';
        ctx.beginPath();
        ctx.arc(cx + c.x * scale, cy + c.z * scale, 10 * scale, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Draw world entities
    for (const ent of entities) {
      const ex = cx + ent.x * scale;
      const ey = cy + ent.z * scale;

      if (ent.kind === 'portal') {
        ctx.fillStyle = '#090f1d';
        ctx.strokeStyle = ent.accentHex ?? '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'altar') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'ore') {
        ctx.fillStyle = ent.depleted ? '#475569' : '#22d3ee';
        ctx.fillRect(ex - 1.8, ey - 1.8, 3.6, 3.6);
      } else if (ent.kind === 'npc') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(ex, ey - 3.4);
        ctx.lineTo(ex + 3.4, ey);
        ctx.lineTo(ex, ey + 3.4);
        ctx.lineTo(ex - 3.4, ey);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'mutant') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'soldier' && ent.faction) {
        ctx.fillStyle = FACTION_CONFIGS[ent.faction].accentHex;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'core' && ent.faction) {
        ctx.fillStyle = FACTION_CONFIGS[ent.faction].accentHex;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'pit_boss') {
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'keeper') {
        ctx.fillStyle = ent.faction ? FACTION_CONFIGS[ent.faction].accentHex : '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(ex, ey - 4.2);
        ctx.lineTo(ex + 3.2, ey);
        ctx.lineTo(ex, ey + 4.2);
        ctx.lineTo(ex - 3.2, ey);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'loot') {
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.fillRect(ex - 2.6, ey - 2.6, 5.2, 5.2);
        ctx.strokeRect(ex - 2.6, ey - 2.6, 5.2, 5.2);
      } else if (ent.kind === 'orb') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Player marker & heading arrow
    const px = cx + playerX * scale;
    const py = cy + playerZ * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = FACTION_CONFIGS[playerFaction].accentHex;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4, 4.5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Outer metallic compass bezel
    ctx.strokeStyle = mapCfg.accentHex + '99';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal markers (U = Utara, S = Selatan, T = Timur, B = Barat)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('U', cx, 11);
    ctx.fillText('S', cx, size - 11);
    ctx.fillText('B', 11, cy);
    ctx.fillText('T', size - 11, cy);
  }, [currentMap, playerX, playerZ, playerYaw, playerFaction, entities]);

  return (
    <canvas
      ref={canvasRef}
      width={140}
      height={140}
      onClick={onClick}
      title="Klik atau tekan [M] untuk membuka Peta Dunia & Portal"
      className={`block rounded-full ${onClick ? 'cursor-pointer' : ''}`}
      aria-label="Peta Radar Planet Aetheris"
    />
  );
}
