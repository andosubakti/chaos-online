import { useCallback, useEffect, useRef, useState } from 'react';
import { FactionSelectOverlay } from './components/FactionSelectOverlay';
import { GameHud } from './components/GameHud';
import { InventoryGearModal } from './components/InventoryGearModal';
import { JobChangeModal } from './components/JobChangeModal';
import { NpcModal } from './components/NpcModal';
import { StatusModal } from './components/StatusModal';
import { WorldMapModal } from './components/WorldMapModal';
import { AetherisEngine } from './game/engine';
import { loadProgress, MAP_CONFIGS } from './game/rules';
import type {
  FactionId,
  GameScreenState,
  HudSnapshot,
  MapId,
  NpcRole,
  PersistedProgress,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AetherisEngine | null>(null);

  const [screenState, setScreenState] = useState<GameScreenState>('title');
  const [selectedFaction, setSelectedFaction] = useState<FactionId>('iron');
  const [savedProgress, setSavedProgress] = useState<PersistedProgress | null>(() =>
    loadProgress(),
  );
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [activeNpc, setActiveNpc] = useState<{
    role: NpcRole;
    faction: FactionId;
    name: string;
    title: string;
  } | null>(null);

  const callbacksRef = useRef({
    onHudUpdate: (snap: HudSnapshot) => setHud(snap),
    onOpenNpc: (npc: { role: NpcRole; faction: FactionId; name: string; title: string }) => {
      setInventoryOpen(false);
      setJobModalOpen(false);
      setMapOpen(false);
      setActiveNpc(npc);
    },
    onScreenStateChange: (st: GameScreenState) => {
      setScreenState(st);
      if (st !== 'playing') {
        setActiveNpc(null);
        setInventoryOpen(false);
        setJobModalOpen(false);
        setMapOpen(false);
      }
    },
  });

  // Mount Three.js engine once cleanly inside isolated sibling ref container
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new AetherisEngine(el, {
      onHudUpdate: (snap) => callbacksRef.current.onHudUpdate(snap),
      onOpenNpc: (npc) => callbacksRef.current.onOpenNpc(npc),
      onScreenStateChange: (st) => callbacksRef.current.onScreenStateChange(st),
    });
    engineRef.current = engine;

    // Support ?autostart=1 (& optional ?faction=iron|terra|astral&map=iron_hq|terra_hq|astral_hq|crag_mine&nearPortal=1)
    const params = new URLSearchParams(window.location.search);
    const factionParam = params.get('faction') as FactionId | null;
    const initialFaction: FactionId =
      factionParam && ['iron', 'terra', 'astral'].includes(factionParam) ? factionParam : 'iron';
    const mapParam = params.get('map') as MapId | null;
    const validMap: MapId | null = mapParam && mapParam in MAP_CONFIGS ? mapParam : null;
    const nearPortal = params.get('nearPortal') === '1';

    if (params.get('autostart') === '1') {
      setSelectedFaction(initialFaction);
      engine.startGame(initialFaction, null, validMap, nearPortal);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global [I] (Inventory), [J] (Pohon Job), [M] (Peta 4 Zona), and [Esc] modal-close shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screenState !== 'playing') return;
      if (e.code === 'Escape' && !e.repeat) {
        if (mapOpen || inventoryOpen || jobModalOpen || activeNpc) {
          e.stopImmediatePropagation();
          e.preventDefault();
          setMapOpen(false);
          setInventoryOpen(false);
          setJobModalOpen(false);
          setActiveNpc(null);
          return;
        }
      }
      if (e.code === 'KeyI' && !e.repeat) {
        setActiveNpc(null);
        setJobModalOpen(false);
        setMapOpen(false);
        setInventoryOpen((v) => !v);
      } else if (e.code === 'KeyJ' && !e.repeat) {
        setActiveNpc(null);
        setInventoryOpen(false);
        setMapOpen(false);
        setJobModalOpen((v) => !v);
      } else if (e.code === 'KeyM' && !e.repeat) {
        setActiveNpc(null);
        setInventoryOpen(false);
        setJobModalOpen(false);
        setMapOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [screenState, mapOpen, inventoryOpen, jobModalOpen, activeNpc]);

  const handleSelectFaction = useCallback((faction: FactionId) => {
    setSelectedFaction(faction);
  }, []);

  const handleStart = useCallback(
    (useSaved: boolean) => {
      const engine = engineRef.current;
      if (!engine) return;
      (document.activeElement as HTMLElement | null)?.blur?.();
      engine.startGame(selectedFaction, useSaved ? savedProgress : null);
    },
    [selectedFaction, savedProgress],
  );

  const handleReturnTitle = useCallback(() => {
    setSavedProgress(loadProgress());
    setActiveNpc(null);
    setInventoryOpen(false);
    setJobModalOpen(false);
    setMapOpen(false);
    engineRef.current?.setScreenState('title');
  }, []);

  const openJobModal = useCallback(() => {
    setActiveNpc(null);
    setInventoryOpen(false);
    setMapOpen(false);
    setJobModalOpen(true);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#121826]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        data-testid="aetheris-canvas-container"
        className="fixed inset-0 w-full h-full"
      />

      {/* 3-Step Onboarding: Prolog -> Cara Bermain -> Pilih Bangsa */}
      {screenState === 'title' && (
        <FactionSelectOverlay
          selectedFaction={selectedFaction}
          onSelectFaction={handleSelectFaction}
          onStart={handleStart}
          savedProgress={savedProgress}
        />
      )}

      {/* Floating RPG HUD */}
      {screenState === 'playing' && hud && (
        <GameHud
          hud={hud}
          onTriggerSkill={(slot) => engineRef.current?.triggerSkill(slot)}
          onTriggerUltimate={() => engineRef.current?.triggerUltimate()}
          onTriggerAttack={() => engineRef.current?.triggerAttack()}
          onTriggerInteract={() => engineRef.current?.triggerInteract()}
          onUsePotion={(kind) => engineRef.current?.usePotion(kind)}
          onCycleTarget={() => engineRef.current?.cycleTarget()}
          onToggleAutoAttack={() => engineRef.current?.toggleAutoAttack()}
          onOpenInventory={() => {
            setActiveNpc(null);
            setJobModalOpen(false);
            setMapOpen(false);
            setInventoryOpen((v) => !v);
          }}
          onOpenJobModal={() => {
            setActiveNpc(null);
            setInventoryOpen(false);
            setMapOpen(false);
            setJobModalOpen((v) => !v);
          }}
          onOpenMap={() => {
            setActiveNpc(null);
            setInventoryOpen(false);
            setJobModalOpen(false);
            setMapOpen((v) => !v);
          }}
          onPause={() => engineRef.current?.setScreenState('paused')}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onTeleportBase={() => engineRef.current?.teleportToBase()}
          onCycleCamera={() => engineRef.current?.cycleCameraPreset()}
        />
      )}

      {/* World & Zone Tactical Map Modal ([M]) */}
      {screenState === 'playing' && mapOpen && hud && (
        <WorldMapModal hud={hud} onClose={() => setMapOpen(false)} />
      )}

      {/* RF Character, Dual-Pane Equipment & 5-Bag Inventory Modal ([I]) */}
      {screenState === 'playing' && inventoryOpen && hud && (
        <InventoryGearModal
          hud={hud}
          onClose={() => setInventoryOpen(false)}
          onEquipWeapon={(weaponId) =>
            engineRef.current?.equipWeapon(weaponId) ?? {
              ok: false,
              message: 'Mesin belum siap.',
            }
          }
          onEquipArmor={(armorId) =>
            engineRef.current?.equipArmor(armorId) ?? {
              ok: false,
              message: 'Mesin belum siap.',
            }
          }
          onEquipAccessory={(id, slot) => engineRef.current?.equipAccessory(id, slot)}
          onUsePotion={(kind) => engineRef.current?.usePotion(kind)}
          onOpenJobModal={openJobModal}
        />
      )}

      {/* RF Job Career Tree & Lv.3 / Lv.5 Selection Modal ([J]) */}
      {screenState === 'playing' && jobModalOpen && hud && (
        <JobChangeModal
          hud={hud}
          onClose={() => setJobModalOpen(false)}
          onSelectJob={(classId) =>
            engineRef.current?.selectJob(classId) ?? { ok: false, message: 'Mesin belum siap.' }
          }
          onPromoteClass={() =>
            engineRef.current?.promoteClass() ?? { ok: false, message: 'Mesin belum siap.' }
          }
        />
      )}

      {/* Base NPC Interaction Modal */}
      {screenState === 'playing' && activeNpc && hud && (
        <NpcModal
          npc={activeNpc}
          hud={hud}
          onClose={() => setActiveNpc(null)}
          onAcceptQuest={(id) => engineRef.current?.acceptQuest(id)}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onOpenJobModal={openJobModal}
          onPromoteClass={() =>
            engineRef.current?.promoteClass() ?? { ok: false, message: 'Mesin belum siap.' }
          }
          onRefineOre={(batches, kind) =>
            engineRef.current?.refineOre(batches, kind) ?? {
              ok: false,
              message: 'Mesin belum siap.',
            }
          }
          onUpgradeWeapon={(useStabilizer) =>
            engineRef.current?.upgradeWeapon(useStabilizer) ?? {
              ok: false,
              outcome: 'insufficient',
              message: 'Mesin belum siap.',
              newLevel: hud.weaponLevel,
            }
          }
          onUpgradeArmor={(useStabilizer) =>
            engineRef.current?.upgradeArmor(useStabilizer) ?? {
              ok: false,
              outcome: 'insufficient',
              message: 'Mesin belum siap.',
              newLevel: hud.armorLevel,
            }
          }
          onBuyItem={(item, qty) =>
            engineRef.current?.buyItem(item, qty) ?? { ok: false, message: 'Mesin belum siap.' }
          }
          onBuyWeapon={(weaponId) =>
            engineRef.current?.buyWeapon(weaponId) ?? { ok: false, message: 'Mesin belum siap.' }
          }
          onBuyArmor={(armorId) =>
            engineRef.current?.buyArmor(armorId) ?? { ok: false, message: 'Mesin belum siap.' }
          }
          onSellLoot={() =>
            engineRef.current?.sellLoot() ?? { ok: false, message: 'Mesin belum siap.' }
          }
        />
      )}

      {/* Pause & Game Over / Respawn Modal */}
      {(screenState === 'paused' || screenState === 'gameover') && hud && (
        <StatusModal
          mode={screenState}
          hud={hud}
          onResume={() => engineRef.current?.setScreenState('playing')}
          onRespawn={() => engineRef.current?.respawnPlayer()}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
