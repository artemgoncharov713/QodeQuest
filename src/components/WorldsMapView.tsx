import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Link2,
  Lock,
  Play,
  Unlock,
} from 'lucide-react';
import { COINS_TIER_LINK_BONUS } from '../data/customization';
import { LEVELS, WORLDS } from '../data/levels';
import type { UserProgress, WorldTier } from '../types/game';
import { WorldVisual } from './WorldVisual';

interface WorldsMapViewProps {
  progress: UserProgress;
  unlockAllForDemo: boolean;
  onToggleUnlockAll: () => void;
  onSelectLevel: (levelId: string) => void;
}

type TierFilter = 'Все' | WorldTier;

const TIER_FILTERS: { id: TierFilter; label: string }[] = [
  { id: 'Все', label: 'Все' },
  { id: 'Базовый', label: 'Базовый' },
  { id: 'Контур', label: 'Контур' },
  { id: 'Периметр', label: 'Периметр' },
  { id: 'Ядро', label: 'Ядро' },
];

const TIERS: WorldTier[] = ['Базовый', 'Контур', 'Периметр', 'Ядро'];

export function WorldsMapView({
  progress,
  unlockAllForDemo,
  onToggleUnlockAll,
  onSelectLevel,
}: WorldsMapViewProps) {
  const [tierFilter, setTierFilter] = useState<TierFilter>('Все');
  const [focusedWorldId, setFocusedWorldId] = useState<string>(WORLDS[0].id);

  const isLevelUnlocked = (levelId: string): boolean => {
    if (unlockAllForDemo) return true;
    const index = LEVELS.findIndex((l) => l.id === levelId);
    if (index <= 0) return true;
    const prevLevel = LEVELS[index - 1];
    return progress.completedLevels.includes(prevLevel.id);
  };

  const getWorldStatus = (worldId: string) => {
    const worldLevels = LEVELS.filter((l) => l.worldId === worldId);
    const done = worldLevels.filter((l) =>
      progress.completedLevels.includes(l.id)
    ).length;
    const anyUnlocked = worldLevels.some((l) => isLevelUnlocked(l.id));
    return {
      done,
      total: worldLevels.length,
      powered: done === worldLevels.length,
      unlocked: anyUnlocked,
    };
  };

  const focusedWorld =
    WORLDS.find((w) => w.id === focusedWorldId) ?? WORLDS[0];
  const focusedLevels = LEVELS.filter((l) => l.worldId === focusedWorld.id);
  const focusedFirstOpenLevel =
    focusedLevels.find(
      (l) => isLevelUnlocked(l.id) && !progress.completedLevels.includes(l.id)
    ) ??
    focusedLevels.find((l) => isLevelUnlocked(l.id)) ??
    focusedLevels[0];

  const visibleWorlds =
    tierFilter === 'Все' ? WORLDS : WORLDS.filter((w) => w.tier === tierFilter);

  return (
    <main className="cyber-grid-bg mx-auto max-w-6xl px-6 py-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
          12 миров
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121D] p-1">
            {TIER_FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTierFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  tierFilter === tab.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleUnlockAll}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              unlockAllForDemo
                ? 'border-amber-400/70 bg-amber-400/15 text-amber-300'
                : 'border-slate-700 bg-[#0D121D] text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {unlockAllForDemo ? (
              <Unlock className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span>{unlockAllForDemo ? 'Открыты все' : 'Открыть все'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Sector Network Circuit Map */}
      <section
        aria-label="Связь 12 миров"
        className="mt-6 rounded-xl border border-slate-800 bg-[#0D121D] p-5"
      >
        <div className="flex items-center justify-between gap-2 pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Link2 className="h-4 w-4 text-cyan-400" />
            <span>Связь секторов</span>
          </div>
          <span className="font-mono text-xs text-amber-400 tabular-nums">
            +{COINS_TIER_LINK_BONUS} монет за контур
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => {
            const tierWorlds = WORLDS.filter((w) => w.tier === tier);
            const tierCompleted = tierWorlds.every((w) => getWorldStatus(w.id).powered);

            return (
              <div
                key={tier}
                className={`rounded-xl border p-3.5 ${
                  tierCompleted
                    ? 'border-emerald-500/40 bg-emerald-950/15'
                    : 'border-slate-800 bg-[#070A10]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-200">{tier}</span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-[11px] tabular-nums ${
                      tierCompleted ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  >
                    <Coins className="h-3 w-3" />
                    {tierCompleted ? 'Готово' : `+${COINS_TIER_LINK_BONUS}`}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-col gap-1.5">
                  {tierWorlds.map((world, idx) => {
                    const st = getWorldStatus(world.id);
                    const isFocused = focusedWorldId === world.id;

                    return (
                      <div key={world.id}>
                        <button
                          type="button"
                          onClick={() => setFocusedWorldId(world.id)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                            isFocused
                              ? 'border-cyan-400 bg-cyan-400/15 text-white'
                              : st.powered
                              ? 'border-emerald-500/40 bg-[#0D121D] text-emerald-200 hover:border-emerald-400'
                              : st.unlocked
                              ? 'border-slate-700 bg-[#0D121D] text-slate-200 hover:border-cyan-400/60'
                              : 'border-slate-800/80 bg-[#090D16] text-slate-500 hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate">
                            <strong className="font-mono text-cyan-400 mr-1.5 tabular-nums">
                              {world.order}
                            </strong>
                            {world.title}
                          </span>
                          <span className="font-mono text-[11px] shrink-0 tabular-nums">
                            {st.done}/{st.total}
                          </span>
                        </button>

                        {idx < tierWorlds.length - 1 && (
                          <div className="ml-3.5 h-2 w-px bg-slate-700" aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-[#070A10] px-4 py-3 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-300">
            <strong className="text-cyan-400 mr-1.5">
              {focusedWorld.order}. {focusedWorld.title}:
            </strong>
            {focusedWorld.connectionNote}
          </p>

          {focusedFirstOpenLevel && isLevelUnlocked(focusedFirstOpenLevel.id) ? (
            <button
              type="button"
              onClick={() => onSelectLevel(focusedFirstOpenLevel.id)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-cyan-300 cursor-pointer"
            >
              <span>Играть {focusedFirstOpenLevel.id}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
              <Lock className="h-3.5 w-3.5" />
              <span>Закрыто</span>
            </span>
          )}
        </div>
      </section>

      {/* 12 Worlds Cards Grid */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleWorlds.map((world) => {
          const worldLevels = LEVELS.filter((l) => l.worldId === world.id);
          const completedCount = worldLevels.filter((l) =>
            progress.completedLevels.includes(l.id)
          ).length;
          const isFocused = focusedWorldId === world.id;

          return (
            <article
              key={world.id}
              className={`flex flex-col overflow-hidden rounded-xl border bg-[#0D121D] transition-colors ${
                isFocused
                  ? 'border-cyan-400/70'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="border-b border-slate-800">
                <WorldVisual world={world} />
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                    <span>
                      <strong className="font-mono text-cyan-400">{world.order}</strong> ·{' '}
                      {world.tier}
                    </span>
                    <span className="font-mono text-slate-300">
                      {completedCount}/{worldLevels.length}
                    </span>
                  </div>

                  <h2 className="mt-1.5 font-display text-lg font-bold text-white">
                    {world.title}
                  </h2>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    {world.commandsLearned}
                  </p>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-3.5">
                  {worldLevels.map((lvl) => {
                    const isDone = progress.completedLevels.includes(lvl.id);
                    const isOptimal = progress.optimalLevels.includes(lvl.id);
                    const unlocked = isLevelUnlocked(lvl.id);

                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectLevel(lvl.id)}
                        className={`flex min-h-[40px] w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          unlocked
                            ? 'border-slate-700/80 bg-[#131A29] hover:border-cyan-400/70 cursor-pointer'
                            : 'border-slate-800/80 bg-[#090D16] opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono font-semibold text-cyan-400 tabular-nums">
                            {lvl.id}
                          </span>
                          <span className="truncate font-medium text-slate-100">
                            {lvl.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {isOptimal ? (
                            <Award className="h-4 w-4 text-amber-400" />
                          ) : isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          ) : unlocked ? (
                            <Play className="h-3.5 w-3.5 text-cyan-400" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-slate-500" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
