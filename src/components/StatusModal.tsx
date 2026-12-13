import type { GameScreenState, HudSnapshot } from '../game/types';

interface StatusModalProps {
  mode: Extract<GameScreenState, 'paused' | 'gameover'>;
  hud: HudSnapshot;
  onResume: () => void;
  onRespawn: () => void;
  onReturnTitle: () => void;
}

export function StatusModal({
  mode,
  hud,
  onResume,
  onRespawn,
  onReturnTitle,
}: StatusModalProps) {
  const isGameOver = mode === 'gameover';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#070b14]/80"
      role="dialog"
      aria-modal="true"
      aria-label={isGameOver ? 'Tumbang di Medan Perang' : 'Permainan Dijeda'}
    >
      <div
        className="w-full max-w-md p-6 rounded-md text-center space-y-5"
        style={{
          backgroundColor: '#111829',
          border: isGameOver
            ? '1px solid rgba(244, 63, 94, 0.7)'
            : '1px solid rgba(148, 163, 184, 0.35)',
          boxShadow: '0 24px 48px rgba(0, 0, 0, 0.85)',
        }}
      >
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50">
            {isGameOver ? 'Tumbang di Medan Perang' : 'Permainan Dijeda'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {isGameOver
              ? 'Progres level, PT, dan senjatamu tetap aman. Bangkit kembali di markas faksi untuk melanjutkan pertempuran.'
              : 'Pertempuran Planet Aetheris dihentikan sementara.'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-2.5 rounded-xs bg-[#0b101d] border border-slate-800">
            <div className="text-[11px] text-slate-400">Level</div>
            <div className="font-mono-num text-lg font-bold text-slate-100">{hud.level}</div>
          </div>
          <div className="p-2.5 rounded-xs bg-[#0b101d] border border-slate-800">
            <div className="text-[11px] text-slate-400">Musuh Kalah</div>
            <div className="font-mono-num text-lg font-bold text-rose-400">{hud.kills}</div>
          </div>
          <div className="p-2.5 rounded-xs bg-[#0b101d] border border-slate-800">
            <div className="text-[11px] text-slate-400">Ore Ditambang</div>
            <div className="font-mono-num text-lg font-bold text-cyan-300">{hud.oreMined}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isGameOver ? (
            <button
              type="button"
              data-start="true"
              onClick={onRespawn}
              className="w-full py-2.5 rounded-xs font-display font-bold text-sm bg-rose-500 text-slate-950 hover:bg-rose-400 cursor-pointer"
            >
              Bangkit di Markas
            </button>
          ) : (
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-xs font-display font-bold text-sm bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              Lanjutkan Permainan
            </button>
          )}
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded-xs font-display font-semibold text-sm bg-slate-800 text-slate-100 border border-slate-600 hover:border-slate-400 cursor-pointer"
          >
            Ganti Faksi / Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
}
