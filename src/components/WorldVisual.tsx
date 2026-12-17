import { useState } from 'react';
import type { WorldPreview } from '../types/game';

interface WorldVisualProps {
  world: WorldPreview;
  className?: string;
}

function SectorSchematic({ world }: { world: WorldPreview }) {
  const strokeMain =
    world.accentColor === 'amber'
      ? '#F59E0B'
      : world.accentColor === 'emerald'
      ? '#10B981'
      : '#22D3EE';
  const strokeSub = '#1E293B';

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#090D16]">
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`grid-${world.id}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 24 0 L 0 0 0 24"
              stroke="#1E293B"
              strokeWidth="0.7"
              strokeOpacity="0.55"
            />
          </pattern>
        </defs>

        <rect width="320" height="240" fill={`url(#grid-${world.id})`} />

        {world.schematicType === 'bridge' && (
          <g>
            <path
              d="M28 164 L112 108 L208 108 L292 164"
              stroke={strokeSub}
              strokeWidth="12"
            />
            <path
              d="M28 164 L112 108 L208 108 L292 164"
              stroke={strokeMain}
              strokeWidth="2"
            />
            <path d="M96 64 L96 176 M224 64 L224 176" stroke="#334155" strokeWidth="3" />
            <path d="M96 72 L160 108 L224 72" stroke={strokeMain} strokeWidth="1.5" strokeDasharray="4 4" />
            <rect x="148" y="96" width="24" height="24" rx="4" fill="#0F172A" stroke={strokeMain} strokeWidth="2" />
          </g>
        )}

        {world.schematicType === 'highway' && (
          <g>
            <path d="M24 88 L296 88 M24 120 L296 120 M24 152 L296 152" stroke={strokeSub} strokeWidth="8" />
            <path d="M36 88 L148 88 L180 120 L284 120" stroke={strokeMain} strokeWidth="2.5" />
            <path d="M36 152 L116 152 L148 120" stroke="#64748B" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle cx="148" cy="88" r="5" fill={strokeMain} />
            <circle cx="180" cy="120" r="5" fill={strokeMain} />
            <circle cx="276" cy="120" r="6" fill="#0F172A" stroke={strokeMain} strokeWidth="2" />
          </g>
        )}

        {world.schematicType === 'cooling' && (
          <g>
            <circle cx="160" cy="120" r="66" stroke={strokeSub} strokeWidth="10" />
            <circle cx="160" cy="120" r="66" stroke={strokeMain} strokeWidth="1.5" strokeDasharray="10 6" />
            <circle cx="160" cy="120" r="36" stroke="#334155" strokeWidth="2" />
            <path d="M160 40 L160 200 M80 120 L240 120" stroke="#1E293B" strokeWidth="1.5" />
            <polygon points="160,96 184,120 160,144 136,120" fill="#0F172A" stroke={strokeMain} strokeWidth="2" />
          </g>
        )}

        {world.schematicType === 'canyon' && (
          <g>
            <rect x="44" y="48" width="44" height="144" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
            <rect x="138" y="34" width="44" height="110" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
            <rect x="232" y="68" width="44" height="124" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
            <path d="M24 176 L112 176 L112 162 L208 162 L208 50 L296 50" stroke={strokeMain} strokeWidth="2.5" />
            <circle cx="112" cy="162" r="4.5" fill={strokeMain} />
            <circle cx="208" cy="50" r="4.5" fill={strokeMain} />
          </g>
        )}

        {world.schematicType === 'crypto' && (
          <g>
            <polygon
              points="160,36 236,80 236,160 160,204 84,160 84,80"
              fill="#0F172A"
              stroke="#334155"
              strokeWidth="2"
            />
            <polygon
              points="160,62 212,92 212,148 160,178 108,148 108,92"
              stroke={strokeMain}
              strokeWidth="2"
            />
            <rect x="144" y="104" width="32" height="32" rx="4" fill="#070A10" stroke={strokeMain} strokeWidth="2" />
            <path d="M160 36 L160 62 M236 80 L212 92 M84 80 L108 92" stroke={strokeMain} strokeWidth="1.5" />
          </g>
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D121D] via-transparent to-transparent" />
    </div>
  );
}

export function WorldVisual({ world, className = '' }: WorldVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!world.imageUrl || imgFailed) {
    return (
      <div className={`aspect-[4/3] w-full overflow-hidden ${className}`}>
        <SectorSchematic world={world} />
      </div>
    );
  }

  return (
    <div className={`relative aspect-[4/3] w-full overflow-hidden bg-[#090D16] ${className}`}>
      <img
        src={world.imageUrl}
        alt={`Сектор ${world.order}: «${world.title}»`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D121D]/90 via-[#0D121D]/20 to-transparent" />
    </div>
  );
}
