import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  Database,
  Lock,
  RefreshCw,
  Server,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { API_CONFIG } from '../config/api';
import {
  ACCESSORIES,
  COINS_PER_LEVEL_UP,
  OPERATOR_AVATARS,
  RANKS,
  ROBOTS,
  XP_PER_LEVEL,
  calculatePlayerLevel,
  getCurrentRank,
  getRobotById,
  isRankAchieved,
  isRobotUnlocked,
} from '../data/customization';
import { LEVELS, WORLDS } from '../data/levels';
import { soundFX } from '../engine/sound';
import { checkBackendHealth, loadLeaderboardFromApiOrLocal } from '../services/api';
import type {
  AccessorySlot,
  BackendHealth,
  LeaderboardEntry,
  RobotModel,
  UserProgress,
  WorldTier,
} from '../types/game';
import { OperatorAvatar, RobotSprite } from './RobotAvatar';

interface DashboardViewProps {
  progress: UserProgress;
  nextLevelId: string;
  unlockAllForDemo: boolean;
  onPlayLevel: (levelId: string) => void;
  onOpenWorlds: () => void;
  onUpdateProfile: (name: string, avatarId: string) => void;
  onSelectRobot: (robotId: RobotModel['id']) => void;
  onBuyAccessory: (accessoryId: string, price: number, slot: AccessorySlot) => void;
  onToggleAccessory: (accessoryId: string, slot: AccessorySlot) => void;
  onResetProgress: () => void;
}

const TIERS: WorldTier[] = ['Базовый', 'Контур', 'Периметр', 'Ядро'];

