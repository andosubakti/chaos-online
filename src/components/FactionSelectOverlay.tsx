import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Crosshair,
  Flame,
  Shield,
  Swords,
} from 'lucide-react';
import {
  ARMOR_CATALOG,
  FACTION_CONFIGS,
  getArmorId,
  getClassesForFaction,
  getWeaponById,
  JOB_PROMOTE_LEVEL,
  JOB_SELECT_LEVEL,
} from '../game/rules';
import type { FactionId, PersistedProgress } from '../game/types';
import { AetherisTitleEmblem, FactionCrestSvg } from './FactionIcons';

interface FactionSelectOverlayProps {
  selectedFaction: FactionId;
  onSelectFaction: (faction: FactionId) => void;
  onStart: (useSaved: boolean) => void;
  savedProgress: PersistedProgress | null;
}

type OnboardingStep = 'prologue' | 'howtoplay' | 'faction';

const FACTION_ORDER: FactionId[] = ['iron', 'terra', 'astral'];

const PROLOGUE_IMAGE = '/src/assets/images/prologue_dark_scifi_1797174014031.jpg';
const FACTION_IMAGES: Record<FactionId, string> = {
  iron: '/src/assets/images/faction_iron_dark_scifi_1797174009363.jpg',
  terra: '/src/assets/images/faction_terra_dark_scifi_1797174010600.jpg',
  astral: '/src/assets/images/faction_astral_dark_scifi_1797174013967.jpg',
};

const FACTION_ARCHON_TITLES: Record<FactionId, string> = {
  iron: 'Zirah Puncak: Archon Exo-Titan Mk-VII',
  terra: 'Zirah Puncak: Legiun Emas Federasi',
  astral: 'Zirah Puncak: Archon Surgawi Aether',
};

