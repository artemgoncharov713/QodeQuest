import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Cpu,
  Diamond,
  Ghost,
  Lightbulb,
  Play,
  RotateCcw,
  Route,
  StepForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { COMMAND_DOCS } from '../data/commandsDocs';
import {
  COINS_GHOST_DUEL_BONUS,
  COINS_OPTIMAL_BONUS,
  COINS_PER_LEVEL,
  COINS_PER_LEVEL_UP,
  COINS_TIER_LINK_BONUS,
  RANKS,
  ROBOTS,
  calculatePlayerLevel,
  getTrailHex,
  isRankAchieved,
} from '../data/customization';
import { LEVELS, WORLDS, getLevelById, getNextLevelId } from '../data/levels';
import { countCodeLines, parseProgram } from '../engine/parser';
import {
  computeNextHint,
  computeOptimalGhostRun,
  posKey,
  simulateProgram,
} from '../engine/simulator';
import { soundFX } from '../engine/sound';
import type {
  Direction,
  GridPosition,
  LevelDefinition,
  RobotModel,
  SimulationResult,
} from '../types/game';
import { RobotSprite } from './RobotAvatar';

interface GameArenaViewProps {
  levelId: string;
  customLevels: LevelDefinition[];
  savedCode?: string;
  playerXp: number;
  highestRewardedLevel: number;
  claimedRankIds: string[];
  completedLevels: string[];
  optimalLevels: string[];
  selectedRobotId: RobotModel['id'];
  equippedAccessories: string[];
  unlockAllForDemo: boolean;
  onSelectLevel: (levelId: string) => void;
  onBackToWorlds: () => void;
  onOpenHangar: () => void;
  onSaveCode: (levelId: string, code: string) => void;
  onLevelComplete: (payload: {
    levelId: string;
    xpEarned: number;
    coinsEarned: number;
    optimal: boolean;
    crystalsCount: number;
    code: string;
    isCustom?: boolean;
  }) => void;
}

const DIRECTION_LABELS: Record<Direction, string> = {
  up: 'Вверх',
  right: 'Вправо',
  down: 'Вниз',
  left: 'Влево',
};

const QUICK_SNIPPETS = [
  { label: 'steps = 3', insert: 'steps = 3' },
  { label: 'move(steps)', insert: 'robot.move(steps)' },
  { label: 'move()', insert: 'robot.move()' },
  { label: 'turn_right()', insert: 'robot.turn_right()' },
  { label: 'turn_left()', insert: 'robot.turn_left()' },
  { label: 'collect()', insert: 'robot.collect()' },
  { label: 'repeat(steps)', insert: 'repeat(steps):\n  robot.move()' },
  {
    label: 'if front_clear',
    insert: 'if robot.front_clear():\n  robot.move()',
  },
];

