import React from 'react';
import { getDpFilterConfig } from '../data/cosmetics';
import type { PresenceStatus } from '../types/hiscord';

interface AvatarWithEffectsProps {
  src?: string;
  name: string;
  dpFilter?: string;
  decoration?: string;
  status?: PresenceStatus;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  speaking?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-6 h-6', text: 'text-[10px]', dot: 'w-2 h-2 border-[1.5px]', ringInset: '-inset-[3px]' },
  sm: { box: 'w-8 h-8', text: 'text-xs', dot: 'w-2.5 h-2.5 border-2', ringInset: '-inset-[4px]' },
  md: { box: 'w-10 h-10', text: 'text-sm', dot: 'w-3 h-3 border-2', ringInset: '-inset-[5px]' },
  lg: { box: 'w-16 h-16', text: 'text-xl', dot: 'w-4 h-4 border-[3px]', ringInset: '-inset-[7px]' },
  xl: { box: 'w-20 h-20', text: 'text-2xl', dot: 'w-5 h-5 border-[4px]', ringInset: '-inset-[9px]' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || 'HC';
}

function getFallbackColor(name: string): string {
  const palette = ['#5865f2', '#23a55a', '#f0b232', '#eb459e', '#00a8fc', '#9b59b6'];
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return palette[sum % palette.length];
}

export const AvatarWithEffects: React.FC<AvatarWithEffectsProps> = ({
  src,
  name,
  dpFilter = 'none',
  decoration = 'none',
  status,
  size = 'md',
  showStatus = false,
  speaking = false,
  className = '',
}) => {
  const dims = SIZE_MAP[size];
  const filterCfg = getDpFilterConfig(dpFilter);
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [src]);

  return (
    <div className={`relative inline-flex shrink-0 items-center justify-center select-none ${dims.box} ${className}`}>
      {/* Speaking Glow Ring */}
      {speaking && (
        <span
          aria-hidden="true"
          className="absolute -inset-[3px] rounded-full ring-2 ring-[#23a55a] shadow-[0_0_12px_rgba(35,165,90,0.7)] pointer-events-none z-20"
        />
      )}

      {/* Avatar Image Container with DP Filter */}
      <div
        className={`relative w-full h-full rounded-full overflow-hidden flex items-center justify-center ${
          decoration === 'cyber_glitch' ? 'animate-glitch-jitter' : ''
        }`}
        style={{ backgroundColor: getFallbackColor(name) }}
      >
        {src && !imgError ? (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
            style={{ filter: filterCfg.cssFilter }}
          />
        ) : (
          <span
            className={`font-display font-bold text-white ${dims.text}`}
            style={{ filter: filterCfg.cssFilter }}
          >
            {getInitials(name)}
          </span>
        )}

        {/* DP Filter Overlays (VHS scanlines / Hologram sheen) */}
        {filterCfg.overlayType === 'vhs' && (
          <span
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(0,0,0,0.4) 0px, rgba(0,0,0,0.4) 1px, transparent 1px, transparent 3px)',
            }}
          />
        )}
        {filterCfg.overlayType === 'hologram' && (
          <span
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-gradient-to-r from-transparent via-cyan-300/35 to-transparent"
            style={{ animation: 'hc-holo-sweep 2.6s linear infinite' }}
          />
        )}
      </div>

      {/* Unlocked Animated Avatar Decorations */}
      {decoration !== 'none' && (
        <DecorationRing decoration={decoration} insetClass={dims.ringInset} />
      )}

      {/* Live Presence Status Dot */}
      {showStatus && status && (
        <span
          title={status}
          className={`absolute -bottom-0.5 -right-0.5 rounded-full border-[#2b2d31] z-30 flex items-center justify-center ${dims.dot} ${
            status === 'online'
              ? 'bg-[#23a55a]'
              : status === 'idle'
                ? 'bg-[#f0b232]'
                : status === 'dnd'
                  ? 'bg-[#f23f43]'
                  : 'bg-[#80848e]'
          }`}
        >
          {status === 'dnd' && size !== 'xs' && (
            <span className="w-1/2 h-[1.5px] bg-[#2b2d31] rounded-full" />
          )}
          {status === 'offline' && size !== 'xs' && (
            <span className="w-1/2 h-1/2 rounded-full bg-[#2b2d31]" />
          )}
        </span>
      )}
    </div>
  );
};

