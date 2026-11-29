import type { WeaponIconType } from '../data/rpgData';

export function TitleEmblemSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 148"
      className={className}
      role="img"
      aria-label="成語勇者傳"
    >
      <defs>
        <linearGradient id="crestGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="jadeRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0F3D3E" />
          <stop offset="50%" stopColor="#14532D" />
          <stop offset="100%" stopColor="#0F3D3E" />
        </linearGradient>
        <filter id="titleDrop" x="-10%" y="-10%" width="120%" height="130%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#101828" floodOpacity="0.48" />
        </filter>
      </defs>

      {/* Top RPG Brush-Sword Crest */}
      <g transform="translate(210, 26)">
        <path
          d="M-110 2 L-28 2 L-18 -6 L0 -18 L18 -6 L28 2 L110 2 L98 8 L22 8 L0 18 L-22 8 L-98 8 Z"
          fill="url(#crestGold)"
          stroke="#2A1B0E"
          strokeWidth="2.5"
        />
        <circle cx="0" cy="0" r="8" fill="#10B981" stroke="#2A1B0E" strokeWidth="2.5" />
        <circle cx="-2" cy="-2" r="2.2" fill="#D1FAE5" />
      </g>

      {/* Main Calligraphic Title with Solid Stroke */}
      <text
        x="210"
        y="98"
        textAnchor="middle"
        filter="url(#titleDrop)"
        style={{
          fontFamily: "'Noto Serif TC', Georgia, serif",
          fontWeight: 900,
          fontSize: '58px',
          letterSpacing: '0.1em',
          paintOrder: 'stroke fill',
        }}
        stroke="#1C1917"
        strokeWidth="9"
        strokeLinejoin="round"
        fill="#FFFBEB"
      >
        成語勇者傳
      </text>

      {/* Lower Diegetic Wooden Plaque Subtitle */}
      <g transform="translate(210, 128)">
        <path
          d="M-142 -12 L142 -12 L152 0 L142 12 L-142 12 L-152 0 Z"
          fill="url(#jadeRibbon)"
          stroke="#F59E0B"
          strokeWidth="2"
        />
        <text
          x="0"
          y="4.5"
          textAnchor="middle"
          style={{
            fontFamily: "'Noto Sans TC', sans-serif",
            fontWeight: 700,
            fontSize: '13px',
            letterSpacing: '0.22em',
          }}
          fill="#FEF3C7"
        >
          小一至小六成語闖關冒險
        </text>
      </g>
    </svg>
  );
}