export function GameArenaView({
  levelId,
  customLevels,
  savedCode,
  playerXp,
  highestRewardedLevel,
  claimedRankIds,
  completedLevels,
  optimalLevels,
  selectedRobotId,
  equippedAccessories,
  unlockAllForDemo,
  onSelectLevel,
  onBackToWorlds,
  onOpenHangar,
  onSaveCode,
  onLevelComplete,
}: GameArenaViewProps) {
  const level = useMemo(
    () => customLevels.find((l) => l.id === levelId) ?? getLevelById(levelId),
    [customLevels, levelId]
  );

  const world = useMemo(
    () =>
      level.isCustom
        ? { id: 'custom', order: '★', title: 'Конструктор', tier: 'Базовый' as const }
        : WORLDS.find((w) => w.id === level.worldId) ?? WORLDS[0],
    [level.isCustom, level.worldId]
  );

  const nextLevelId = useMemo(
    () => (level.isCustom ? null : getNextLevelId(level.id)),
    [level.id, level.isCustom]
  );

  const nextLevelObj = useMemo(
    () => (nextLevelId ? getLevelById(nextLevelId) : null),
    [nextLevelId]
  );

  const crossesIntoNewWorld = Boolean(
    !level.isCustom && nextLevelObj && nextLevelObj.worldId !== level.worldId
  );
  const nextWorldObj = useMemo(
    () =>
      crossesIntoNewWorld && nextLevelObj
        ? WORLDS.find((w) => w.id === nextLevelObj.worldId) ?? null
        : null,
    [crossesIntoNewWorld, nextLevelObj]
  );

  const trailHex = useMemo(
    () => getTrailHex(equippedAccessories),
    [equippedAccessories]
  );

  const ghostPlan = useMemo(() => computeOptimalGhostRun(level), [level]);

  const [code, setCode] = useState<string>(savedCode ?? level.starterCode);
  const [robotPos, setRobotPos] = useState<GridPosition>(level.start);
  const [robotDir, setRobotDir] = useState<Direction>(level.startDirection);
  const [collectedKeys, setCollectedKeys] = useState<string[]>([]);
  const [visitedTrail, setVisitedTrail] = useState<string[]>([posKey(level.start)]);
  const [liveVariables, setLiveVariables] = useState<Record<string, number>>({});

  // WOW Features: Live Laser Trace + Holographic Ghost Duel
  const [showLaserTrace, setShowLaserTrace] = useState<boolean>(true);
  const [ghostDuelEnabled, setGhostDuelEnabled] = useState<boolean>(false);
  const [ghostPos, setGhostPos] = useState<GridPosition>(level.start);
  const [ghostDir, setGhostDir] = useState<Direction>(level.startDirection);
  const [ghostStepIdx, setGhostStepIdx] = useState<number>(0);
  const [playerStepsDone, setPlayerStepsDone] = useState<number>(0);

  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [errorInfo, setErrorInfo] = useState<{
    line: number;
    message: string;
    suggestion: string;
  } | null>(null);

  const [status, setStatus] = useState<'idle' | 'running' | 'stepping' | 'won' | 'error'>(
    'idle'
  );
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(1);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [docsOpen, setDocsOpen] = useState<boolean>(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const [completionInfo, setCompletionInfo] = useState<{
    xpEarned: number;
    coinsEarned: number;
    levelUpCount: number;
    newRankTitle: string | null;
    tierBonusEarned: boolean;
    ghostBeaten: boolean;
    optimal: boolean;
    linesUsed: number;
    unlockedRobotName: string | null;
  } | null>(null);

  const [stepPlan, setStepPlan] = useState<SimulationResult | null>(null);
  const [currentStepCursor, setCurrentStepCursor] = useState<number>(0);

  const timersRef = useRef<number[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Instant pre-flight laser trajectory computed directly from current editor code
  const previewResult = useMemo(() => {
    const parsed = parseProgram(code);
    if (!parsed.ok) {
      return { variables: liveVariables, trace: null };
    }
    const sim = simulateProgram(level, parsed.nodes);
    const segments: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      teleported?: boolean;
    }[] = [];

    let prevPos = level.start;
    for (const st of sim.steps) {
      if (st.position.x !== prevPos.x || st.position.y !== prevPos.y) {
        segments.push({
          x1: prevPos.x * 100 + 50,
          y1: prevPos.y * 100 + 50,
          x2: st.position.x * 100 + 50,
          y2: st.position.y * 100 + 50,
          teleported: st.teleported,
        });
        prevPos = st.position;
      }
    }

    const lastStep = sim.steps[sim.steps.length - 1];
    const crashPos =
      lastStep?.error ? lastStep.position : null;

    return {
      variables: parsed.variables,
      trace: { segments, crashPos, success: sim.success },
    };
  }, [code, level, liveVariables]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const resetBoardState = (keepHint = false) => {
    clearTimers();
    setRobotPos(level.start);
    setRobotDir(level.startDirection);
    setGhostPos(level.start);
    setGhostDir(level.startDirection);
    setGhostStepIdx(0);
    setPlayerStepsDone(0);
    setCollectedKeys([]);
    setVisitedTrail([posKey(level.start)]);
    setActiveLine(null);
    setErrorInfo(null);
    setCompletionInfo(null);
    setStepPlan(null);
    setCurrentStepCursor(0);
    setStatus('idle');
    if (!keepHint) {
      setHintText(null);
    }
  };

  useEffect(() => {
    setCode(savedCode ?? level.starterCode);
    setLiveVariables({});
    resetBoardState(false);
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id]);

  useEffect(() => {
    soundFX.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    onSaveCode(level.id, nextCode);
    if (status === 'stepping' || status === 'error' || status === 'won') {
      resetBoardState(true);
    }
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      const separator = code.trim().length > 0 && !code.endsWith('\n') ? '\n' : '';
      handleCodeChange(`${code}${separator}${snippet}\n`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const before = code.slice(0, start);
    const after = code.slice(end);
    const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
    const insertion = `${needsLeadingNewline ? '\n' : ''}${snippet}\n`;
    const updated = `${before}${insertion}${after}`;
    handleCodeChange(updated);

    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        const cursor = before.length + insertion.length;
        textareaRef.current.focus();
        textareaRef.current.selectionStart = cursor;
        textareaRef.current.selectionEnd = cursor;
      }
    });
  };

  const finalizeVictory = (sourceCode: string, stepsTaken: number) => {
    const linesUsed = countCodeLines(sourceCode);
    const isOptimal = linesUsed <= level.parLines;
    const alreadyDone = completedLevels.includes(level.id);
    const alreadyOptimal = optimalLevels.includes(level.id);

    let xpEarned = 0;
    let coinsEarned = 0;
    if (!alreadyDone) {
      xpEarned += level.xpReward;
      coinsEarned += COINS_PER_LEVEL;
    }
    if (isOptimal && !alreadyOptimal && !level.isCustom) {
      xpEarned += 25;
      coinsEarned += COINS_OPTIMAL_BONUS;
    }

    const ghostBeaten =
      ghostDuelEnabled && ghostPlan.length > 0 && stepsTaken <= ghostPlan.length;
    if (ghostBeaten && !alreadyDone) {
      coinsEarned += COINS_GHOST_DUEL_BONUS;
    }

    const newTotalXp = playerXp + xpEarned;
    const newLevelNum = calculatePlayerLevel(newTotalXp);
    const levelUpCount = Math.max(0, newLevelNum - highestRewardedLevel);
    coinsEarned += levelUpCount * COINS_PER_LEVEL_UP;

    const nextCompletedList = alreadyDone
      ? completedLevels
      : [...completedLevels, level.id];
    const nextCompletedCount = nextCompletedList.filter(
      (id) => !id.startsWith('custom-')
    ).length;

    const newRanks = RANKS.filter(
      (r) =>
        !claimedRankIds.includes(r.id) &&
        isRankAchieved(r, newLevelNum, nextCompletedCount)
    );
    const rankCoins = newRanks.reduce((sum, r) => sum + r.coinBonus, 0);
    coinsEarned += rankCoins;

    let tierBonusEarned = false;
    if (!level.isCustom) {
      const tierWorlds = WORLDS.filter((w) => w.tier === world.tier).map((w) => w.id);
      const tierLevelIds = LEVELS.filter((l) => tierWorlds.includes(l.worldId)).map(
        (l) => l.id
      );
      const wasTierDone = tierLevelIds.every((id) => completedLevels.includes(id));
      const isTierNowDone = tierLevelIds.every((id) => nextCompletedList.includes(id));
      tierBonusEarned = !wasTierDone && isTierNowDone;
      if (tierBonusEarned) {
        coinsEarned += COINS_TIER_LINK_BONUS;
      }
    }

    const newlyUnlocked =
      !alreadyDone && !level.isCustom
        ? ROBOTS.find((bot) => bot.requiredLevels === nextCompletedCount)
        : undefined;

    setStatus('won');
    setCompletionInfo({
      xpEarned,
      coinsEarned,
      levelUpCount,
      newRankTitle: newRanks.length > 0 ? newRanks[newRanks.length - 1].title : null,
      tierBonusEarned,
      ghostBeaten,
      optimal: isOptimal,
      linesUsed,
      unlockedRobotName: newlyUnlocked ? newlyUnlocked.name : null,
    });
    soundFX.victory();

    onLevelComplete({
      levelId: level.id,
      xpEarned,
      coinsEarned,
      optimal: isOptimal,
      crystalsCount: level.crystals.length,
      code: sourceCode,
      isCustom: level.isCustom,
    });
  };

  const applyStepVisuals = (
    step: SimulationResult['steps'][number],
    prevCollectedCount: number
  ) => {
    setActiveLine(step.sourceLine);
    setRobotPos(step.position);
    setRobotDir(step.direction);
    setCollectedKeys(step.collectedKeys);
    setLiveVariables(step.variablesSnapshot);
    setVisitedTrail((prev) => {
      const k = posKey(step.position);
      return prev.includes(k) ? prev : [...prev, k];
    });

    if (step.error) {
      soundFX.error();
      return;
    }

    if (step.collectedKeys.length > prevCollectedCount || step.teleported) {
      soundFX.collect();
    } else if (step.command === 'turn_left' || step.command === 'turn_right') {
      soundFX.turn();
    } else {
      soundFX.step();
    }
  };

  const handleRun = () => {
    resetBoardState(false);

    const parsed = parseProgram(code);
    if (!parsed.ok) {
      setStatus('error');
      setActiveLine(parsed.error.line);
      setErrorInfo(parsed.error);
      soundFX.error();
      return;
    }

    setLiveVariables(parsed.variables);

    const simulation = simulateProgram(level, parsed.nodes);
    if (simulation.steps.length === 0) {
      setStatus('error');
      if (simulation.failure) {
        setErrorInfo(simulation.failure);
      }
      soundFX.error();
      return;
    }

    setStatus('running');
    const stepDelay = speedMultiplier === 2 ? 190 : 350;
    let prevCollectedCount = 0;

    const totalTicks = ghostDuelEnabled
      ? Math.max(simulation.steps.length, ghostPlan.length)
      : simulation.steps.length;

    for (let idx = 0; idx < totalTicks; idx += 1) {
      const playerStep = idx < simulation.steps.length ? simulation.steps[idx] : null;
      const expectedPrev = prevCollectedCount;
      if (playerStep) {
        prevCollectedCount = playerStep.collectedKeys.length;
      }
      const ghostStep =
        ghostDuelEnabled && idx < ghostPlan.length ? ghostPlan[idx] : null;

      const timerId = window.setTimeout(() => {
        if (ghostStep) {
          setGhostPos(ghostStep.position);
          setGhostDir(ghostStep.direction);
          setGhostStepIdx(idx + 1);
        }

        if (playerStep) {
          setPlayerStepsDone(idx + 1);
          applyStepVisuals(playerStep, expectedPrev);

          if (playerStep.error) {
            clearTimers();
            setStatus('error');
            setErrorInfo(playerStep.error);
            return;
          }

          if (idx === simulation.steps.length - 1) {
            if (simulation.success) {
              clearTimers();
              finalizeVictory(code, simulation.steps.length);
            } else if (simulation.failure) {
              clearTimers();
              setStatus('error');
              setActiveLine(simulation.failure.line);
              setErrorInfo(simulation.failure);
              soundFX.error();
            }
          }
        }
      }, (idx + 1) * stepDelay);

      timersRef.current.push(timerId);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (status !== 'running') {
        handleRun();
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.slice(0, start)}  ${code.slice(end)}`;
      handleCodeChange(updated);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const handleStep = () => {
    if (status === 'running') return;

    let plan = stepPlan;
    let cursor = currentStepCursor;

    if (!plan || status === 'idle' || status === 'won' || status === 'error') {
      resetBoardState(true);
      const parsed = parseProgram(code);
      if (!parsed.ok) {
        setStatus('error');
        setActiveLine(parsed.error.line);
        setErrorInfo(parsed.error);
        soundFX.error();
        return;
      }

      setLiveVariables(parsed.variables);
      plan = simulateProgram(level, parsed.nodes);
      setStepPlan(plan);
      cursor = 0;
    }

    if (!plan || cursor >= plan.steps.length) {
      if (plan?.success) {
        finalizeVictory(code, plan.steps.length);
      } else if (plan?.failure) {
        setStatus('error');
        setActiveLine(plan.failure.line);
        setErrorInfo(plan.failure);
        soundFX.error();
      }
      return;
    }

    setStatus('stepping');
    const step = plan.steps[cursor];
    const prevCollected = cursor > 0 ? plan.steps[cursor - 1].collectedKeys.length : 0;
    applyStepVisuals(step, prevCollected);

    if (ghostDuelEnabled && cursor < ghostPlan.length) {
      const gStep = ghostPlan[cursor];
      setGhostPos(gStep.position);
      setGhostDir(gStep.direction);
      setGhostStepIdx(cursor + 1);
    }

    const nextCursor = cursor + 1;
    setPlayerStepsDone(nextCursor);
    setCurrentStepCursor(nextCursor);

    if (step.error) {
      setStatus('error');
      setErrorInfo(step.error);
      return;
    }

    if (nextCursor === plan.steps.length) {
      if (plan.success) {
        finalizeVictory(code, plan.steps.length);
      } else if (plan.failure) {
        setStatus('error');
        setActiveLine(plan.failure.line);
        setErrorInfo(plan.failure);
        soundFX.error();
      }
    }
  };

  const handleShowHint = () => {
    const computed = computeNextHint(level, robotPos, robotDir, collectedKeys);
    setHintText(`${computed} ${level.hint}`);
  };

  const isWall = (x: number, y: number) =>
    level.walls.some((w) => w.x === x && w.y === y);

  const isCrystal = (x: number, y: number) =>
    level.crystals.some((c) => c.x === x && c.y === y);

  const isPortal = (x: number, y: number) =>
    level.portals?.some(
      (p) => (p.a.x === x && p.a.y === y) || (p.b.x === x && p.b.y === y)
    ) ?? false;

  const linesArray = code.split(/\r?\n/);
  const unlockedLevels = [
    ...LEVELS.filter((lvl, idx) => {
      if (unlockAllForDemo || idx === 0) return true;
      return completedLevels.includes(LEVELS[idx - 1].id);
    }),
    ...customLevels,
  ];

  const cellSizePercent = 100 / level.gridSize;
  const variableEntries = Object.entries(previewResult.variables);
  const trace = previewResult.trace;

  return (
    <main className="cyber-grid-bg mx-auto max-w-6xl px-6 py-7 lg:py-9">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToWorlds}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0D121D] px-3 py-1.5 text-xs font-semibold text-slate-200 whitespace-nowrap hover:border-slate-500 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Миры</span>
          </button>

          <div>
            <p className="text-xs text-cyan-400">
              {world.order} · {world.title}
            </p>
            <h1 className="font-display text-xl font-bold text-white">
              {level.isCustom ? level.title : `${level.id}: ${level.title}`}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="level-select" className="sr-only">
            Выбор уровня
          </label>
          <select
            id="level-select"
            value={level.id}
            onChange={(e) => onSelectLevel(e.target.value)}
            className="min-h-[38px] rounded-lg border border-slate-700 bg-[#0D121D] px-3 py-1.5 text-xs font-semibold text-slate-100 focus:border-cyan-400 focus:outline-none cursor-pointer"
          >
            {unlockedLevels.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {lvl.isCustom ? `★ ${lvl.title}` : `${lvl.id} · ${lvl.title}`}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowLaserTrace((prev) => !prev)}
            title="Лазерная траектория маршрута"
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              showLaserTrace
                ? 'border-cyan-400/70 bg-cyan-400/15 text-cyan-300'
                : 'border-slate-700 bg-[#0D121D] text-slate-400 hover:text-white'
            }`}
          >
            <Route className="h-3.5 w-3.5" />
            <span>Луч</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setGhostDuelEnabled((prev) => !prev);
              resetBoardState(true);
            }}
            title="Гонка с оптимальным Призраком (+30 монет за победу)"
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              ghostDuelEnabled
                ? 'border-violet-400/80 bg-violet-500/20 text-violet-200'
                : 'border-slate-700 bg-[#0D121D] text-slate-400 hover:text-white'
            }`}
          >
            <Ghost className="h-3.5 w-3.5" />
            <span>Дуэль</span>
          </button>

          <button
            type="button"
            onClick={() => setSpeedMultiplier((prev) => (prev === 1 ? 2 : 1))}
            className="min-h-[38px] rounded-lg border border-slate-700 bg-[#0D121D] px-3 py-1.5 font-mono text-xs font-semibold text-slate-200 whitespace-nowrap hover:border-slate-500 cursor-pointer tabular-nums"
            title="Скорость"
          >
            {speedMultiplier}×
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Выключить звук' : 'Включить звук'}
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-700 bg-[#0D121D] text-slate-200 hover:border-slate-500 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-cyan-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
        {/* Left: Grid */}
        <section className="lg:col-span-6 rounded-xl border border-slate-800 bg-[#0D121D] p-5">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3.5">
            <p className="max-w-md text-xs leading-relaxed text-slate-300">
              {level.briefing}
            </p>
            <span className="font-mono text-xs text-amber-400 tabular-nums shrink-0">
              +{level.xpReward} XP · ≤{level.parLines} стр.
            </span>
          </div>

          <div className="mt-4 flex flex-col items-center">
            <div className="w-full max-w-[400px] rounded-xl border border-slate-800 bg-[#070A10] p-3.5">
              <div
                className="mb-1 grid pl-5 text-center font-mono text-[10px] text-slate-500 tabular-nums"
                style={{
                  gridTemplateColumns: `repeat(${level.gridSize}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: level.gridSize }).map((_, col) => (
                  <span key={col}>{col}</span>
                ))}
              </div>

              <div className="flex items-stretch">
                <div
                  className="mr-1 grid w-4 items-center text-right font-mono text-[10px] text-slate-500 tabular-nums"
                  style={{
                    gridTemplateRows: `repeat(${level.gridSize}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: level.gridSize }).map((_, row) => (
                    <span key={row}>{row}</span>
                  ))}
                </div>

                <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#05070B]">
                  <div
                    className="grid h-full w-full"
                    style={{
                      gridTemplateColumns: `repeat(${level.gridSize}, minmax(0, 1fr))`,
                      gridTemplateRows: `repeat(${level.gridSize}, minmax(0, 1fr))`,
                    }}
                  >
                    {Array.from({ length: level.gridSize * level.gridSize }).map(
                      (_, idx) => {
                        const x = idx % level.gridSize;
                        const y = Math.floor(idx / level.gridSize);
                        const wall = isWall(x, y);
                        const crystal = isCrystal(x, y);
                        const portal = isPortal(x, y);
                        const cellKey = `${x},${y}`;
                        const collected = collectedKeys.includes(cellKey);
                        const visited = visitedTrail.includes(cellKey);
                        const isStart = x === level.start.x && y === level.start.y;

                        return (
                          <div key={cellKey} className="p-[2px]">
                            <div
                              className={`relative flex h-full w-full items-center justify-center rounded border ${
                                wall
                                  ? 'border-amber-500/25 bg-slate-800/90'
                                  : portal
                                  ? 'border-violet-400/50 bg-violet-500/15'
                                  : 'border-slate-800/70 bg-[#0D1320]'
                              }`}
                            >
                              {wall && (
                                <div className="h-3/5 w-3/5 rounded-sm border border-amber-500/35 bg-amber-500/10" />
                              )}

                              {portal && !crystal && (
                                <span className="font-mono text-xs font-bold text-violet-300">
                                  P
                                </span>
                              )}

                              {!wall && !portal && visited && !crystal && (
                                <div
                                  className="h-2 w-2 rounded-full opacity-55"
                                  style={{ backgroundColor: trailHex }}
                                />
                              )}

                              {!wall && isStart && (
                                <span className="absolute bottom-0.5 left-1 font-mono text-[9px] text-amber-400/60">
                                  S
                                </span>
                              )}

                              {crystal && !collected && (
                                <Diamond className="h-5 w-5 text-cyan-400 transition-transform duration-200" />
                              )}

                              {crystal && collected && (
                                <CheckCircle2 className="h-4 w-4 text-emerald-400/65" />
                              )}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>

                  {/* Live Pre-Flight Laser Trajectory Overlay */}
                  {showLaserTrace && trace && (
                    <svg
                      viewBox={`0 0 ${level.gridSize * 100} ${level.gridSize * 100}`}
                      className="pointer-events-none absolute inset-0 h-full w-full"
                      fill="none"
                      aria-hidden="true"
                    >
                      {trace.segments.map((seg, i) => (
                        <line
                          key={i}
                          x1={seg.x1}
                          y1={seg.y1}
                          x2={seg.x2}
                          y2={seg.y2}
                          stroke={seg.teleported ? '#A78BFA' : '#22D3EE'}
                          strokeWidth={seg.teleported ? 3.5 : 4.5}
                          strokeOpacity={seg.teleported ? 0.75 : 0.45}
                          strokeDasharray={seg.teleported ? '6 8' : '10 6'}
                          strokeLinecap="round"
                        />
                      ))}

                      {trace.crashPos && (
                        <g
                          transform={`translate(${trace.crashPos.x * 100 + 50}, ${
                            trace.crashPos.y * 100 + 50
                          })`}
                        >
                          <circle
                            r="18"
                            fill="#F43F5E"
                            fillOpacity="0.18"
                            stroke="#F43F5E"
                            strokeWidth="3"
                          />
                          <path
                            d="M-8 -8 L8 8 M8 -8 L-8 8"
                            stroke="#F43F5E"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                        </g>
                      )}
                    </svg>
                  )}

                  {/* Optimal Ghost Bot Sprite (in Duel Mode) */}
                  {ghostDuelEnabled && (
                    <div
                      className="pointer-events-none absolute top-0 left-0 flex items-center justify-center p-2 opacity-65 transition-transform duration-200 ease-out"
                      style={{
                        width: `${cellSizePercent}%`,
                        height: `${cellSizePercent}%`,
                        transform: `translate3d(${ghostPos.x * 100}%, ${
                          ghostPos.y * 100
                        }%, 0)`,
                      }}
                    >
                      <RobotSprite
                        robotId={selectedRobotId}
                        equippedAccessories={[]}
                        direction={ghostDir}
                        isGhost
                      />
                    </div>
                  )}

                  {/* Player Robot Sprite */}
                  <div
                    className="pointer-events-none absolute top-0 left-0 flex items-center justify-center p-1.5 transition-transform duration-200 ease-out"
                    style={{
                      width: `${cellSizePercent}%`,
                      height: `${cellSizePercent}%`,
                      transform: `translate3d(${robotPos.x * 100}%, ${
                        robotPos.y * 100
                      }%, 0)`,
                    }}
                  >
                    <RobotSprite
                      robotId={selectedRobotId}
                      equippedAccessories={equippedAccessories}
                      direction={robotDir}
                      isError={status === 'error'}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-3.5 flex w-full max-w-[400px] items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070A10] px-4 py-2 font-mono text-xs text-slate-400 tabular-nums">
              <span className="text-white">
                ({robotPos.x}, {robotPos.y})
              </span>
              <span>{DIRECTION_LABELS[robotDir]}</span>
              {ghostDuelEnabled ? (
                <span className="text-violet-300">
                  Вы {playerStepsDone} · Призрак {ghostStepIdx}/{ghostPlan.length}
                </span>
              ) : (
                <span className="text-cyan-400">
                  {collectedKeys.length}/{level.crystals.length}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Right: Code Editor */}
        <section className="lg:col-span-6 flex flex-col gap-3.5">
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0D121D] text-slate-100">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-slate-400">
                <span className="font-semibold text-white">Код</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {countCodeLines(code)}/{level.parLines} стр.
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDocsOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    docsOpen
                      ? 'bg-cyan-400/15 text-cyan-300'
                      : 'text-slate-400 hover:text-cyan-300'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Справочник</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleCodeChange(level.starterCode);
                    resetBoardState(false);
                  }}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  Шаблон
                </button>
              </div>
            </div>

            {docsOpen && (
              <div className="max-h-56 overflow-y-auto border-b border-slate-800 bg-[#080C15] p-3">
                <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Команды (нажмите, чтобы вставить)</span>
                  <button
                    type="button"
                    onClick={() => setDocsOpen(false)}
                    aria-label="Закрыть справочник"
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {COMMAND_DOCS.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        insertSnippet(doc.example);
                        setDocsOpen(false);
                      }}
                      className="rounded-lg border border-slate-800 bg-[#0D121D] px-2.5 py-2 text-left transition-colors hover:border-cyan-400/60 cursor-pointer"
                    >
                      <p className="font-mono text-[11px] font-semibold text-cyan-300">
                        {doc.syntax}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-400">
                        {doc.summary}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-[#070A10]/80 px-4 py-2">
              {QUICK_SNIPPETS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => insertSnippet(item.insert)}
                  className="rounded border border-slate-800 bg-[#131A29] px-2 py-1 font-mono text-[11px] text-cyan-300 transition-colors hover:border-cyan-400 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-800 bg-[#0A0F1A] px-4 py-1.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Cpu className="h-3.5 w-3.5 text-amber-400" />
                <span>Память:</span>
              </span>
              {variableEntries.length === 0 ? (
                <span className="text-slate-500">пусто</span>
              ) : (
                <div className="flex flex-wrap items-center gap-3 font-mono text-amber-300 tabular-nums">
                  {variableEntries.map(([name, val]) => (
                    <span key={name}>
                      {name} = <strong className="text-white">{val}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="relative flex min-h-[240px] bg-[#070A10] font-mono text-xs sm:text-sm">
              <div
                aria-hidden="true"
                className="select-none border-r border-slate-800 bg-[#0B0F19] py-3.5 pr-3 pl-3 text-right leading-[1.65] text-slate-500 tabular-nums"
              >
                {linesArray.map((_, idx) => {
                  const lineNumber = idx + 1;
                  const isLineActive = activeLine === lineNumber;
                  const isErrorLine = status === 'error' && isLineActive;

                  return (
                    <div
                      key={lineNumber}
                      className={`px-1 rounded ${
                        isErrorLine
                          ? 'bg-rose-500/25 font-bold text-rose-300'
                          : isLineActive
                          ? 'bg-cyan-400/20 font-bold text-cyan-300'
                          : ''
                      }`}
                    >
                      {lineNumber}
                    </div>
                  );
                })}
              </div>

              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-label="Редактор кода"
                className="min-h-[240px] w-full resize-y bg-transparent p-3.5 leading-[1.65] text-slate-100 placeholder-slate-600 focus:outline-none"
                placeholder="steps = 3&#10;robot.move(steps)"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 bg-[#0D121D] px-4 py-3">
              <button
                type="button"
                onClick={handleRun}
                disabled={status === 'running'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                <span>{status === 'running' ? 'Идёт...' : 'Запуск'}</span>
              </button>

              <button
                type="button"
                onClick={handleStep}
                disabled={status === 'running'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A29] px-3 py-1.5 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 hover:border-slate-500 disabled:opacity-60 cursor-pointer"
              >
                <StepForward className="h-3.5 w-3.5" />
                <span>Шаг</span>
              </button>

              <button
                type="button"
                onClick={() => resetBoardState(false)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A29] px-3 py-1.5 text-xs text-slate-300 whitespace-nowrap shrink-0 hover:border-slate-500 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Сброс</span>
              </button>

              <button
                type="button"
                onClick={handleShowHint}
                className="ml-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 whitespace-nowrap shrink-0 hover:bg-amber-500/20 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Подсказка</span>
              </button>
            </div>
          </div>

          {status === 'error' && errorInfo && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-950/35 p-3.5 text-xs text-rose-100"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <p className="font-semibold">
                    Строка {errorInfo.line}: {errorInfo.message}
                  </p>
                  <p className="mt-0.5 text-rose-200/85">{errorInfo.suggestion}</p>
                </div>
              </div>
            </div>
          )}

          {status === 'won' && completionInfo && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/35 p-4 text-emerald-100">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Пройдено</span>
                    {completionInfo.optimal && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
                        · <Award className="h-3.5 w-3.5" /> Оптимум
                      </span>
                    )}
                  </div>

                  <span className="font-mono text-xs text-emerald-200 tabular-nums">
                    {completionInfo.xpEarned > 0 || completionInfo.coinsEarned > 0
                      ? `+${completionInfo.xpEarned} XP · +${completionInfo.coinsEarned} монет`
                      : `${completionInfo.linesUsed}/${level.parLines} стр.`}
                  </span>
                </div>

                {(completionInfo.levelUpCount > 0 ||
                  completionInfo.newRankTitle ||
                  completionInfo.tierBonusEarned ||
                  completionInfo.ghostBeaten ||
                  completionInfo.unlockedRobotName) && (
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-amber-300">
                    {completionInfo.ghostBeaten && (
                      <span className="text-violet-300">
                        Призрак побеждён (+{COINS_GHOST_DUEL_BONUS} монет)
                      </span>
                    )}
                    {completionInfo.levelUpCount > 0 && (
                      <span>
                        +{completionInfo.levelUpCount} ур. (+
                        {completionInfo.levelUpCount * COINS_PER_LEVEL_UP} монет)
                      </span>
                    )}
                    {completionInfo.newRankTitle && (
                      <span className="text-cyan-300">
                        Ранг: {completionInfo.newRankTitle}
                      </span>
                    )}
                    {completionInfo.tierBonusEarned && (
                      <span className="text-emerald-300">
                        Контур +{COINS_TIER_LINK_BONUS}
                      </span>
                    )}
                    {completionInfo.unlockedRobotName && (
                      <span className="text-cyan-300">
                        Робот: {completionInfo.unlockedRobotName}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  {nextLevelId && (
                    <button
                      type="button"
                      onClick={() => onSelectLevel(nextLevelId)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-1.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-emerald-300 cursor-pointer"
                    >
                      <span>{nextWorldObj ? nextWorldObj.title : 'Дальше'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenHangar}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 hover:bg-amber-400/25 cursor-pointer"
                  >
                    <Coins className="h-3.5 w-3.5" />
                    <span>Ангар и Рейтинг</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {hintText && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3.5 text-xs text-amber-100">
              <div className="flex items-start gap-2">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{hintText}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
