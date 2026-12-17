import { API_CONFIG } from '../config/api';
import { calculatePlayerLevel, getCurrentRank } from '../data/customization';
import type {
  BackendHealth,
  LeaderboardEntry,
  LevelDefinition,
  UserProgress,
  WorldTier,
} from '../types/game';

const STORAGE_KEY = 'codequest_progress_v3';
const CUSTOM_LEVELS_KEY = 'codequest_custom_levels_v1';

export const DEFAULT_PROGRESS: UserProgress = {
  playerName: 'Артём',
  avatarId: 'cypher',
  xp: 0,
  coins: 60,
  highestRewardedLevel: 1,
  claimedRankIds: ['rank-1'],
  claimedTierBonuses: [],
  selectedRobotId: 'strider',
  ownedAccessories: [],
  equippedAccessories: [],
  completedLevels: [],
  optimalLevels: [],
  crystalsTotal: 0,
  savedCodeByLevel: {},
};

const SEED_LEADERBOARD: Omit<LeaderboardEntry, 'isCurrentUser'>[] = [
  {
    id: 'op-1',
    playerName: 'Ксения_Dev',
    avatarId: 'nova',
    xp: 1420,
    completedCount: 16,
    optimalCount: 11,
    rankTitle: 'Навигатор Циклов',
  },
  {
    id: 'op-2',
    playerName: 'Максим_Py',
    avatarId: 'pulse',
    xp: 980,
    completedCount: 11,
    optimalCount: 7,
    rankTitle: 'Инженер Переменных',
  },
  {
    id: 'op-3',
    playerName: 'Влад_01',
    avatarId: 'ghost',
    xp: 540,
    completedCount: 6,
    optimalCount: 4,
    rankTitle: 'Системный Курьер',
  },
  {
    id: 'op-4',
    playerName: 'Алина_AI',
    avatarId: 'orbit',
    xp: 260,
    completedCount: 3,
    optimalCount: 2,
    rankTitle: 'Оператор Трассы',
  },
];

export function readLocalProgress(): UserProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      playerName: parsed.playerName || DEFAULT_PROGRESS.playerName,
      avatarId: parsed.avatarId || DEFAULT_PROGRESS.avatarId,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_PROGRESS.coins,
      highestRewardedLevel:
        typeof parsed.highestRewardedLevel === 'number'
          ? parsed.highestRewardedLevel
          : 1,
      claimedRankIds: Array.isArray(parsed.claimedRankIds)
        ? parsed.claimedRankIds
        : ['rank-1'],
      claimedTierBonuses: Array.isArray(parsed.claimedTierBonuses)
        ? (parsed.claimedTierBonuses as WorldTier[])
        : [],
      selectedRobotId: parsed.selectedRobotId || DEFAULT_PROGRESS.selectedRobotId,
      ownedAccessories: Array.isArray(parsed.ownedAccessories)
        ? parsed.ownedAccessories
        : [],
      equippedAccessories: Array.isArray(parsed.equippedAccessories)
        ? parsed.equippedAccessories
        : [],
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      optimalLevels: Array.isArray(parsed.optimalLevels) ? parsed.optimalLevels : [],
      crystalsTotal: typeof parsed.crystalsTotal === 'number' ? parsed.crystalsTotal : 0,
      savedCodeByLevel:
        parsed.savedCodeByLevel && typeof parsed.savedCodeByLevel === 'object'
          ? parsed.savedCodeByLevel
          : {},
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function writeLocalProgress(progress: UserProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function readCustomLevels(): LevelDefinition[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_LEVELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LevelDefinition[]) : [];
  } catch {
    return [];
  }
}