export function WeaponSvg({
  type,
  accentColor,
  className = 'w-10 h-10',
}: {
  type: WeaponIconType;
  accentColor: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <g stroke="#141B29" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {type === 'bamboo-brush' && (
          <>
            <path d="M10 38 L31 17" stroke="#8B5A2B" strokeWidth="6" />
            <path d="M10 38 L31 17" stroke="#D97706" strokeWidth="2.2" />
            <path d="M29 19 C33 12 38 9 41 7 C39 14 36 19 31 21 Z" fill={accentColor} />
            <path d="M24 20 L28 24" stroke="#FEF08A" strokeWidth="3" />
          </>
        )}
        {type === 'abacus-dagger' && (
          <>
            <path d="M12 36 L20 28" stroke="#92400E" strokeWidth="5" />
            <path d="M18 26 L38 10 L32 28 L22 30 Z" fill={accentColor} />
            <circle cx="24" cy="24" r="2.2" fill="#FEF9C3" />
            <circle cx="29" cy="19" r="2.2" fill="#FEF9C3" />
          </>
        )}
        {type === 'tiger-spear' && (
          <>
            <path d="M9 39 L31 17" stroke="#78350F" strokeWidth="4.5" />
            <path d="M28 14 L41 7 L34 20 L27 21 Z" fill={accentColor} />
            <path d="M25 20 C22 25 24 29 28 27" fill="#EF4444" />
          </>
        )}
        {type === 'breeze-fan' && (
          <>
            <path d="M24 38 L9 19 C15 11 33 11 39 19 Z" fill={accentColor} />
            <path d="M24 38 L16 15 M24 38 L24 13 M24 38 L32 15" stroke="#1E293B" strokeWidth="1.6" />
            <circle cx="24" cy="37" r="3" fill="#FDE68A" />
          </>
        )}
        {type === 'fable-bow' && (
          <>
            <path d="M14 10 C32 12 36 30 14 38" fill="none" stroke={accentColor} strokeWidth="4.5" />
            <path d="M14 10 L14 38" stroke="#E2E8F0" strokeWidth="1.8" />
            <path d="M11 24 L37 24 M32 19 L38 24 L32 29" fill="none" stroke="#FDE047" strokeWidth="2.4" />
          </>
        )}
        {type === 'mirror-blade' && (
          <>
            <path d="M10 38 L18 30" stroke="#78350F" strokeWidth="5" />
            <path d="M16 28 L37 9 C40 16 35 26 22 32 Z" fill={accentColor} />
            <path d="M23 24 L33 14" stroke="#FFFBEB" strokeWidth="2" />
          </>
        )}
        {type === 'scroll-staff' && (
          <>
            <path d="M12 40 L32 16" stroke="#78350F" strokeWidth="4.5" />
            <circle cx="34" cy="14" r="8" fill={accentColor} />
            <circle cx="34" cy="14" r="3.5" fill="#FFFBEB" />
          </>
        )}
        {type === 'fox-halberd' && (
          <>
            <path d="M11 40 L33 14" stroke="#78350F" strokeWidth="4.5" />
            <path d="M29 11 L40 7 L36 18 Z" fill="#FDE68A" />
            <path d="M25 18 C32 16 37 22 33 29 C28 27 25 23 25 18 Z" fill={accentColor} />
          </>
        )}
        {type === 'iron-hammer' && (
          <>
            <path d="M11 39 L28 22" stroke="#78350F" strokeWidth="5" />
            <rect
              x="21"
              y="8"
              width="18"
              height="13"
              rx="2.5"
              transform="rotate(45 30 14)"
              fill={accentColor}
            />
            <path d="M27 12 L34 19" stroke="#F8FAFC" strokeWidth="2" />
          </>
        )}
        {type === 'bronze-axe' && (
          <>
            <path d="M11 39 L31 19" stroke="#78350F" strokeWidth="5" />
            <path d="M24 12 C33 7 41 15 37 27 C31 24 26 20 24 12 Z" fill={accentColor} />
            <path d="M35 12 C38 16 38 21 36 25" fill="none" stroke="#FEF08A" strokeWidth="2" />
          </>
        )}
        {type === 'dragon-lance' && (
          <>
            <path d="M9 39 L31 17" stroke="#92400E" strokeWidth="4.5" />
            <path d="M26 15 L42 6 L33 22 L27 20 Z" fill={accentColor} />
            <path d="M20 22 L26 28 M24 18 L30 24" stroke="#FEF08A" strokeWidth="2.5" />
          </>
        )}
        {type === 'jade-sword' && (
          <>
            <path d="M10 38 L17 31" stroke="#92400E" strokeWidth="5" />
            <path d="M14 27 L21 34" stroke="#F59E0B" strokeWidth="4" />
            <path d="M18 30 L39 9 L37 16 L22 31 Z" fill={accentColor} />
            <path d="M22 26 L36 12" stroke="#ECFDF5" strokeWidth="1.8" />
          </>
        )}
        {type === 'star-scepter' && (
          <>
            <path d="M11 39 L29 21" stroke="#B45309" strokeWidth="4.8" />
            <polygon
              points="33,6 36,13 43,14 38,19 39,26 33,22 27,26 28,19 23,14 30,13"
              fill={accentColor}
            />
            <circle cx="33" cy="16" r="2.8" fill="#FFFFFF" />
          </>
        )}
      </g>
    </svg>
  );
}

export function HeartSocketSvg({
  state,
  className = 'w-5 h-5',
}: {
  state: 'full' | 'half' | 'empty';
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 20.5 C12 20.5 4 15.2 4 9.2 C4 6.4 6.2 4.5 8.7 4.5 C10.3 4.5 11.4 5.3 12 6.4 C12.6 5.3 13.7 4.5 15.3 4.5 C17.8 4.5 20 6.4 20 9.2 C20 15.2 12 20.5 12 20.5 Z"
        fill={state === 'empty' ? '#1E293B' : state === 'half' ? '#F59E0B' : '#EF4444'}
        stroke="#0F172A"
        strokeWidth="2"
      />
      {state !== 'empty' && (
        <path d="M7.8 8.3 C8.2 7.2 9.2 6.8 10 7.1" stroke="#FECACA" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      )}
    </svg>
  );
}

export function SlashEffectSvg({
  color = '#FDE047',
  className = '',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 140 140" className={className} aria-hidden="true">
      <path
        d="M18 118 C46 72 82 38 126 16 C100 48 68 84 36 124 Z"
        fill={color}
        stroke="#1C1917"
        strokeWidth="3"
      />
      <path
        d="M36 96 C62 66 90 42 118 28"
        stroke="#FFFFFF"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
