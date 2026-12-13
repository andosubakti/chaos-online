import { useEffect, useRef } from 'react';
import { BASE_POSITIONS, FACTION_CONFIGS, WORLD_PLAYABLE_RADIUS } from '../game/rules';
import type { FactionId, MinimapEntity } from '../game/types';

interface RadarMinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  playerFaction: FactionId;
  entities: MinimapEntity[];
}

export function RadarMinimap({
  playerX,
  playerZ,
  playerYaw,
  playerFaction,
  entities,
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

    ctx.clearRect(0, 0, size, size);
    ctx.save();

    // Circular radar clip
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Dark twilight terrain backdrop
    ctx.fillStyle = '#0d1424';
    ctx.fillRect(0, 0, size, size);

    // Mid-Ring Wilds & Crag Basin zone rings
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 56 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Crag Basin crater fill
    ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.beginPath();
    ctx.arc(cx, cy, 27 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.stroke();

    // 3 Faction roads connecting bases to Crag Basin
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2.2;
    (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
      const b = BASE_POSITIONS[f];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + b.x * scale, cy + b.z * scale);
      ctx.stroke();
    });

    // Faction base territories
    (['iron', 'terra', 'astral'] as FactionId[]).forEach((f) => {
      const b = BASE_POSITIONS[f];
      ctx.fillStyle = FACTION_CONFIGS[f].accentHex + '33';
      ctx.strokeStyle = FACTION_CONFIGS[f].accentHex + 'aa';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx + b.x * scale, cy + b.z * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Draw world entities
    for (const ent of entities) {
      const ex = cx + ent.x * scale;
      const ey = cy + ent.z * scale;

      if (ent.kind === 'altar') {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ent.kind === 'ore') {
        ctx.fillStyle = ent.depleted ? '#475569' : '#22d3ee';
        ctx.fillRect(ex - 2, ey - 2, 4, 4);
      } else if (ent.kind === 'npc') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(ex, ey - 3.5);
        ctx.lineTo(ex + 3.5, ey);
        ctx.lineTo(ex, ey + 3.5);
        ctx.lineTo(ex - 3.5, ey);
        ctx.closePath();
        ctx.fill();
      } else if (ent.kind === 'mutant') {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'soldier' && ent.faction) {
        ctx.fillStyle = FACTION_CONFIGS[ent.faction].accentHex;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (ent.kind === 'core' && ent.faction) {
        ctx.fillStyle = FACTION_CONFIGS[ent.faction].accentHex;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ent.kind === 'pit_boss') {
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.4, 0, Math.PI * 2);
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
        ctx.fillRect(ex - 3, ey - 3, 6, 6);
        ctx.strokeRect(ex - 3, ey - 3, 6, 6);
      } else if (ent.kind === 'orb') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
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
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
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
  }, [playerX, playerZ, playerYaw, playerFaction, entities]);

  return (
    <canvas
      ref={canvasRef}
      width={140}
      height={140}
      className="block rounded-full"
      aria-label="Peta Radar Planet Aetheris"
    />
  );
}
