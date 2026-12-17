import { useState } from 'react';
import {
  Compass,
  Diamond,
  Eraser,
  Play,
  Plus,
  Square,
  Trash2,
  Waypoints,
} from 'lucide-react';
import type { Direction, GridPosition, LevelDefinition, PortalPair } from '../types/game';

interface LevelBuilderViewProps {
  customLevels: LevelDefinition[];
  onSaveAndPlay: (level: LevelDefinition, openArena: boolean) => void;
  onPlayCustomLevel: (levelId: string) => void;
  onDeleteCustomLevel: (levelId: string) => void;
}

type BrushTool = 'wall' | 'crystal' | 'start' | 'portal' | 'erase';

const TOOLS: { id: BrushTool; label: string }[] = [
  { id: 'wall', label: 'Стена' },
  { id: 'crystal', label: 'Кристалл' },
  { id: 'start', label: 'Старт' },
  { id: 'portal', label: 'Портал' },
  { id: 'erase', label: 'Стереть' },
];

const DIRECTIONS: { id: Direction; label: string }[] = [
  { id: 'right', label: 'Вправо' },
  { id: 'down', label: 'Вниз' },
  { id: 'left', label: 'Влево' },
  { id: 'up', label: 'Вверх' },
];

const samePos = (a: GridPosition, b: GridPosition) => a.x === b.x && a.y === b.y;

