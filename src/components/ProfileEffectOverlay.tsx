import React from 'react';

interface ProfileEffectOverlayProps {
  effect?: string;
}

const PARTICLES = Array.from({ length: 16 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 6.5 + 3) % 96}%`,
  delay: `${(idx * 0.37) % 3.2}s`,
  duration: `${2.8 + (idx % 4) * 0.6}s`,
  size: 5 + (idx % 3) * 3,
}));

export const ProfileEffectOverlay: React.FC<ProfileEffectOverlayProps> = ({ effect = 'none' }) => {
  if (!effect || effect === 'none') return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-20">
      {effect === 'sakura_fall' &&
        PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute top-0 rounded-tl-full rounded-br-full bg-pink-300/80 shadow-sm"
            style={{
              left: p.left,
              width: p.size + 3,
              height: p.size,
              animation: `hc-petal-fall ${p.duration} linear ${p.delay} infinite`,
            }}
          />
        ))}

      {effect === 'rain' &&
        PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute top-0 w-[1.5px] h-5 bg-gradient-to-b from-transparent via-sky-300/70 to-sky-400/90"
            style={{
              left: p.left,
              animation: `hc-rain-drop ${1.1 + (p.id % 4) * 0.25}s linear ${p.delay} infinite`,
            }}
          />
        ))}

      {effect === 'sparkles' &&
        PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.8)]"
            style={{
              left: p.left,
              top: `${(p.id * 19 + 8) % 88}%`,
              width: 4 + (p.id % 3) * 2,
              height: 4 + (p.id % 3) * 2,
              animation: `hc-twinkle ${1.8 + (p.id % 3) * 0.5}s ease-in-out ${p.delay} infinite`,
            }}
          />
        ))}

      {effect === 'confetti' &&
        PARTICLES.map((p) => {
          const colors = ['#5865f2', '#ec4899', '#22c55e', '#facc15', '#38bdf8'];
          return (
            <span
              key={p.id}
              className="absolute top-0 rounded-xs"
              style={{
                left: p.left,
                width: 6,
                height: 10,
                backgroundColor: colors[p.id % colors.length],
                animation: `hc-petal-fall ${2.4 + (p.id % 3) * 0.4}s linear ${p.delay} infinite`,
              }}
            />
          );
        })}

      {effect === 'matrix' &&
        PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute top-0 font-mono text-[10px] font-bold text-emerald-400/80"
            style={{
              left: p.left,
              animation: `hc-rain-drop ${1.5 + (p.id % 4) * 0.3}s linear ${p.delay} infinite`,
            }}
          >
            {p.id % 2 === 0 ? '10' : '01'}
          </span>
        ))}
    </div>
  );
};