const DecorationRing: React.FC<{ decoration: string; insetClass: string }> = ({
  decoration,
  insetClass,
}) => {
  switch (decoration) {
    case 'sakura_petals':
      return (
        <svg
          viewBox="0 0 100 100"
          className={`absolute ${insetClass} w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none z-20 animate-spin-slow`}
          style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
        >
          <defs>
            <linearGradient id="sakuraGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f9a8d4" />
              <stop offset="50%" stopColor="#f472b6" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="45" fill="none" stroke="url(#sakuraGrad)" strokeWidth="3.5" strokeDasharray="18 8" />
          <circle cx="14" cy="28" r="4.5" fill="#fbcfe8" />
          <circle cx="84" cy="26" r="3.8" fill="#f472b6" />
          <circle cx="80" cy="78" r="4.5" fill="#fbcfe8" />
          <circle cx="20" cy="76" r="3.5" fill="#f472b6" />
        </svg>
      );

    case 'electric_plasma':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[124%] h-[124%] -left-[12%] -top-[12%] pointer-events-none z-20 animate-spin-slow"
        >
          <circle cx="50" cy="50" r="45" fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="24 10 6 10" strokeLinecap="round" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="10 18" />
        </svg>
      );

    case 'fire_ember':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[126%] h-[126%] -left-[13%] -top-[13%] pointer-events-none z-20 animate-pulse-ring"
        >
          <defs>
            <linearGradient id="fireGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="44" fill="none" stroke="url(#fireGrad)" strokeWidth="4" />
          <polygon points="50,1 55,11 45,11" fill="#facc15" />
          <polygon points="94,45 86,52 86,40" fill="#fb923c" />
          <polygon points="8,55 16,48 16,60" fill="#ef4444" />
        </svg>
      );

    case 'cyber_glitch':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[124%] h-[124%] -left-[12%] -top-[12%] pointer-events-none z-20"
        >
          <path d="M18 8 H8 V22" fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinecap="square" />
          <path d="M82 8 H92 V22" fill="none" stroke="#ec4899" strokeWidth="4" strokeLinecap="square" />
          <path d="M18 92 H8 V78" fill="none" stroke="#ec4899" strokeWidth="4" strokeLinecap="square" />
          <path d="M82 92 H92 V78" fill="none" stroke="#22d3ee" strokeWidth="4" strokeLinecap="square" />
        </svg>
      );

    case 'cosmic_orbit':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[126%] h-[126%] -left-[13%] -top-[13%] pointer-events-none z-20 animate-spin-slow"
        >
          <circle cx="50" cy="50" r="44" fill="none" stroke="#818cf8" strokeWidth="2.5" strokeDasharray="34 12" />
          <circle cx="50" cy="6" r="4.5" fill="#e0e7ff" />
          <circle cx="50" cy="94" r="3.5" fill="#38bdf8" />
        </svg>
      );

    case 'golden_crown':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[126%] h-[126%] -left-[13%] -top-[13%] pointer-events-none z-20 animate-float-bob"
        >
          <circle cx="50" cy="50" r="44" fill="none" stroke="#eab308" strokeWidth="3.5" />
          <path d="M32 14 L38 4 L50 11 L62 4 L68 14 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.5" />
        </svg>
      );

    case 'angel_halo':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[126%] h-[126%] -left-[13%] -top-[13%] pointer-events-none z-20 animate-float-bob"
        >
          <ellipse cx="50" cy="11" rx="24" ry="6" fill="none" stroke="#fef08a" strokeWidth="4" />
          <circle cx="50" cy="52" r="43" fill="none" stroke="rgba(254, 240, 138, 0.4)" strokeWidth="2" />
        </svg>
      );

    case 'void_vortex':
      return (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-[126%] h-[126%] -left-[13%] -top-[13%] pointer-events-none z-20 animate-spin-reverse"
        >
          <circle cx="50" cy="50" r="44" fill="none" stroke="#a855f7" strokeWidth="3.5" strokeDasharray="16 8 4 8" />
          <circle cx="50" cy="50" r="39" fill="none" stroke="#6366f1" strokeWidth="2" strokeDasharray="8 14" />
        </svg>
      );

    default:
      return null;
  }
};
