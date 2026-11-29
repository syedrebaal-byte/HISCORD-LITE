import React from 'react';
import { getNameplateConfig } from '../data/cosmetics';

interface NameplateRowProps {
  nameplate?: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  active?: boolean;
}

export const NameplateRow: React.FC<NameplateRowProps> = ({
  nameplate = 'none',
  children,
  className = '',
  onClick,
  active = false,
}) => {
  const cfg = getNameplateConfig(nameplate);
  const hasEffect = cfg.id !== 'none';

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-lg transition-all duration-150 ${
        hasEffect ? `${cfg.className} border border-white/10` : ''
      } ${active ? 'bg-white/10' : ''} ${onClick ? 'cursor-pointer hover:brightness-110' : ''} ${className}`}
    >
      {/* Cyber scanline beam overlay */}
      {cfg.id === 'cyber_scan' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-cyan-300/25 to-transparent"
          style={{ animation: 'hc-scanline 2.8s linear infinite' }}
        />
      )}

      {/* Starfield twinkling specks */}
      {cfg.id === 'starfield' && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="absolute top-2 right-4 w-1 h-1 rounded-full bg-white/80"
            style={{ animation: 'hc-twinkle 2.1s ease-in-out infinite' }}
          />
          <span
            className="absolute bottom-2 right-12 w-1.5 h-1.5 rounded-full bg-indigo-300/80"
            style={{ animation: 'hc-twinkle 3.2s ease-in-out 0.6s infinite' }}
          />
          <span
            className="absolute top-3 left-1/2 w-1 h-1 rounded-full bg-sky-200/75"
            style={{ animation: 'hc-twinkle 2.7s ease-in-out 1.1s infinite' }}
          />
        </span>
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
};
