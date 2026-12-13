import { useState } from 'react';
import { Award, CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import {
  CLASS_CONFIGS,
  FACTION_CONFIGS,
  getCharacterJobTitle,
  getClassesForFaction,
  JOB_PROMOTE_LEVEL,
  JOB_SELECT_LEVEL,
} from '../game/rules';
import type { ClassId, HudSnapshot } from '../game/types';

interface JobChangeModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onSelectJob: (classId: ClassId) => { ok: boolean; message: string };
  onPromoteClass: () => { ok: boolean; message: string };
}

export function JobChangeModal({
  hud,
  onClose,
  onSelectJob,
  onPromoteClass,
}: JobChangeModalProps) {
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const cfg = FACTION_CONFIGS[hud.faction];
  const factionClasses = getClassesForFaction(hud.faction);
  const currentCls = hud.classId ? CLASS_CONFIGS[hud.classId] : null;
  const title = getCharacterJobTitle(hud.faction, hud.classId, hud.promoted);

  const canPickJob = hud.level >= JOB_SELECT_LEVEL && !hud.classId;
  const canPromote = hud.level >= JOB_PROMOTE_LEVEL && Boolean(hud.classId) && !hud.promoted;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#060a12]/80"
      role="dialog"
      aria-modal="true"
      aria-label="Pohon Karir dan Pemilihan Job"
    >
      <div
        className="w-full max-w-3xl rounded-md overflow-hidden"
        style={{
          backgroundColor: '#0e1628',
          border: `1.5px solid ${cfg.accentHex}85`,
          boxShadow: '0 26px 60px rgba(0, 0, 0, 0.92)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#080d18] border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-50 leading-tight">
                Pohon Karir Job {cfg.name} [J]
              </h2>
              <p className="text-xs text-slate-400">
                Status Saat Ini: <strong className="text-slate-100">{title}</strong> (Level {hud.level})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pohon Job"
            className="w-8 h-8 flex items-center justify-center rounded-xs bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto aetheris-scroll">
          {feedback && (
            <div
              className={`px-3.5 py-2 rounded-xs text-xs font-medium border ${
                feedback.tone === 'ok'
                  ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/70 border-rose-500/60 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Progression Steps Strip */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xs bg-[#090f1d] border border-emerald-500/50">
              <div className="text-[10px] text-emerald-300 font-mono-num">TAHAP 0 · LV.1–2</div>
              <div className="font-display font-bold text-slate-100 mt-0.5">
                Rekrut {cfg.name.split(' ')[0]}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Latihan dasar &amp; PT senjata</div>
            </div>

            <div
              className="p-3 rounded-xs bg-[#090f1d]"
              style={{
                border: hud.classId
                  ? '1px solid rgba(52, 211, 153, 0.55)'
                  : canPickJob
                    ? '1.5px solid #22d3ee'
                    : '1px solid rgba(100, 116, 139, 0.35)',
              }}
            >
              <div className="text-[10px] text-cyan-300 font-mono-num">
                TAHAP 1 · LV.{JOB_SELECT_LEVEL}
              </div>
              <div className="font-display font-bold text-slate-100 mt-0.5">
                {currentCls ? currentCls.name : 'Pilih Job Pertama'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {currentCls
                  ? 'Aktif · Ultimate [4] terbuka'
                  : canPickJob
                    ? 'SIAP DIPILIH SEKARANG!'
                    : `Terkunci (Lv.${hud.level}/${JOB_SELECT_LEVEL})`}
              </div>
            </div>

            <div
              className="p-3 rounded-xs bg-[#090f1d]"
              style={{
                border: hud.promoted
                  ? '1px solid rgba(52, 211, 153, 0.55)'
                  : canPromote
                    ? '1.5px solid #facc15'
                    : '1px solid rgba(100, 116, 139, 0.35)',
              }}
            >
              <div className="text-[10px] text-amber-300 font-mono-num">
                TAHAP 2 · LV.{JOB_PROMOTE_LEVEL}
              </div>
              <div className="font-display font-bold text-slate-100 mt-0.5">
                {hud.promoted && currentCls ? currentCls.promotedName : 'Promosi Job Elit'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {hud.promoted
                  ? 'Tercapai (+15% seluruh stat)'
                  : canPromote
                    ? 'SIAP DIPROMOSIKAN!'
                    : `Terkunci (Lv.${hud.level}/${JOB_PROMOTE_LEVEL})`}
              </div>
            </div>
          </div>

          {/* 3 Specialization Job Cards */}
          <div>
            <div className="text-xs font-display font-bold text-slate-200 mb-2">
              Pilihan Job Bangsa {cfg.name} (Terbuka di Level {JOB_SELECT_LEVEL})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {factionClasses.map((cls) => {
                const isChosen = hud.classId === cls.id;
                return (
                  <div
                    key={cls.id}
                    className="p-3.5 rounded-xs bg-[#090f1d] flex flex-col justify-between gap-3"
                    style={{
                      border: isChosen
                        ? `2px solid ${cfg.accentHex}`
                        : canPickJob
                          ? '1px solid rgba(34, 211, 238, 0.55)'
                          : '1px solid rgba(71, 85, 105, 0.5)',
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-sm text-slate-50">
                            {cls.name}
                          </div>
                          <div className="text-[11px]" style={{ color: cfg.accentHex }}>
                            {cls.roleLabel}
                          </div>
                        </div>
                        {isChosen && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>

                      <p className="text-[11px] text-slate-300 leading-snug">{cls.shortDesc}</p>

                      <div className="p-2 rounded-xs bg-[#0d1527] border border-slate-800 space-y-1 text-[10px]">
                        <div className="text-slate-400">
                          Senjata Utama: <strong className="text-slate-200">{cls.recommendedWeapon}</strong>
                        </div>
                        <div className="font-mono-num text-emerald-300">
                          +{cls.bonusHp} HP · +{cls.bonusAttack} ATK · +{cls.bonusDefense} DEF
                        </div>
                        <div className="flex items-center gap-1 text-amber-300 pt-0.5">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>Ulti [4]: {cls.ultimateName}</span>
                        </div>
                        <div className="text-cyan-300 font-mono-num">
                          Lv.{JOB_PROMOTE_LEVEL} Elit → {cls.promotedName}
                        </div>
                      </div>
                    </div>

                    {isChosen ? (
                      <div className="py-1.5 text-center rounded-xs text-xs font-display font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                        Job Aktif
                      </div>
                    ) : !hud.classId ? (
                      <button
                        type="button"
                        disabled={!canPickJob}
                        onClick={() => {
                          const res = onSelectJob(cls.id);
                          setFeedback({ text: res.message, tone: res.ok ? 'ok' : 'err' });
                        }}
                        className="w-full py-2 rounded-xs text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                        style={{
                          backgroundColor: canPickJob ? cfg.accentHex : '#1e293b',
                          color: canPickJob ? '#020617' : '#94a3b8',
                        }}
                      >
                        {!canPickJob && <Lock className="w-3.5 h-3.5" />}
                        {canPickJob ? `Pilih ${cls.name}` : `Butuh Lv.${JOB_SELECT_LEVEL}`}
                      </button>
                    ) : (
                      <div className="py-1.5 text-center rounded-xs text-[11px] text-slate-500 bg-slate-900">
                        Jalur Lain
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Stage 2 Elite Job Promotion Action */}
          {currentCls && (
            <div
              className="p-4 rounded-xs bg-[#090f1d] flex flex-wrap items-center justify-between gap-3"
              style={{
                border: hud.promoted
                  ? '1px solid rgba(52, 211, 153, 0.6)'
                  : canPromote
                    ? '1.5px solid #facc15'
                    : '1px solid rgba(100, 116, 139, 0.35)',
              }}
            >
              <div>
                <div className="font-display font-bold text-sm text-amber-300">
                  Promosi Job Elit (Level {JOB_PROMOTE_LEVEL}): {currentCls.name} →{' '}
                  {currentCls.promotedName}
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Memberikan peningkatan permanen +15% Serangan, +15% Pertahanan, dan +15% HP/FP maksimal.
                </p>
              </div>
              {hud.promoted ? (
                <span className="px-3 py-1.5 rounded-xs text-xs font-display font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                  Promosi Elit Tercapai
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!canPromote}
                  onClick={() => {
                    const res = onPromoteClass();
                    setFeedback({ text: res.message, tone: res.ok ? 'ok' : 'err' });
                  }}
                  className="px-4 py-2 rounded-xs text-xs font-display font-bold bg-amber-400 text-slate-950 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                >
                  {canPromote ? 'Promosikan Sekarang!' : `Butuh Lv.${JOB_PROMOTE_LEVEL}`}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
