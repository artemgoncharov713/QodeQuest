import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Diamond, Play, RotateCcw } from 'lucide-react';
import type { Direction, RobotModel, RobotState } from '../types/game';
import { RobotSprite } from './RobotAvatar';

interface HeroDemoSandboxProps {
  autoTriggerKey: number;
  selectedRobotId: RobotModel['id'];
  equippedAccessories: string[];
}

interface DemoStep {
  line: number;
  command: string;
  state: RobotState;
  collectedCrystal: boolean;
}

const GRID_SIZE = 4;

const WALLS = [
  { x: 1, y: 1 },
  { x: 3, y: 0 },
  { x: 0, y: 2 },
  { x: 2, y: 3 },
];

const CRYSTAL_POS = { x: 2, y: 1 };

const DEMO_SCRIPT = [
  'robot.move()',
  'robot.move()',
  'robot.turn_right()',
  'robot.move()',
  'robot.collect()',
];

const INITIAL_ROBOT: RobotState = {
  position: { x: 0, y: 0 },
  direction: 'right',
  collected: 0,
};

const DEMO_STEPS: DemoStep[] = [
  {
    line: 0,
    command: 'robot.move()',
    state: { position: { x: 1, y: 0 }, direction: 'right', collected: 0 },
    collectedCrystal: false,
  },
  {
    line: 1,
    command: 'robot.move()',
    state: { position: { x: 2, y: 0 }, direction: 'right', collected: 0 },
    collectedCrystal: false,
  },
  {
    line: 2,
    command: 'robot.turn_right()',
    state: { position: { x: 2, y: 0 }, direction: 'down', collected: 0 },
    collectedCrystal: false,
  },
  {
    line: 3,
    command: 'robot.move()',
    state: { position: { x: 2, y: 1 }, direction: 'down', collected: 0 },
    collectedCrystal: false,
  },
  {
    line: 4,
    command: 'robot.collect()',
    state: { position: { x: 2, y: 1 }, direction: 'down', collected: 1 },
    collectedCrystal: true,
  },
];

const PREVIEW_SKINS: { id: RobotModel['id']; label: string; acc: string[] }[] = [
  { id: 'strider', label: 'STRIDER', acc: [] },
  { id: 'vortex', label: 'VORTEX', acc: ['visor-antenna', 'wings-fins'] },
  { id: 'nexus', label: 'NEXUS', acc: ['visor-crown', 'core-amber', 'wings-thrusters'] },
];