export function FactionSelectOverlay({
  selectedFaction,
  onSelectFaction,
  onStart,
  savedProgress,
}: FactionSelectOverlayProps) {
  const [step, setStep] = useState<OnboardingStep>('prologue');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' && step === 'faction') {
        const idx = FACTION_ORDER.indexOf(selectedFaction);
        onSelectFaction(FACTION_ORDER[(idx + 2) % 3]);
      } else if (e.code === 'ArrowRight' && step === 'faction') {
        const idx = FACTION_ORDER.indexOf(selectedFaction);
        onSelectFaction(FACTION_ORDER[(idx + 1) % 3]);
      } else if (e.code === 'Enter') {
        e.preventDefault();
        if (step === 'prologue') setStep('howtoplay');
        else if (step === 'howtoplay') setStep('faction');
        else onStart(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, selectedFaction, onSelectFaction, onStart]);

  const activeFactionCfg = FACTION_CONFIGS[selectedFaction];
  const factionClasses = getClassesForFaction(selectedFaction);
  const starterWeapon = getWeaponById(activeFactionCfg.starterWeaponId, selectedFaction);
  const starterArmorUpper = ARMOR_CATALOG[getArmorId(selectedFaction, 1, 'upper')];
  const hasSavedForSelected = savedProgress && savedProgress.faction === selectedFaction;

  // Normalize stat bars cleanly for visual comparison
  const statBars = [
    { label: 'Vitalitas HP', value: activeFactionCfg.baseStats.maxHp, max: 360, color: '#f43f5e' },
    { label: 'Serangan Dasar', value: activeFactionCfg.baseStats.attack, max: 34, color: '#f97316' },
    { label: 'Pertahanan', value: activeFactionCfg.baseStats.defense, max: 18, color: '#38bdf8' },
    { label: 'Energi Force', value: activeFactionCfg.baseStats.maxEnergy, max: 180, color: '#a855f7' },
    {
      label: 'Kecepatan',
      value: Math.round(activeFactionCfg.baseStats.speed * 10),
      max: 115,
      color: '#34d399',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between px-4 py-3.5 md:px-8 md:py-5 overflow-y-auto aetheris-scroll"
      style={{
        background:
          step === 'faction'
            ? `radial-gradient(circle at 26% 32%, ${activeFactionCfg.accentHex}16 0%, rgba(5, 8, 15, 0.94) 55%, rgba(3, 5, 10, 0.97) 100%)`
            : 'radial-gradient(circle at 50% 18%, rgba(14, 28, 48, 0.72) 0%, rgba(5, 8, 15, 0.95) 60%, rgba(3, 5, 10, 0.98) 100%)',
      }}
    >
      {/* Top Header: Emblem + 3-Step Onboarding Progress Navigation */}
      <div className="w-full max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AetherisTitleEmblem />
        </div>

        <nav
          aria-label="Tahap Memulai Permainan"
          className="flex items-center gap-1.5 p-1 rounded-md bg-[#080d17] border border-slate-800/90"
        >
          {(
            [
              { id: 'prologue' as const, num: '1', label: 'Prolog Cerita' },
              { id: 'howtoplay' as const, num: '2', label: 'Cara Bermain' },
              { id: 'faction' as const, num: '3', label: 'Pilih Bangsa' },
            ] as const
          ).map((item) => {
            const active = step === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStep(item.id)}
                className={`px-3.5 py-1.5 rounded-xs text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {item.num}. {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* MAIN CONTENT BODY */}
      <div className="w-full max-w-6xl mx-auto my-auto py-3">
        {/* STEP 1: PROLOG CERITA */}
        {step === 'prologue' && (
          <section
            aria-label="Prolog Kisah Planet Aetheris"
            className="rounded-lg overflow-hidden border border-slate-800 bg-[#090e1a]"
            style={{ boxShadow: '0 28px 70px rgba(0, 0, 0, 0.9)' }}
          >
            {/* Dark Sci-Fi Hero Key-Art Banner */}
            <div
              className="relative h-[270px] md:h-[360px] w-full overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #060a14 0%, #0d172a 60%, #08121f 100%)',
              }}
            >
              <img
                src={PROLOGUE_IMAGE}
                alt="Pemandangan Dark Sci-Fi Kawah Crag Basin Planet Aetheris"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090e1a] via-[#090e1a]/45 to-black/25" />
              <div className="absolute bottom-5 left-6 right-6 md:bottom-7 md:left-8 md:right-8">
                <div className="text-xs font-display font-semibold tracking-wider text-cyan-300/95">
                  Kronik Galaksi · Tahun Koloni 4102
                </div>
                <h1 className="font-display text-2xl md:text-4xl font-bold text-slate-50 mt-1 leading-tight text-balance">
                  Perang Tiga Bangsa di Planet Aetheris
                </h1>
              </div>
            </div>

            {/* 3-Chapter Prologue Story */}
            <div className="p-5 md:p-7 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-cyan-300">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    01. Warisan Aetherstone
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Peradaban purba Aetherian meninggalkan kawah kristal raksasa{' '}
                    <strong className="text-slate-100">Crag Basin</strong> yang menyimpan bijih energi{' '}
                    <strong className="text-cyan-300">Prime Ore</strong>. Siapa pun yang menguasai tambang
                    itu memegang kendali seluruh sektor galaksi.
                  </p>
                </div>

                <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-amber-300">
                    <Swords className="w-4 h-4 shrink-0" />
                    02. Benturan Tiga Ideologi
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-orange-300">Iron Dominion</strong> (kekaisaran cyborg baja),{' '}
                    <strong className="text-amber-300">Terra Union</strong> (federasi pilot Battle Mech
                    MAU), dan <strong className="text-cyan-300">Astral Order</strong> (aliansi manusia
                    sihir Force) bertempur tanpa henti memperebutkan Crag Basin.
                  </p>
                </div>

                <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-rose-300">
                    <Flame className="w-4 h-4 shrink-0" />
                    03. Ritual Perang Inti
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Setiap siklus Perang Inti, perisai Control Core terbuka. Hancurkan Core lawan, antar{' '}
                    <strong className="text-slate-100">Core Orb</strong> ke Altar Tengah, dan bangkitkan{' '}
                    <strong className="text-amber-200">Penjaga Aetherstone</strong> demi kejayaan bangsamu.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/90">
                <p className="text-xs text-slate-400">
                  Kamu memulai sebagai <strong className="text-slate-200">Rekrut Lv. 1</strong> dengan
                  zirah pemula, menaikkan tier senjata &amp; zirah hingga Relik Archon, lalu memilih Job di{' '}
                  <strong className="text-cyan-300">Lv. {JOB_SELECT_LEVEL}</strong>.
                </p>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep('faction')}
                    className="px-4 py-2.5 rounded-md text-xs font-display font-semibold text-slate-300 bg-[#0e1628] border border-slate-700/80 hover:border-slate-500 cursor-pointer whitespace-nowrap"
                  >
                    Langsung Pilih Bangsa
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('howtoplay')}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-md font-display font-bold text-sm text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer whitespace-nowrap"
                  >
                    Lanjut: Cara Bermain
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: CARA BERMAIN (HOW TO PLAY) */}
        {step === 'howtoplay' && (
          <section
            aria-label="Panduan Cara Bermain"
            className="rounded-lg border border-slate-800 bg-[#090e1a] p-5 md:p-7 space-y-5"
            style={{ boxShadow: '0 28px 70px rgba(0, 0, 0, 0.9)' }}
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-slate-800/90 pb-4">
              <div>
                <div className="text-xs font-display font-semibold text-cyan-300 tracking-wider">
                  Panduan Rekrut · Mekanik Tempur Aetheris
                </div>
                <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-50 mt-0.5 text-balance">
                  Cara Bermain Aetheris: Perang Inti
                </h1>
              </div>
              <p className="text-xs text-slate-400 max-w-md">
                Pahami 4 pilar utama di bawah ini agar kamu langsung menguasai pertempuran, tambang Crag
                Basin, zirah bertingkat, dan jalur Job.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 1: Complete Controls & Menu Shortcuts */}
              <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-display font-bold text-cyan-300">
                  <Crosshair className="w-4 h-4 shrink-0" />
                  1. Kontrol &amp; Pintasan (Shortcut)
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-slate-100">W A S D</strong> · Gerak Karakter
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-slate-100">Mouse / Scroll</strong> · Putar &amp;
                    Zoom
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-rose-300">Tab / Klik</strong> · Kunci Target
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-rose-300">Spasi / F</strong> · Serang &amp; Auto
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-amber-300">1 2 3 4</strong> · Skill &amp;
                    Ultimate
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-emerald-300">Q / Z / E</strong> · Ramuan &amp;
                    Aksi
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-cyan-300">I / J / M</strong> · Inventory,
                    Job &amp; Peta
                  </div>
                  <div className="px-2 py-1.5 rounded-xs bg-[#0b1220] border border-slate-800/80">
                    <strong className="font-mono-num text-slate-200">C / R / N / P</strong> · Kamera,
                    Suara, Jeda
                  </div>
                </div>
              </div>

              {/* Card 2: PT & Level-Gated Job System */}
              <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-display font-bold text-amber-300">
                  <Award className="w-4 h-4 shrink-0" />
                  2. Sistem PT &amp; Pilih Job Bertahap
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  <li>
                    • <strong className="text-slate-100">Level 1–2 (Rekrut):</strong> Berburu mutant di
                    Lembah Cartella untuk menaikkan Level &amp;{' '}
                    <strong className="text-amber-300">PT (Melee, Ranged, Force, Defense)</strong> sesuai
                    senjata yang dipakai.
                  </li>
                  <li>
                    • <strong className="text-cyan-300">Level {JOB_SELECT_LEVEL} (Pilih Job Pertama):</strong>{' '}
                    Buka Pohon Job atau temui Komandan Bangsa untuk memilih 1 dari 3 Job spesialisasi
                    &amp; membuka <strong className="text-amber-300">Ultimate [4]</strong>.
                  </li>
                  <li>
                    • <strong className="text-amber-300">Level {JOB_PROMOTE_LEVEL} (Promosi Job Elit):</strong>{' '}
                    Promosikan Job-mu menjadi Kelas Elit (+15% seluruh stat tempur).
                  </li>
                </ul>
              </div>

              {/* Card 3: Multi-Weapon, 5-Slot Tiered Armor, Mining & +7 Upgrade */}
              <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-display font-bold text-emerald-300">
                  <Swords className="w-4 h-4 shrink-0" />
                  3. Senjata, 5 Slot Zirah &amp; Tempa +7
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  <li>
                    • Tersedia 7 tipe senjata &amp; 5 slot zirah (<strong className="text-slate-100">Helm, Atasan, Bawahan, Tangan, Sepatu</strong>) dari Tier 1 Rekrut hingga Tier 3 Relik Archon.
                  </li>
                  <li>
                    • Beli senjata baru, zirah bertingkat, atau ramuan di{' '}
                    <strong className="text-emerald-300">Pedagang Logistik</strong> markas — lengkapi set
                    5/5 untuk Bonus Set &amp; tampilan 3D epik.
                  </li>
                  <li>
                    • Tambang <strong className="text-cyan-300">Prime Ore</strong> di Crag Basin → Murnikan
                    di <strong className="text-cyan-300">Ahli Tambang</strong> → Tempa Senjata (Ignis)
                    &amp; Zirah (Favor) hingga <strong className="text-amber-300">+7</strong> di Pandai
                    Besi.
                  </li>
                </ul>
              </div>

              {/* Card 4: Core War, CPT Rank & Pit Bosses */}
              <div className="p-4 rounded-md bg-[#060a14] border border-slate-800/90 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-display font-bold text-rose-300">
                  <Compass className="w-4 h-4 shrink-0" />
                  4. Perang Inti, Pangkat CPT &amp; Pit Boss
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  <li>
                    • Ikuti <strong className="text-rose-300">Perang Inti (Core War)</strong> di tengah Crag
                    Basin — hancurkan Control Core lawan &amp; bawa Core Orb ke Altar Tengah untuk bonus
                    penambangan + Penjaga Aetherstone.
                  </li>
                  <li>
                    • Kalahkan prajurit bangsa lawan &amp; Pit Boss untuk mengumpulkan{' '}
                    <strong className="text-amber-300">CPT</strong> dan naik pangkat hingga{' '}
                    <strong className="text-fuchsia-300">Kandidat Archon</strong>.
                  </li>
                  <li>
                    • Tumbangkan <strong className="text-rose-300">Pit Boss Belpheron</strong> &amp;{' '}
                    <strong className="text-fuchsia-300">Kalliana</strong> untuk memungut kapsul loot 3D
                    berisi Zirah Langka &amp; Aksesori Elemental.
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800/90">
              <button
                type="button"
                onClick={() => setStep('prologue')}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-md text-xs font-display font-semibold text-slate-300 bg-[#0e1628] border border-slate-700/80 hover:border-slate-500 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Prolog
              </button>
              <button
                type="button"
                onClick={() => setStep('faction')}
                className="flex items-center gap-2 px-6 py-2.5 rounded-md font-display font-bold text-sm text-slate-950 bg-cyan-400 hover:bg-cyan-300 cursor-pointer whitespace-nowrap"
              >
                Lanjut: Pilih Bangsa
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: PILIH BANGSA (DARK SCI-FI ARCHON SHOWCASE) */}
        {step === 'faction' && (
          <section aria-label="Pemilihan Bangsa Planet Aetheris" className="space-y-3.5">
            {/* 3 Dark Sci-Fi Faction Selector Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {FACTION_ORDER.map((fid) => {
                const cfg = FACTION_CONFIGS[fid];
                const isSelected = selectedFaction === fid;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => onSelectFaction(fid)}
                    aria-pressed={isSelected}
                    className="flex items-center gap-3 p-2.5 rounded-lg text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? '#0e1626' : '#070b14',
                      border: isSelected
                        ? `1.5px solid ${cfg.accentHex}`
                        : '1px solid rgba(71, 85, 105, 0.35)',
                      boxShadow: isSelected ? `0 12px 30px -10px ${cfg.accentHex}38` : 'none',
                    }}
                  >
                    <div
                      className="relative w-14 h-16 rounded-xs overflow-hidden shrink-0 border border-slate-800"
                      style={{
                        background: `linear-gradient(160deg, #0b1120 0%, ${cfg.accentHex}24 100%)`,
                      }}
                    >
                      <img
                        src={FACTION_IMAGES[fid]}
                        alt={`Potret Archon ${cfg.name}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <FactionCrestSvg faction={fid} className="w-5 h-5 shrink-0" />
                        <span className="font-display font-bold text-sm text-slate-50 truncate">
                          {cfg.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {cfg.archetypeLabel}
                      </div>
                      <div
                        className="text-[11px] font-medium mt-1 truncate"
                        style={{ color: cfg.accentHex }}
                      >
                        {cfg.skills.s1.name}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detailed 2-Column Selected Faction Dark Sci-Fi Showcase */}
            <div
              className="rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch bg-[#080d17]"
              style={{
                border: `1px solid ${activeFactionCfg.accentHex}66`,
                boxShadow: '0 28px 68px rgba(0, 0, 0, 0.92)',
              }}
            >
              {/* Left 5 cols: Full-Height Dark Sci-Fi AI-Generated Archon Key Art */}
              <div
                className="lg:col-span-5 relative min-h-[340px] lg:min-h-[480px] overflow-hidden"
                style={{
                  background: `radial-gradient(circle at 50% 30%, ${activeFactionCfg.accentHex}20 0%, #050810 75%)`,
                }}
              >
                <img
                  src={FACTION_IMAGES[selectedFaction]}
                  alt={`Visual Dark Sci-Fi Archon ${activeFactionCfg.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                {/* Measured bottom scrim for WCAG AA legibility without obscuring armor silhouette */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050810] via-[#050810]/30 to-transparent" />
                <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#050810]/70 to-transparent" />

                {/* Top quiet unboxed metadata kicker */}
                <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between text-[11px] text-slate-300/90">
                  <span className="font-display font-semibold truncate">
                    {FACTION_ARCHON_TITLES[selectedFaction]}
                  </span>
                  <span className="font-mono-num text-slate-400 shrink-0 ml-2">Tier 3 Relik</span>
                </div>

                {/* Bottom Title & Signature Skill */}
                <div className="absolute bottom-4 left-4 right-4 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <FactionCrestSvg faction={selectedFaction} className="w-10 h-10 shrink-0" />
                    <div className="min-w-0">
                      <h2 className="font-display text-2xl font-bold text-slate-50 leading-none truncate">
                        {activeFactionCfg.name}
                      </h2>
                      <div className="text-xs text-slate-300 mt-1 truncate">
                        {activeFactionCfg.baseName} · {activeFactionCfg.currencyName}
                      </div>
                    </div>
                  </div>
                  <div
                    className="p-2.5 rounded-xs text-xs bg-[#060a13]/92 backdrop-blur-xs"
                    style={{ border: `1px solid ${activeFactionCfg.accentHex}50` }}
                  >
                    <div
                      className="font-display font-bold text-xs"
                      style={{ color: activeFactionCfg.accentHex }}
                    >
                      Skill Khas [1]: {activeFactionCfg.skills.s1.name}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                      {activeFactionCfg.skills.s1.shortDesc}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 7 cols: Lore, Tactical Stats, Starter Loadout & Career Tree */}
              <div className="lg:col-span-7 p-5 md:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* Lore Header & Chronicle */}
                  <div>
                    <div className="text-xs text-slate-400">
                      {activeFactionCfg.archetypeLabel}
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      Pemimpin: <span className="text-slate-200">{activeFactionCfg.leaderTitle}</span>
                    </div>
                    <p className="mt-1.5 text-xs md:text-sm text-slate-200 leading-relaxed">
                      {activeFactionCfg.loreChronicle}
                    </p>
                  </div>

                  {/* Stats + Strengths 2-column split */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {/* Stat Bars */}
                    <div className="p-3.5 rounded-xs bg-[#050912] border border-slate-800/90 space-y-2">
                      <div className="text-xs font-display font-bold text-slate-200">
                        Profil Tempur Dasar
                      </div>
                      {statBars.map((s) => (
                        <div key={s.label} className="space-y-0.5">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-slate-400">{s.label}</span>
                            <span className="font-mono-num tabular-nums font-bold text-slate-100">
                              {s.value}
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-800/90 rounded-xs overflow-hidden">
                            <div
                              className="h-full"
                              style={{
                                width: `${Math.min(100, Math.round((s.value / s.max) * 100))}%`,
                                backgroundColor: s.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Strengths & Starter Loadout */}
                    <div className="p-3.5 rounded-xs bg-[#050912] border border-slate-800/90 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-xs font-display font-bold text-slate-200 mb-1.5">
                          Keunggulan Bangsa
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-300 leading-snug">
                          {activeFactionCfg.tacticalStrengths.map((str) => (
                            <li key={str}>• {str}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-2.5 border-t border-slate-800/90 space-y-1 text-[11px] text-slate-300">
                        <div>
                          Senjata Lv.1:{' '}
                          <strong className="text-cyan-300">{starterWeapon.name}</strong>
                        </div>
                        <div>
                          Zirah Lv.1:{' '}
                          <strong className="text-slate-100">
                            Set {starterArmorUpper?.tierLabel ?? 'Rekrut'} (5/5)
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Future Job Career Tree Preview (Locked until Lv.3!) */}
                  <div className="p-3.5 rounded-xs bg-[#050912] border border-slate-800/90 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-display font-bold text-amber-300">
                        <Shield className="w-3.5 h-3.5 shrink-0" />
                        Pohon Karir Job (Lv.{JOB_SELECT_LEVEL} → Promosi Lv.{JOB_PROMOTE_LEVEL})
                      </span>
                      <span className="text-[11px] text-slate-400">Mulai sbg Rekrut Lv.1</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {factionClasses.map((cls) => (
                        <div
                          key={cls.id}
                          className="p-2.5 rounded-xs bg-[#0a101f] border border-slate-800/80"
                        >
                          <div className="text-xs font-display font-bold text-slate-100 truncate">
                            {cls.name}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{cls.roleLabel}</div>
                          <div className="text-[10px] text-cyan-300 mt-1 font-mono-num truncate">
                            Lv.{JOB_PROMOTE_LEVEL} → {cls.promotedName}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/90">
                  <button
                    type="button"
                    onClick={() => setStep('howtoplay')}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-md text-xs font-display font-semibold text-slate-300 bg-[#0e1628] border border-slate-700/80 hover:border-slate-500 cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Cara Bermain
                  </button>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {hasSavedForSelected && (
                      <button
                        type="button"
                        onClick={() => onStart(true)}
                        className="px-4 py-2.5 rounded-md font-display font-semibold text-xs md:text-sm text-slate-100 bg-[#121c30] border border-slate-600/70 hover:border-slate-400 cursor-pointer whitespace-nowrap"
                      >
                        Lanjutkan Lv.{savedProgress.level} (+{savedProgress.weaponLevel})
                      </button>
                    )}

                    <button
                      type="button"
                      data-start="true"
                      onClick={() => onStart(false)}
                      className="px-6 py-2.5 rounded-md font-display font-bold text-sm text-slate-950 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
                      style={{
                        backgroundColor: activeFactionCfg.accentHex,
                        boxShadow: '0 8px 24px -6px rgba(0, 0, 0, 0.9)',
                      }}
                    >
                      Mulai sebagai Rekrut {activeFactionCfg.name}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Bottom clean single-line hint */}
      <div className="text-center text-[11px] text-slate-400 tracking-wide">
        WASD Gerak · Tab/Klik Kunci Target · F Auto-Serang · Spasi Serang · 1-4 Skill · I Inventory ·
        J Pohon Job · E Aksi
      </div>
    </div>
  );
}

