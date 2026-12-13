import type { WeaponType } from '../game/types';

export function WeaponIconSvg({
  type,
  color = '#38bdf8',
  className = 'w-7 h-7',
}: {
  type: WeaponType;
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {type === 'sword' && (
        <>
          <path d="M25 5L14 16L16 18L27 7L25 5Z" fill={color} stroke="#0b101d" strokeWidth="1.2" />
          <path d="M11 15L17 21" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 19L7 24L8 25L13 20" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="6.5" cy="25.5" r="2" fill={color} />
        </>
      )}
      {type === 'axe' && (
        <>
          <path d="M8 25L22 11" stroke="#94a3b8" strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M17 6C21 7 25 11 26 15L20 14L17 6Z"
            fill={color}
            stroke="#0b101d"
            strokeWidth="1.2"
          />
          <path
            d="M14 9C11 12 11 16 14 19L17 15L14 9Z"
            fill={color}
            fillOpacity="0.82"
            stroke="#0b101d"
            strokeWidth="1.2"
          />
        </>
      )}
      {type === 'spear' && (
        <>
          <path d="M6 26L21 11" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M19 9L27 5L23 13L19 9Z" fill={color} stroke="#0b101d" strokeWidth="1.2" />
          <circle cx="19.5" cy="12.5" r="2" fill="#facc15" />
        </>
      )}
      {type === 'gun' && (
        <>
          <rect x="4" y="13" width="21" height="5" rx="1.2" fill="#475569" stroke="#0b101d" strokeWidth="1.1" />
          <rect x="9" y="10" width="9" height="2.4" rx="0.8" fill="#94a3b8" />
          <rect x="13" y="14.5" width="13" height="2" fill={color} />
          <path d="M7 18L5 24H9L11 18" fill="#334155" stroke="#0b101d" strokeWidth="1" />
          <path d="M14 18L15 22H18L17 18" fill="#64748b" />
        </>
      )}
      {type === 'bow' && (
        <>
          <path
            d="M10 6C19 8 23 13 23 16C23 19 19 24 10 26"
            stroke="#cbd5e1"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M10 6V26" stroke={color} strokeWidth="1.3" strokeDasharray="2 1" />
          <path d="M7 16H26" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M23 13L27 16L23 19" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      )}
      {type === 'launcher' && (
        <>
          <rect x="4" y="10" width="21" height="9" rx="2" fill="#334155" stroke="#0b101d" strokeWidth="1.2" />
          <rect x="23" y="9" width="4.5" height="11" rx="1" fill={color} stroke="#0b101d" strokeWidth="1" />
          <line x1="9" y1="14.5" x2="21" y2="14.5" stroke={color} strokeWidth="2.2" />
          <path d="M9 19L7 25H11L13 19" fill="#64748b" />
          <circle cx="15" cy="14.5" r="2" fill="#fef08a" />
        </>
      )}
      {type === 'staff' && (
        <>
          <path d="M7 26L20 13" stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="22" cy="10" r="5.5" stroke="#cbd5e1" strokeWidth="1.5" />
          <polygon points="22,5.5 25.5,10 22,14.5 18.5,10" fill={color} />
        </>
      )}
    </svg>
  );
}

export function BagItemIconSvg({
  kind,
  color = '#38bdf8',
  className = 'w-7 h-7',
}: {
  kind:
    | 'primeOre'
    | 'ignis'
    | 'favor'
    | 'stabilizer'
    | 'hpPotion'
    | 'fpPotion'
    | 'lootCore'
    | 'ring'
    | 'amulet'
    | 'armor'
    | 'helm'
    | 'gloves'
    | 'boots'
    | 'booster'
    | 'shield';
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      {kind === 'primeOre' && (
        <>
          <polygon points="16,4 24,12 20,27 10,27 8,14" fill={color} stroke="#0b101d" strokeWidth="1.4" />
          <polygon points="16,4 20,14 16,27 12,14" fill="#e0f2fe" fillOpacity="0.45" />
        </>
      )}
      {(kind === 'ignis' || kind === 'favor') && (
        <>
          <polygon points="16,3 25,16 16,29 7,16" fill={color} stroke="#0b101d" strokeWidth="1.4" />
          <polygon points="16,8 21,16 16,24 11,16" fill="#ffffff" fillOpacity="0.4" />
        </>
      )}
      {kind === 'stabilizer' && (
        <>
          <rect x="9" y="6" width="14" height="20" rx="3" fill="#1e293b" stroke={color} strokeWidth="2" />
          <circle cx="16" cy="16" r="4" fill={color} />
          <path d="M12 10H20M12 22H20" stroke="#e2e8f0" strokeWidth="1.5" />
        </>
      )}
      {(kind === 'hpPotion' || kind === 'fpPotion') && (
        <>
          <rect x="13" y="4" width="6" height="4" rx="1" fill="#cbd5e1" />
          <path
            d="M13 8H19L23 16C24 21 22 27 16 27C10 27 8 21 9 16L13 8Z"
            fill="#1e293b"
            stroke="#94a3b8"
            strokeWidth="1.4"
          />
          <path d="M10.5 18H21.5C21.5 23 19.5 25.5 16 25.5C12.5 25.5 10.5 23 10.5 18Z" fill={color} />
        </>
      )}
      {kind === 'lootCore' && (
        <>
          <circle cx="16" cy="16" r="9" fill="#0f172a" stroke={color} strokeWidth="2" />
          <polygon points="16,9 22,16 16,23 10,16" fill={color} />
        </>
      )}
      {kind === 'ring' && (
        <>
          <circle cx="16" cy="18" r="7.5" stroke="#cbd5e1" strokeWidth="3" />
          <polygon points="16,5 21,10 16,14 11,10" fill={color} stroke="#0b101d" strokeWidth="1" />
        </>
      )}
      {kind === 'amulet' && (
        <>
          <path d="M9 6C9 12 23 12 23 6" stroke="#cbd5e1" strokeWidth="1.8" />
          <polygon points="16,11 23,19 16,28 9,19" fill={color} stroke="#0b101d" strokeWidth="1.3" />
          <circle cx="16" cy="19" r="2.5" fill="#fff" fillOpacity="0.65" />
        </>
      )}
      {kind === 'helm' && (
        <>
          <path d="M8 18C8 10 11 6 16 6C21 6 24 10 24 18L22 25H10L8 18Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1.4" />
          <rect x="11" y="14" width="10" height="3.5" rx="1" fill={color} />
        </>
      )}
      {kind === 'armor' && (
        <>
          <path d="M9 7L16 5L23 7L26 14L22 16V26H10V16L6 14L9 7Z" fill="#334155" stroke="#cbd5e1" strokeWidth="1.4" />
          <polygon points="16,11 19,15 16,19 13,15" fill={color} />
        </>
      )}
      {kind === 'gloves' && (
        <>
          <rect x="9" y="9" width="14" height="16" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1.4" />
          <line x1="10" y1="16" x2="22" y2="16" stroke={color} strokeWidth="2" />
        </>
      )}
      {kind === 'boots' && (
        <>
          <path d="M11 6H18V18L24 20V25H10V6H11Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1.4" />
          <rect x="11" y="21" width="12" height="3" fill={color} />
        </>
      )}
      {kind === 'booster' && (
        <>
          <path d="M16 14L5 7L8 21L16 18L24 21L27 7L16 14Z" fill={color} fillOpacity="0.85" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="16" cy="15" r="3" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.2" />
        </>
      )}
      {kind === 'shield' && (
        <>
          <path d="M16 4L25 8V16C25 22 21 26 16 28C11 26 7 22 7 16V8L16 4Z" fill="#334155" stroke={color} strokeWidth="2" />
          <path d="M16 9V23M11 15H21" stroke={color} strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