export function writeCustomLevels(levels: LevelDefinition[]): void {
  try {
    window.localStorage.setItem(CUSTOM_LEVELS_KEY, JSON.stringify(levels));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchWithTimeout(url: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_CONFIG.requestTimeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const res = await fetchWithTimeout(`${API_CONFIG.baseUrl}/health`);
    if (res.ok) {
      return {
        reachable: true,
        mode: 'fastapi',
        detail: `FastAPI (${API_CONFIG.baseUrl})`,
      };
    }
    return {
      reachable: false,
      mode: 'local',
      detail: `Статус ${res.status} · Локально`,
    };
  } catch {
    return {
      reachable: false,
      mode: 'local',
      detail: `${API_CONFIG.baseUrl} · Локально`,
    };
  }
}

export async function syncLevelCompletionToApi(payload: {
  playerName: string;
  levelId: string;
  xpEarned: number;
  coinsEarned: number;
  optimal: boolean;
  code: string;
}): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${API_CONFIG.baseUrl}/progress/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function syncProfileToApi(progress: UserProgress): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${API_CONFIG.baseUrl}/progress/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerName: progress.playerName,
        avatarId: progress.avatarId,
        xp: progress.xp,
        coins: progress.coins,
        selectedRobotId: progress.selectedRobotId,
        ownedAccessories: progress.ownedAccessories,
        equippedAccessories: progress.equippedAccessories,
        completedLevels: progress.completedLevels,
        optimalLevels: progress.optimalLevels,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function saveCustomLevelToApi(level: LevelDefinition): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(`${API_CONFIG.baseUrl}/levels/custom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(level),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function loadProgressFromApiOrLocal(): Promise<UserProgress> {
  const local = readLocalProgress();
  try {
    const res = await fetchWithTimeout(
      `${API_CONFIG.baseUrl}/progress?player=${encodeURIComponent(local.playerName)}`
    );
    if (!res.ok) return local;
    const remote = (await res.json()) as Partial<UserProgress>;
    const merged: UserProgress = {
      ...local,
      playerName: remote.playerName || local.playerName,
      avatarId: remote.avatarId || local.avatarId,
      xp: typeof remote.xp === 'number' ? Math.max(remote.xp, local.xp) : local.xp,
      coins: typeof remote.coins === 'number' ? Math.max(remote.coins, local.coins) : local.coins,
      selectedRobotId: remote.selectedRobotId || local.selectedRobotId,
      ownedAccessories: Array.isArray(remote.ownedAccessories)
        ? Array.from(new Set([...local.ownedAccessories, ...remote.ownedAccessories]))
        : local.ownedAccessories,
      equippedAccessories: Array.isArray(remote.equippedAccessories)
        ? remote.equippedAccessories
        : local.equippedAccessories,
      completedLevels: Array.isArray(remote.completedLevels)
        ? Array.from(new Set([...local.completedLevels, ...remote.completedLevels]))
        : local.completedLevels,
      optimalLevels: Array.isArray(remote.optimalLevels)
        ? Array.from(new Set([...local.optimalLevels, ...remote.optimalLevels]))
        : local.optimalLevels,
      crystalsTotal:
        typeof remote.crystalsTotal === 'number'
          ? Math.max(remote.crystalsTotal, local.crystalsTotal)
          : local.crystalsTotal,
      savedCodeByLevel: {
        ...(remote.savedCodeByLevel ?? {}),
        ...local.savedCodeByLevel,
      },
    };
    writeLocalProgress(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function loadLeaderboardFromApiOrLocal(
  progress: UserProgress
): Promise<{ source: 'fastapi' | 'local'; entries: LeaderboardEntry[] }> {
  const playerLevel = calculatePlayerLevel(progress.xp);
  const currentRank = getCurrentRank(playerLevel, progress.completedLevels.length);

  const currentUserEntry: LeaderboardEntry = {
    id: 'current-user',
    playerName: progress.playerName,
    avatarId: progress.avatarId,
    xp: progress.xp,
    completedCount: progress.completedLevels.length,
    optimalCount: progress.optimalLevels.length,
    rankTitle: currentRank.title,
    isCurrentUser: true,
  };

  try {
    const res = await fetchWithTimeout(`${API_CONFIG.baseUrl}/leaderboard`);
    if (res.ok) {
      const remoteList = (await res.json()) as LeaderboardEntry[];
      if (Array.isArray(remoteList) && remoteList.length > 0) {
        const hasPlayer = remoteList.some(
          (item) => item.playerName === progress.playerName
        );
        const list = hasPlayer
          ? remoteList.map((item) => ({
              ...item,
              isCurrentUser: item.playerName === progress.playerName,
            }))
          : [...remoteList, currentUserEntry];
        list.sort((a, b) => b.xp - a.xp || b.optimalCount - a.optimalCount);
        return { source: 'fastapi', entries: list };
      }
    }
  } catch {
    // Fallback to local merged leaderboard
  }

  const combined: LeaderboardEntry[] = [
    ...SEED_LEADERBOARD.filter((e) => e.playerName !== progress.playerName),
    currentUserEntry,
  ].sort((a, b) => b.xp - a.xp || b.optimalCount - a.optimalCount);

  return { source: 'local', entries: combined };
}

export function resetAllLocalProgress(): UserProgress {
  const fresh = { ...DEFAULT_PROGRESS };
  writeLocalProgress(fresh);
  return fresh;
}
