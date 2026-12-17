import { ACCESSORIES, OPERATOR_AVATARS, getRobotById } from '../data/customization';
import type { Direction, RobotModel } from '../types/game';

interface RobotSpriteProps {
  robotId: RobotModel['id'];
  equippedAccessories: string[];
  direction?: Direction;
  isError?: boolean;
  isGhost?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const DIRECTION_ROTATION: Record<Direction, number> = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
};

export function RobotSprite({
  robotId,
  equippedAccessories,
  direction = 'up',
  isError = false,
  isGhost = false,
  size = 'sm',
}: RobotSpriteProps) {
  const model = getRobotById(robotId);
  const primary = isGhost ? '#A78BFA' : isError ? '#F43F5E' : model.primaryColor;
  const secondary = isGhost ? '#4C1D95' : isError ? '#9F1239' : model.secondaryColor;

  const hasVisorOptic = !isGhost && equippedAccessories.includes('visor-optic');
  const hasVisorAntenna = !isGhost && equippedAccessories.includes('visor-antenna');
  const hasVisorCrown = !isGhost && equippedAccessories.includes('visor-crown');

  const equippedCore = isGhost
    ? undefined
    : ACCESSORIES.find((a) => a.slot === 'core' && equippedAccessories.includes(a.id));
  const coreColor = isGhost
    ? '#C4B5FD'
    : isError
    ? '#FCA5A5'
    : equippedCore
    ? equippedCore.accentHex
    : '#0F172A';

  const hasFins = !isGhost && equippedAccessories.includes('wings-fins');
  const hasShield = !isGhost && equippedAccessories.includes('wings-shield');
  const hasThrusters = !isGhost && equippedAccessories.includes('wings-thrusters');

  const sizeClass =
    size === 'lg'
      ? 'h-32 w-32'
      : size === 'md'
      ? 'h-14 w-14'
      : 'h-full w-full';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${sizeClass} transition-transform duration-200 ease-out`}
      style={{ transform: `rotate(${DIRECTION_ROTATION[direction]}deg)` }}
      fill="none"
      aria-label={`Робот ${model.name}`}
    >
      {/* Wings / Side chassis accessories */}
      {hasFins && (
        <g>
          <path d="M12 24 L4 34 L12 44 Z" fill={secondary} stroke="#38BDF8" strokeWidth="1.5" />
          <path d="M52 24 L60 34 L52 44 Z" fill={secondary} stroke="#38BDF8" strokeWidth="1.5" />
        </g>
      )}
      {hasShield && (
        <g>
          <rect x="4" y="20" width="7" height="26" rx="2" fill="#0F172A" stroke="#F59E0B" strokeWidth="2" />
          <rect x="53" y="20" width="7" height="26" rx="2" fill="#0F172A" stroke="#F59E0B" strokeWidth="2" />
        </g>
      )}
      {hasThrusters && (
        <g>
          <path d="M14 20 L3 28 L6 46 L14 42 Z" fill="#0F172A" stroke="#F43F5E" strokeWidth="2" />
          <path d="M50 20 L61 28 L58 46 L50 42 Z" fill="#0F172A" stroke="#F43F5E" strokeWidth="2" />
          <circle cx="8" cy="48" r="2.5" fill="#F43F5E" />
          <circle cx="56" cy="48" r="2.5" fill="#F43F5E" />
        </g>
      )}

      {/* Robot Chassis Geometry by Model */}
      {model.id === 'strider' && (
        <path
          d="M32 10 L48 24 L46 50 L18 50 L16 24 Z"
          fill={primary}
          stroke="#070A10"
          strokeWidth="2.5"
        />
      )}
      {model.id === 'vortex' && (
        <path
          d="M32 7 L51 44 L40 52 L24 52 L13 44 Z"
          fill={primary}
          stroke="#070A10"
          strokeWidth="2.5"
        />
      )}
      {model.id === 'aegis' && (
        <rect
          x="14"
          y="12"
          width="36"
          height="40"
          rx="8"
          fill={primary}
          stroke="#070A10"
          strokeWidth="2.5"
        />
      )}
      {model.id === 'spectre' && (
        <path
          d="M32 8 L50 30 L42 52 L32 45 L22 52 L14 30 Z"
          fill={primary}
          stroke="#070A10"
          strokeWidth="2.5"
        />
      )}
      {model.id === 'nexus' && (
        <path
          d="M32 6 L50 18 L50 44 L32 54 L14 44 L14 18 Z"
          fill={primary}
          stroke={secondary}
          strokeWidth="2.5"
        />
      )}

      {/* Inner Cockpit & Directional Chevron */}
      <path
        d="M32 16 L41 28 L32 24 L23 28 Z"
        fill="#070A10"
        opacity="0.85"
      />

      {/* Core Reactor */}
      <circle
        cx="32"
        cy="38"
        r="6.5"
        fill={coreColor}
        stroke="#070A10"
        strokeWidth="2"
      />
      {equippedCore && <circle cx="32" cy="38" r="2.5" fill="#FFFFFF" opacity="0.9" />}

      {/* Visor / Headgear Accessories */}
      {hasVisorOptic && (
        <rect
          x="21"
          y="21"
          width="22"
          height="5"
          rx="2.5"
          fill="#070A10"
          stroke="#22D3EE"
          strokeWidth="1.5"
        />
      )}
      {hasVisorAntenna && (
        <g>
          <line x1="22" y1="16" x2="18" y2="5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="42" y1="16" x2="46" y2="5" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18" cy="5" r="2" fill="#F59E0B" />
          <circle cx="46" cy="5" r="2" fill="#F59E0B" />
        </g>
      )}
      {hasVisorCrown && (
        <path
          d="M20 14 L25 5 L32 11 L39 5 L44 14 Z"
          fill="#070A10"
          stroke="#F43F5E"
          strokeWidth="1.8"
        />
      )}
    </svg>
  );
}

interface OperatorAvatarProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg';
}

export function OperatorAvatar({ avatarId, size = 'md' }: OperatorAvatarProps) {
  const option =
    OPERATOR_AVATARS.find((a) => a.id === avatarId) ?? OPERATOR_AVATARS[0];

  const boxClass =
    size === 'lg'
      ? 'h-16 w-16'
      : size === 'sm'
      ? 'h-9 w-9'
      : 'h-12 w-12';

  return (
    <div
      className={`${boxClass} flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-[#090D16]`}
    >
      <svg viewBox="0 0 48 48" className="h-full w-full" fill="none" aria-hidden="true">
        <rect width="48" height="48" fill="#090D16" />
        <path
          d="M8 44 C8 34, 15 30, 24 30 C33 30, 40 34, 40 44"
          fill="#131B2E"
          stroke={option.primaryHex}
          strokeWidth="1.5"
        />
        {option.id === 'cypher' && (
          <g>
            <polygon points="24,9 35,15 35,27 24,33 13,27 13,15" fill="#131B2E" stroke={option.primaryHex} strokeWidth="2" />
            <rect x="16" y="18" width="16" height="5" rx="2" fill={option.accentHex} />
          </g>
        )}
        {option.id === 'netrunner' && (
          <g>
            <circle cx="24" cy="20" r="10" fill="#131B2E" stroke={option.primaryHex} strokeWidth="2" />
            <path d="M16 19 L22 19 L24 22 L26 19 L32 19" stroke={option.accentHex} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
        {option.id === 'architect' && (
          <g>
            <rect x="14" y="10" width="20" height="20" rx="4" fill="#131B2E" stroke={option.primaryHex} strokeWidth="2" />
            <circle cx="20" cy="19" r="2.2" fill={option.accentHex} />
            <circle cx="28" cy="19" r="2.2" fill={option.accentHex} />
            <path d="M19 25 L29 25" stroke={option.primaryHex} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
        {option.id === 'sentinel' && (
          <g>
            <path d="M24 8 L35 14 L33 28 L24 33 L15 28 L13 14 Z" fill="#131B2E" stroke={option.primaryHex} strokeWidth="2" />
            <path d="M17 18 L31 18 L28 23 L20 23 Z" fill={option.accentHex} />
          </g>
        )}
        {option.id === 'phantom' && (
          <g>
            <path d="M14 14 L24 9 L34 14 L32 29 L24 33 L16 29 Z" fill="#131B2E" stroke={option.primaryHex} strokeWidth="2" />
            <path d="M17 19 L22 21 M31 19 L26 21" stroke={option.accentHex} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
        {option.id === 'core' && (
          <g>
            <circle cx="24" cy="20" r="11" fill="#131B2E" stroke={option.primaryHex} strokeWidth="2" />
            <polygon points="24,13 30,20 24,27 18,20" fill={option.accentHex} />
          </g>
        )}
      </svg>
    </div>
  );
}