export function LevelBuilderView({
  customLevels,
  onSaveAndPlay,
  onPlayCustomLevel,
  onDeleteCustomLevel,
}: LevelBuilderViewProps) {
  const [title, setTitle] = useState('Моя миссия');
  const [gridSize, setGridSize] = useState<5 | 6 | 7>(6);
  const [start, setStart] = useState<GridPosition>({ x: 0, y: 0 });
  const [startDirection, setStartDirection] = useState<Direction>('right');
  const [walls, setWalls] = useState<GridPosition[]>([
    { x: 2, y: 1 },
    { x: 2, y: 2 },
    { x: 3, y: 4 },
  ]);
  const [crystals, setCrystals] = useState<GridPosition[]>([
    { x: 4, y: 0 },
    { x: 4, y: 4 },
  ]);
  const [portalA, setPortalA] = useState<GridPosition | null>(null);
  const [portalB, setPortalB] = useState<GridPosition | null>(null);
  const [parLines, setParLines] = useState<number>(8);
  const [tool, setTool] = useState<BrushTool>('wall');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSizeChange = (nextSize: 5 | 6 | 7) => {
    setGridSize(nextSize);
    setStart((prev) => ({
      x: Math.min(prev.x, nextSize - 1),
      y: Math.min(prev.y, nextSize - 1),
    }));
    setWalls((prev) => prev.filter((p) => p.x < nextSize && p.y < nextSize));
    setCrystals((prev) => prev.filter((p) => p.x < nextSize && p.y < nextSize));
    setPortalA((prev) =>
      prev && prev.x < nextSize && prev.y < nextSize ? prev : null
    );
    setPortalB((prev) =>
      prev && prev.x < nextSize && prev.y < nextSize ? prev : null
    );
  };

  const clearCell = (pos: GridPosition) => {
    setWalls((prev) => prev.filter((w) => !samePos(w, pos)));
    setCrystals((prev) => prev.filter((c) => !samePos(c, pos)));
    if (portalA && samePos(portalA, pos)) setPortalA(null);
    if (portalB && samePos(portalB, pos)) setPortalB(null);
  };

  const handleCellClick = (x: number, y: number) => {
    setErrorMsg(null);
    const pos = { x, y };

    if (tool === 'start') {
      clearCell(pos);
      setStart(pos);
      return;
    }

    if (samePos(start, pos)) {
      return;
    }

    if (tool === 'erase') {
      clearCell(pos);
      return;
    }

    if (tool === 'wall') {
      const exists = walls.some((w) => samePos(w, pos));
      clearCell(pos);
      if (!exists) {
        setWalls((prev) => [...prev, pos]);
      }
      return;
    }

    if (tool === 'crystal') {
      const exists = crystals.some((c) => samePos(c, pos));
      clearCell(pos);
      if (!exists) {
        setCrystals((prev) => [...prev, pos]);
      }
      return;
    }

    if (tool === 'portal') {
      clearCell(pos);
      if (!portalA) {
        setPortalA(pos);
      } else if (!portalB) {
        setPortalB(pos);
      } else {
        setPortalA(pos);
        setPortalB(null);
      }
    }
  };

  const buildLevelObject = (): LevelDefinition | null => {
    if (crystals.length === 0) {
      setErrorMsg('Добавьте хотя бы один кристалл.');
      return null;
    }
    if ((portalA && !portalB) || (!portalA && portalB)) {
      setErrorMsg('Установите обе точки портала (вход и выход) или удалите первую.');
      return null;
    }

    const portals: PortalPair[] | undefined =
      portalA && portalB ? [{ id: 'p1', a: portalA, b: portalB }] : undefined;

    const cleanTitle = title.trim() || 'Свой уровень';
    const id = `custom-${Date.now().toString(36)}`;

    return {
      id,
      worldId: 'custom',
      order: customLevels.length + 1,
      title: cleanTitle,
      briefing: 'Соберите все кристаллы на пользовательской карте.',
      gridSize,
      start,
      startDirection,
      walls,
      crystals,
      portals,
      parLines: Math.max(2, parLines),
      xpReward: 100,
      starterCode: 'steps = 2\nrobot.move(steps)\n',
      hint: 'Используйте robot.move(), повороты и при необходимости условия if.',
      isCustom: true,
    };
  };

  const handleAction = (openArena: boolean) => {
    const level = buildLevelObject();
    if (!level) return;
    onSaveAndPlay(level, openArena);
  };

  return (
    <main className="cyber-grid-bg mx-auto max-w-6xl px-6 py-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Конструктор уровней
        </h1>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121D] p-1">
          {([5, 6, 7] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => handleSizeChange(sz)}
              className={`rounded-md px-3 py-1 font-mono text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                gridSize === sz
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Interactive Canvas */}
        <section className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0D121D] p-5">
          <div className="flex flex-wrap items-center gap-1.5 pb-4">
            {TOOLS.map((t) => {
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTool(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                      : 'border-slate-700 bg-[#070A10] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {t.id === 'wall' && <Square className="h-3.5 w-3.5" />}
                  {t.id === 'crystal' && <Diamond className="h-3.5 w-3.5" />}
                  {t.id === 'start' && <Compass className="h-3.5 w-3.5" />}
                  {t.id === 'portal' && <Waypoints className="h-3.5 w-3.5" />}
                  {t.id === 'erase' && <Eraser className="h-3.5 w-3.5" />}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mx-auto w-full max-w-[400px] rounded-xl border border-slate-800 bg-[#070A10] p-3.5">
            <div
              className="grid aspect-square w-full gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: gridSize * gridSize }).map((_, idx) => {
                const x = idx % gridSize;
                const y = Math.floor(idx / gridSize);
                const pos = { x, y };
                const isStart = samePos(start, pos);
                const isWall = walls.some((w) => samePos(w, pos));
                const isCrystal = crystals.some((c) => samePos(c, pos));
                const isPortalA = portalA ? samePos(portalA, pos) : false;
                const isPortalB = portalB ? samePos(portalB, pos) : false;

                return (
                  <button
                    key={`${x}-${y}`}
                    type="button"
                    onClick={() => handleCellClick(x, y)}
                    className={`flex items-center justify-center rounded border transition-colors cursor-pointer ${
                      isStart
                        ? 'border-cyan-400 bg-cyan-400/20'
                        : isWall
                        ? 'border-amber-500/40 bg-slate-800'
                        : isPortalA || isPortalB
                        ? 'border-violet-400/70 bg-violet-500/20'
                        : 'border-slate-800 bg-[#0D1320] hover:border-slate-600'
                    }`}
                  >
                    {isStart && (
                      <span className="font-mono text-xs font-bold text-cyan-300">S</span>
                    )}
                    {isWall && (
                      <div className="h-3/5 w-3/5 rounded-sm border border-amber-500/40 bg-amber-500/15" />
                    )}
                    {isCrystal && <Diamond className="h-5 w-5 text-cyan-400" />}
                    {(isPortalA || isPortalB) && (
                      <span className="font-mono text-xs font-bold text-violet-300">
                        P
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Settings + Saved Custom Levels */}
        <section className="lg:col-span-6 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#0D121D] p-5 space-y-4">
            <div>
              <label htmlFor="builder-title" className="block text-xs text-slate-400">
                Название
              </label>
              <input
                id="builder-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={28}
                className="mt-1.5 min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#070A10] px-3 py-1.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="builder-dir" className="block text-xs text-slate-400">
                  Старт
                </label>
                <select
                  id="builder-dir"
                  value={startDirection}
                  onChange={(e) => setStartDirection(e.target.value as Direction)}
                  className="mt-1.5 min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#070A10] px-3 py-1.5 text-xs font-semibold text-slate-100 focus:border-cyan-400 focus:outline-none cursor-pointer"
                >
                  {DIRECTIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="builder-par" className="block text-xs text-slate-400">
                  Оптимум (строк)
                </label>
                <input
                  id="builder-par"
                  type="number"
                  min={2}
                  max={30}
                  value={parLines}
                  onChange={(e) => setParLines(Number(e.target.value) || 6)}
                  className="mt-1.5 min-h-[38px] w-full rounded-lg border border-slate-700 bg-[#070A10] px-3 py-1.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none tabular-nums"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-rose-400">{errorMsg}</p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleAction(true)}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 whitespace-nowrap hover:bg-cyan-300 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Тест в Арене</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction(false)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A29] px-4 py-2 text-xs font-semibold text-slate-200 whitespace-nowrap hover:border-slate-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Сохранить</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0D121D] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">
                Сохранённые ({customLevels.length})
              </h2>
            </div>

            {customLevels.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">Пока пусто</p>
            ) : (
              <div className="mt-3 space-y-2">
                {customLevels.map((lvl) => (
                  <div
                    key={lvl.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070A10] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-white">{lvl.title}</p>
                      <p className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {lvl.gridSize}×{lvl.gridSize} · {lvl.crystals.length} крист.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlayCustomLevel(lvl.id)}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded bg-cyan-400 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
                      >
                        <Play className="h-3 w-3" />
                        <span>Играть</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomLevel(lvl.id)}
                        aria-label="Удалить"
                        className="inline-flex h-[30px] w-[30px] items-center justify-center rounded border border-slate-800 text-slate-400 hover:border-rose-500/50 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
