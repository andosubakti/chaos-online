import type { FactionId } from '../game/types';

export function FactionCrestSvg({
  faction,
  className = 'w-8 h-8',
}: {
  faction: FactionId;
  className?: string;
}) {
  if (faction === 'iron') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <polygon
          points="18,2 32,9 30,26 18,34 6,26 4,9"
          fill="#1b2330"
          stroke="#f97316"
          strokeWidth="2"
        />
        <polygon points="18,7 26,12 24,23 18,28 12,23 10,12" fill="#334155" />
        <rect x="11" y="14" width="14" height="4" rx="1" fill="#f97316" />
        <path d="M14 22h8l-4 4z" fill="#fb923c" />
      </svg>
    );
  }
  if (faction === 'terra') {
    return (
      <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
        <circle cx="18" cy="18" r="15" fill="#231d16" stroke="#eab308" strokeWidth="2" />
        <path
          d="M18 5v4M18 27v4M5 18h4M27 18h4M9 9l3 3M24 24l3 3M27 9l-3 3M12 24l-3 3"
          stroke="#ca8a04"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="18" cy="18" r="7.5" fill="#78350f" stroke="#facc15" strokeWidth="2" />
        <circle cx="18" cy="18" r="3" fill="#fef08a" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <polygon
        points="18,2 31,18 18,34 5,18"
        fill="#1a1833"
        stroke="#22d3ee"
        strokeWidth="2"
      />
      <polygon points="18,7 25,18 18,29 11,18" fill="#0e7490" />
      <polygon points="18,11 22,18 18,25 14,18" fill="#e879f9" />
      <circle cx="18" cy="18" r="2.2" fill="#ecfeff" />
    </svg>
  );
}

export function AetherisTitleEmblem() {
  return (
    <svg viewBox="0 0 420 96" className="w-full max-w-[390px] h-auto" role="img" aria-label="Aetheris: Perang Inti">
      <defs>
        <filter id="aethShadow" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#050811" floodOpacity="0.9" />
        </filter>
      </defs>
      {/* Flanking tactical chevron brackets */}
      <path d="M18 48 L36 22 L46 22 L28 48 L46 74 L36 74 Z" fill="#22d3ee" opacity="0.85" />
      <path d="M402 48 L384 22 L374 22 L392 48 L374 74 L384 74 Z" fill="#f97316" opacity="0.85" />
      {/* Center diamond crest behind text */}
      <polygon
        points="210,4 236,48 210,92 184,48"
        fill="#121a2d"
        stroke="#64748b"
        strokeWidth="1.5"
        opacity="0.9"
      />
      <polygon
        points="210,13 228,48 210,83 192,48"
        fill="none"
        stroke="#22d3ee"
        strokeWidth="1.2"
        opacity="0.65"
      />
      <text
        x="210"
        y="51"
        textAnchor="middle"
        fill="#f8fafc"
        fontSize="40"
        fontWeight="700"
        letterSpacing="7"
        style={{ fontFamily: 'Chakra Petch, sans-serif' }}
        filter="url(#aethShadow)"
      >
        AETHERIS
      </text>
      <line x1="78" y1="63" x2="152" y2="63" stroke="#f97316" strokeWidth="1.5" opacity="0.8" />
      <line x1="268" y1="63" x2="342" y2="63" stroke="#22d3ee" strokeWidth="1.5" opacity="0.8" />
      <text
        x="210"
        y="76"
        textAnchor="middle"
        fill="#cbd5e1"
        fontSize="13"
        fontWeight="600"
        letterSpacing="5"
        style={{ fontFamily: 'Chakra Petch, sans-serif' }}
      >
        PERANG INTI
      </text>
    </svg>
  );
}

export function SkillIconSvg({
  kind,
  color = '#f8fafc',
}: {
  kind: 'siege' | 'mech' | 'guardian' | 'strike' | 'buff' | 'attack' | 'interact';
  color?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke={color} strokeWidth="1.9" aria-hidden="true">
      {kind === 'siege' && (
        <>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
          <circle cx="12" cy="12" r="2.2" fill={color} />
        </>
      )}
      {kind === 'mech' && (
        <>
          <rect x="6" y="4" width="12" height="9" rx="1.5" />
          <path d="M9 8h6M6 13l-2 7M18 13l2 7M10 13v7M14 13v7" />
        </>
      )}
      {kind === 'guardian' && (
        <>
          <polygon points="12,3 17,12 12,21 7,12" />
          <ellipse cx="12" cy="12" rx="9" ry="3.5" />
        </>
      )}
      {kind === 'strike' && (
        <>
          <path d="M13 2L4 14h7l-1 8 10-12h-7z" fill={color} fillOpacity="0.22" />
        </>
      )}
      {kind === 'buff' && (
        <>
          <path d="M12 19V5M6 11l6-6 6 6M7 19h10" />
        </>
      )}
      {kind === 'attack' && (
        <>
          <path d="M14.5 4.5L19.5 9.5L9 20H4V15L14.5 4.5Z" />
          <path d="M12 7l5 5" />
        </>
      )}
      {kind === 'interact' && (
        <>
          <polygon points="12,3 20,8 20,16 12,21 4,16 4,8" />
          <circle cx="12" cy="12" r="2.5" fill={color} />
        </>
      )}
    </svg>
  );
}