export function DashboardView({
  progress,
  nextLevelId,
  unlockAllForDemo,
  onPlayLevel,
  onOpenWorlds,
  onUpdateProfile,
  onSelectRobot,
  onBuyAccessory,
  onToggleAccessory,
  onResetProgress,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<'hangar' | 'ranks' | 'leaderboard' | 'stats'>(
    'hangar'
  );
  const [slotFilter, setSlotFilter] = useState<'all' | AccessorySlot>('all');
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);

  const [nameInput, setNameInput] = useState(progress.playerName);
  const [nameSaved, setNameSaved] = useState(false);
  const [resetExpanded, setResetExpanded] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendHealth>({
    reachable: false,
    mode: 'local',
    detail: API_CONFIG.baseUrl,
  });
  const [checkingBackend, setCheckingBackend] = useState(false);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardSource, setLeaderboardSource] = useState<'fastapi' | 'local'>('local');
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  const playerLevel = calculatePlayerLevel(progress.xp);
  const xpInCurrentLevel = progress.xp % XP_PER_LEVEL;
  const xpProgressPercent = Math.min(
    100,
    Math.round((xpInCurrentLevel / XP_PER_LEVEL) * 100)
  );

  const completedCount = progress.completedLevels.length;
  const currentRank = getCurrentRank(playerLevel, completedCount);
  const nextRank =
    RANKS.find((r) => !isRankAchieved(r, playerLevel, completedCount)) ?? null;

  const nextLevel = LEVELS.find((lvl) => lvl.id === nextLevelId) ?? LEVELS[0];
  const activeRobot = getRobotById(progress.selectedRobotId);
  const unlockedRobotsCount = ROBOTS.filter(
    (bot) => unlockAllForDemo || isRobotUnlocked(bot, completedCount)
  ).length;

  const filteredAccessories =
    slotFilter === 'all'
      ? ACCESSORIES
      : ACCESSORIES.filter((acc) => acc.slot === slotFilter);

  const refreshLeaderboard = async () => {
    setLoadingLeaderboard(true);
    const result = await loadLeaderboardFromApiOrLocal(progress);
    setLeaderboard(result.entries);
    setLeaderboardSource(result.source);
    setLoadingLeaderboard(false);
  };

  useEffect(() => {
    if (activeTab === 'leaderboard') {
      void refreshLeaderboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, progress.xp, progress.playerName, progress.avatarId, progress.completedLevels.length]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    onUpdateProfile(cleaned, progress.avatarId);
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 1800);
  };

  const handlePickAvatar = (avatarId: string) => {
    onUpdateProfile(progress.playerName, avatarId);
    setAvatarPickerOpen(false);
  };

  const handleBuy = (accId: string, price: number, slot: AccessorySlot) => {
    soundFX.collect();
    onBuyAccessory(accId, price, slot);
  };

  const handleCheckBackend = async () => {
    setCheckingBackend(true);
    const result = await checkBackendHealth();
    setBackendStatus(result);
    setCheckingBackend(false);
  };

  return (
    <main className="cyber-grid-bg mx-auto max-w-6xl px-6 py-8 lg:py-10">
      {/* Compact Profile Bar */}
      <section className="rounded-xl border border-slate-800 bg-[#0D121D] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setAvatarPickerOpen((prev) => !prev)}
              title="Сменить аватарку"
              className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer"
            >
              <OperatorAvatar avatarId={progress.avatarId} size="lg" />
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400 tabular-nums">
                <span className="text-cyan-400">{currentRank.title}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white">Ур. {playerLevel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-amber-400">{progress.coins} монет</span>
              </div>

              <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-white">
                {progress.playerName}
              </h1>

              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#070A10] sm:w-48">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                    style={{ width: `${Math.max(4, xpProgressPercent)}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {xpInCurrentLevel}/{XP_PER_LEVEL} XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form onSubmit={handleSaveName} className="flex items-center gap-2">
              <label htmlFor="player-name" className="sr-only">
                Имя
              </label>
              <input
                id="player-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={22}
                placeholder="Имя"
                className="min-h-[38px] w-36 rounded-lg border border-slate-700 bg-[#070A10] px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-lg border border-slate-700 bg-[#131A29] px-3 py-1.5 text-xs font-semibold text-slate-200 whitespace-nowrap hover:border-cyan-400/60 cursor-pointer"
              >
                {nameSaved ? 'Готово' : 'Сохранить'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => onPlayLevel(nextLevel.id)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-cyan-300 cursor-pointer"
            >
              <span>Миссия {nextLevel.id}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {avatarPickerOpen && (
          <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-slate-800 pt-4 sm:grid-cols-6">
            {OPERATOR_AVATARS.map((av) => {
              const isSelected = progress.avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => handlePickAvatar(av.id)}
                  className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-400/10 text-white'
                      : 'border-slate-800 bg-[#070A10] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <OperatorAvatar avatarId={av.id} size="sm" />
                  <span className="truncate text-xs font-medium">{av.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121D] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('hangar')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'hangar'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Ангар</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ranks')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'ranks'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Ранги</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Рейтинг</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === 'stats'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Прогресс</span>
          </button>
        </div>

        <span className="font-mono text-xs text-slate-400 tabular-nums">
          Роботы {unlockedRobotsCount}/{ROBOTS.length}
        </span>
      </div>

      {/* TAB 1: Hangar */}
      {activeTab === 'hangar' && (
        <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0D121D] p-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <h2 className="font-display text-lg font-bold text-white">
                {activeRobot.name}
              </h2>
              <span className="text-xs text-slate-400">{activeRobot.role}</span>
            </div>

            <div className="mt-4 flex items-center justify-center rounded-xl border border-slate-800 bg-[#070A10] py-8">
              <RobotSprite
                robotId={activeRobot.id}
                equippedAccessories={progress.equippedAccessories}
                size="lg"
              />
            </div>

            <div className="mt-4 space-y-2">
              {(['visor', 'core', 'wings'] as AccessorySlot[]).map((slot) => {
                const slotTitle =
                  slot === 'visor' ? 'Визор' : slot === 'core' ? 'Ядро' : 'Корпус';
                const equipped = ACCESSORIES.find(
                  (a) => a.slot === slot && progress.equippedAccessories.includes(a.id)
                );

                return (
                  <div
                    key={slot}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#070A10] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="text-slate-500">{slotTitle}: </span>
                      <span className={equipped ? 'font-medium text-white' : 'text-slate-600'}>
                        {equipped ? equipped.name : '—'}
                      </span>
                    </div>

                    {equipped && (
                      <button
                        type="button"
                        onClick={() => onToggleAccessory(equipped.id, slot)}
                        className="text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        Снять
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-xl border border-slate-800 bg-[#0D121D] p-5">
              <h2 className="font-display text-base font-bold text-white">Роботы</h2>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ROBOTS.map((bot) => {
                  const unlocked = unlockAllForDemo || isRobotUnlocked(bot, completedCount);
                  const isActive = progress.selectedRobotId === bot.id;

                  return (
                    <div
                      key={bot.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                        isActive
                          ? 'border-cyan-400 bg-cyan-400/10'
                          : unlocked
                          ? 'border-slate-800 bg-[#070A10]'
                          : 'border-slate-800/70 bg-[#070A10]/60 opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#0D121D] p-1">
                          <RobotSprite robotId={bot.id} equippedAccessories={[]} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-sm font-bold text-white">
                            {bot.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">{bot.role}</p>
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectRobot(bot.id)}
                          className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            isActive
                              ? 'bg-cyan-400 text-slate-950'
                              : 'border border-slate-700 bg-[#131A29] text-slate-200 hover:border-cyan-400/60'
                          }`}
                        >
                          {isActive ? 'Выбран' : 'Выбрать'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-400 shrink-0 tabular-nums">
                          <Lock className="h-3 w-3" />
                          <span>{bot.requiredLevels} мисс.</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl border border-slate-800 bg-[#0D121D] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-white">Магазин</h2>

                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#070A10] p-1">
                  {(
                    [
                      { id: 'all', label: 'Все' },
                      { id: 'visor', label: 'Визоры' },
                      { id: 'core', label: 'Ядра' },
                      { id: 'wings', label: 'Корпус' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSlotFilter(tab.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        slotFilter === tab.id
                          ? 'bg-[#161F31] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredAccessories.map((acc) => {
                  const owned = progress.ownedAccessories.includes(acc.id);
                  const equipped = progress.equippedAccessories.includes(acc.id);
                  const canAfford = progress.coins >= acc.price;

                  return (
                    <div
                      key={acc.id}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                        equipped
                          ? 'border-cyan-400/70 bg-cyan-400/5'
                          : 'border-slate-800 bg-[#070A10]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] text-slate-500">{acc.slotLabel}</span>
                          <h3 className="font-display text-sm font-semibold text-white">
                            {acc.name}
                          </h3>
                        </div>
                        {!owned ? (
                          <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums shrink-0">
                            {acc.price}
                          </span>
                        ) : (
                          <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                        )}
                      </div>

                      <div className="mt-3">
                        {owned ? (
                          <button
                            type="button"
                            onClick={() => onToggleAccessory(acc.id, acc.slot)}
                            className={`inline-flex min-h-[34px] w-full items-center justify-center rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                              equipped
                                ? 'border border-cyan-400/50 bg-cyan-400/15 text-cyan-300 hover:bg-cyan-400/25'
                                : 'bg-slate-800 text-white hover:bg-slate-700'
                            }`}
                          >
                            {equipped ? 'Снять' : 'Надеть'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handleBuy(acc.id, acc.price, acc.slot)}
                            className={`inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                              canAfford
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                : 'border border-slate-800 bg-[#0D121D] text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Coins className="h-3.5 w-3.5" />
                            <span>Купить</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: Ranks */}
      {activeTab === 'ranks' && (
        <div className="mt-6 space-y-5">
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0D121D] p-5">
            <div>
              <p className="text-xs text-cyan-400">
                Текущий ранг · +{COINS_PER_LEVEL_UP} монет за уровень
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                {currentRank.order}. {currentRank.title}
              </h2>
            </div>

            {nextRank ? (
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-800 bg-[#070A10] px-4 py-2.5 text-xs tabular-nums">
                <span className="font-semibold text-white">Цель: {nextRank.title}</span>
                <span className="text-slate-400">
                  Ур. {playerLevel}/{nextRank.minLevel}
                </span>
                <span className="text-slate-400">
                  Миссии {completedCount}/{nextRank.minCompletedLevels}
                </span>
                <span className="font-mono font-semibold text-amber-400">
                  +{nextRank.coinBonus}
                </span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-emerald-400">
                Максимальный ранг открыт
              </span>
            )}
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {RANKS.map((rank) => {
              const achieved = isRankAchieved(rank, playerLevel, completedCount);
              const isCurrent = currentRank.id === rank.id;
              const levelMet = playerLevel >= rank.minLevel;
              const missionsMet = completedCount >= rank.minCompletedLevels;

              return (
                <div
                  key={rank.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    isCurrent
                      ? 'border-cyan-400 bg-cyan-400/10'
                      : achieved
                      ? 'border-emerald-500/35 bg-[#0D121D]'
                      : 'border-slate-800 bg-[#0D121D]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-cyan-400 tabular-nums">
                        {rank.order}
                      </span>
                      {isCurrent ? (
                        <span className="font-semibold text-cyan-300">Текущий</span>
                      ) : achieved ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                      {rank.title}
                    </h3>
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Уровень</span>
                      <span
                        className={
                          levelMet ? 'font-mono text-emerald-400' : 'font-mono text-slate-300'
                        }
                      >
                        {rank.minLevel}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Миссии</span>
                      <span
                        className={
                          missionsMet ? 'font-mono text-emerald-400' : 'font-mono text-slate-300'
                        }
                      >
                        {rank.minCompletedLevels}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Награда</span>
                      <span className="font-mono text-amber-400">
                        {rank.coinBonus > 0 ? `+${rank.coinBonus}` : 'Базовый'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* TAB 3: Leaderboard (FastAPI + Local Fallback) */}
      {activeTab === 'leaderboard' && (
        <section className="mt-6 rounded-xl border border-slate-800 bg-[#0D121D] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-base font-bold text-white">
                Таблица лидеров
              </h2>
              <span className="text-xs text-slate-500">
                {leaderboardSource === 'fastapi' ? '· SQLite / FastAPI' : '· Локальный рейтинг'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => void refreshLeaderboard()}
              disabled={loadingLeaderboard}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A29] px-3 py-1 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingLeaderboard ? 'animate-spin' : ''}`}
              />
              <span>Обновить</span>
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">#</th>
                  <th className="py-2.5 pr-3 font-medium">Оператор</th>
                  <th className="py-2.5 pr-3 font-medium">Ранг</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Миссии</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Оптимум</th>
                  <th className="py-2.5 text-right font-medium">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 tabular-nums">
                {leaderboard.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={
                      entry.isCurrentUser
                        ? 'bg-cyan-400/10 text-white'
                        : 'text-slate-300'
                    }
                  >
                    <td className="py-3 pr-3 font-mono font-semibold text-cyan-400">
                      {idx + 1}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <OperatorAvatar avatarId={entry.avatarId} size="sm" />
                        <span className="font-semibold">
                          {entry.playerName}
                          {entry.isCurrentUser && (
                            <span className="ml-2 text-[11px] font-normal text-cyan-400">
                              (вы)
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-slate-400">{entry.rankTitle}</td>
                    <td className="py-3 pr-3 text-right font-mono">{entry.completedCount}</td>
                    <td className="py-3 pr-3 text-right font-mono text-emerald-400">
                      {entry.optimalCount}
                    </td>
                    <td className="py-3 text-right font-mono font-semibold text-amber-400">
                      {entry.xp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 4: Stats & API */}
      {activeTab === 'stats' && (
        <div className="mt-6 space-y-6">
          <section
            aria-label="Статистика"
            className="grid grid-cols-2 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#0D121D] sm:grid-cols-4 sm:divide-x sm:divide-y-0"
          >
            <div className="p-4">
              <p className="text-xs text-slate-400">Опыт</p>
              <p className="mt-1 font-mono text-xl font-bold text-amber-400 tabular-nums">
                {progress.xp} XP
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">Миссии</p>
              <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
                {progress.completedLevels.length}/{LEVELS.length}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">Оптимум</p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-400 tabular-nums">
                {progress.optimalLevels.length}/{LEVELS.length}
              </p>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-400">Модули</p>
              <p className="mt-1 font-mono text-xl font-bold text-cyan-400 tabular-nums">
                {progress.ownedAccessories.length}/{ACCESSORIES.length}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0D121D] p-5">
              <h2 className="font-display text-base font-semibold text-white">Контуры</h2>

              <div className="mt-4 space-y-4">
                {TIERS.map((tier) => {
                  const tierWorldIds = WORLDS.filter((w) => w.tier === tier).map(
                    (w) => w.id
                  );
                  const tierLevels = LEVELS.filter((l) =>
                    tierWorldIds.includes(l.worldId)
                  );
                  const doneCount = tierLevels.filter((l) =>
                    progress.completedLevels.includes(l.id)
                  ).length;
                  const pct = Math.round((doneCount / tierLevels.length) * 100);

                  return (
                    <div key={tier}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200">{tier}</span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {doneCount}/{tierLevels.length}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#070A10]">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onOpenWorlds}
                className="mt-5 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A29] px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 cursor-pointer"
              >
                <span>К карте миров</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-xl border border-slate-800 bg-[#0D121D] p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <Server className="h-4 w-4 text-cyan-400 shrink-0" />
                    <div>
                      <h2 className="font-display text-sm font-semibold text-white">
                        Backend API
                      </h2>
                      <p className="font-mono text-[11px] text-slate-400">
                        {backendStatus.detail}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckBackend}
                    disabled={checkingBackend}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A29] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400/60 disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${checkingBackend ? 'animate-spin' : ''}`}
                    />
                    <span>Проверить</span>
                  </button>
                </div>

                <div className="mt-3 flex items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400">
                  {backendStatus.reachable ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>FastAPI активен</span>
                    </>
                  ) : (
                    <>
                      <Database className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Локальное хранилище</span>
                    </>
                  )}
                </div>
              </div>

              {/* Hidden behind disclosure to prevent accidental reset on stage */}
              <div className="rounded-xl border border-slate-800/70 bg-[#0D121D] px-5 py-3.5">
                {!resetExpanded ? (
                  <button
                    type="button"
                    onClick={() => setResetExpanded(true)}
                    className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    Дополнительно: сброс демо-данных...
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-300">Сбросить прогресс?</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetProgress();
                          setResetExpanded(false);
                        }}
                        className="min-h-[30px] rounded bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                      >
                        Подтвердить
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetExpanded(false)}
                        className="min-h-[30px] rounded border border-slate-700 bg-[#131A29] px-3 py-1 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