export function HeroDemoSandbox({
  autoTriggerKey,
  selectedRobotId,
  equippedAccessories,
}: HeroDemoSandboxProps) {
  const [robot, setRobot] = useState<RobotState>(INITIAL_ROBOT);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [crystalCollected, setCrystalCollected] = useState(false);
  const [status, setStatus] = useState<'idle' | 'running' | 'completed'>('idle');
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const resetDemo = () => {
    clearTimers();
    setRobot(INITIAL_ROBOT);
    setActiveLine(null);
    setCrystalCollected(false);
    setStatus('idle');
  };

  const runDemo = () => {
    clearTimers();
    setRobot(INITIAL_ROBOT);
    setCrystalCollected(false);
    setActiveLine(0);
    setStatus('running');

    DEMO_STEPS.forEach((step, index) => {
      const timerId = window.setTimeout(() => {
        setActiveLine(step.line);
        setRobot(step.state);
        if (step.collectedCrystal) {
          setCrystalCollected(true);
        }
        if (index === DEMO_STEPS.length - 1) {
          setStatus('completed');
        }
      }, (index + 1) * 380);

      timersRef.current.push(timerId);
    });
  };

  useEffect(() => {
    if (autoTriggerKey > 0) {
      runDemo();
    }
    return () => clearTimers();
  }, [autoTriggerKey]);

  const isWall = (x: number, y: number) => WALLS.some((w) => w.x === x && w.y === y);

  const activeRobotId =
    previewIdx !== null ? PREVIEW_SKINS[previewIdx].id : selectedRobotId;
  const activeAccessories =
    previewIdx !== null ? PREVIEW_SKINS[previewIdx].acc : equippedAccessories;

  return (
    <div
      id="sandbox-demo"
      className="flex h-full flex-col justify-between rounded-xl border border-slate-800 bg-[#0D121D] p-5 text-slate-100"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 pb-3.5">
        <h2 className="font-display text-base font-semibold text-white">Демо</h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={runDemo}
            disabled={status === 'running'}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{status === 'completed' ? 'Повторить' : 'Старт'}</span>
          </button>

          <button
            type="button"
            onClick={resetDemo}
            aria-label="Сброс"
            className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-slate-700 bg-[#131A29] px-2.5 py-1.5 text-slate-300 transition-colors hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="my-5 grid grid-cols-1 gap-5 sm:grid-cols-12 items-center">
        <div className="sm:col-span-6 space-y-3">
          <div className="rounded-lg border border-slate-800 bg-[#070A10] p-3">
            <ol className="space-y-1 font-mono text-xs leading-relaxed">
              {DEMO_SCRIPT.map((line, index) => {
                const isActive = activeLine === index;
                return (
                  <li
                    key={line + index}
                    className={`flex items-center gap-3 rounded px-2 py-1 transition-colors duration-150 ${
                      isActive ? 'bg-cyan-400/15 text-cyan-200' : 'text-slate-300'
                    }`}
                  >
                    <span className="w-3 select-none text-right text-slate-500 tabular-nums">
                      {index + 1}
                    </span>
                    <code className="truncate">{line}</code>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070A10] px-3 py-2">
            <span className="text-[11px] text-slate-500">Дрон</span>
            <div className="flex items-center gap-1">
              {PREVIEW_SKINS.map((skin, idx) => {
                const isSelected =
                  previewIdx === idx ||
                  (previewIdx === null && idx === 0 && selectedRobotId === 'strider');
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => setPreviewIdx(idx)}
                    className={`rounded px-2 py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-[#131A29] text-slate-400 hover:text-white'
                    }`}
                  >
                    {skin.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="sm:col-span-6 flex justify-center">
          <div
            className="relative grid grid-cols-4 gap-1.5 rounded-lg border border-slate-800 bg-[#070A10] p-2.5"
            style={{ width: '212px', height: '212px' }}
            role="img"
            aria-label="Игровая сетка 4 на 4"
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
              const x = idx % GRID_SIZE;
              const y = Math.floor(idx / GRID_SIZE);
              const wall = isWall(x, y);
              const hasCrystal =
                !crystalCollected && x === CRYSTAL_POS.x && y === CRYSTAL_POS.y;
              const isStart = x === 0 && y === 0;

              return (
                <div
                  key={`${x}-${y}`}
                  className={`relative flex items-center justify-center rounded border ${
                    wall
                      ? 'border-amber-500/25 bg-slate-800/90'
                      : 'border-slate-800/80 bg-[#0E1422]'
                  }`}
                >
                  {wall && (
                    <div className="h-3 w-3 rounded-sm border border-amber-500/40 bg-amber-500/15" />
                  )}
                  {isStart && !wall && (
                    <span className="text-[10px] font-mono text-amber-400/70">S</span>
                  )}
                  {hasCrystal && (
                    <Diamond className="h-5 w-5 text-cyan-400 transition-opacity duration-200" />
                  )}
                </div>
              );
            })}

            <div
              className="pointer-events-none absolute top-2.5 left-2.5 flex items-center justify-center p-1 transition-transform duration-200 ease-out"
              style={{
                width: '44px',
                height: '44px',
                transform: `translate3d(${robot.position.x * 50}px, ${
                  robot.position.y * 50
                }px, 0)`,
              }}
            >
              <RobotSprite
                robotId={activeRobotId}
                equippedAccessories={activeAccessories}
                direction={robot.direction as Direction}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-800/90 pt-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          {status === 'completed' ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="font-medium text-emerald-300">Кристалл собран</span>
            </>
          ) : status === 'running' ? (
            <span className="font-mono text-cyan-300 tabular-nums">
              Шаг {(activeLine ?? 0) + 1}/{DEMO_STEPS.length}
            </span>
          ) : (
            <span className="text-slate-500">Готово</span>
          )}
        </div>
        <span className="font-mono text-amber-400 tabular-nums">+50 XP</span>
      </div>
    </div>
  );
}
