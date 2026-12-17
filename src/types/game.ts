export type AppView = 'landing' | 'worlds' | 'builder' | 'docs' | 'dashboard' | 'arena';

export type Direction = 'up' | 'right' | 'down' | 'left';

export type WorldTier = 'Базовый' | 'Контур' | 'Периметр' | 'Ядро';

export type AccessorySlot = 'visor' | 'core' | 'wings';

export interface GridPosition {
  x: number;
  y: number;
}

export interface PortalPair {
  id: string;
  a: GridPosition;
  b: GridPosition;
}

export interface RobotState {
  position: GridPosition;
  direction: Direction;
  collected: number;
}

export interface WorldPreview {
  id: string;
  order: string;
  title: string;
  subtitle: string;
  tier: WorldTier;
  difficulty: string;
  levelsCount: number;
  xpReward: number;
  description: string;
  connectionNote: string;
  commandsLearned: string;
  imageUrl?: string;
  schematicType: 'bridge' | 'highway' | 'cooling' | 'canyon' | 'crypto';
  accentColor: 'cyan' | 'amber' | 'emerald';
}

export interface LevelDefinition {
  id: string;
  worldId: string;
  order: number;
  title: string;
  briefing: string;
  gridSize: number;
  start: GridPosition;
  startDirection: Direction;
  walls: GridPosition[];
  crystals: GridPosition[];
  portals?: PortalPair[];
  parLines: number;
  xpReward: number;
  starterCode: string;
  hint: string;
  isCustom?: boolean;
}

export type RobotCommandType = 'move' | 'turn_right' | 'turn_left' | 'collect';

export type SensorCondition =
  | 'front_clear'
  | 'not_front_clear'
  | 'on_crystal'
  | 'not_on_crystal';

export type ProgramNode =
  | {
      kind: 'command';
      type: RobotCommandType;
      sourceLine: number;
      variablesSnapshot: Record<string, number>;
    }
  | {
      kind: 'repeat';
      count: number;
      sourceLine: number;
      body: ProgramNode[];
      variablesSnapshot: Record<string, number>;
    }
  | {
      kind: 'if';
      condition: SensorCondition;
      sourceLine: number;
      thenBody: ProgramNode[];
      elseBody: ProgramNode[];
      variablesSnapshot: Record<string, number>;
    };

export interface ParsedInstruction {
  type: RobotCommandType;
  sourceLine: number;
  raw: string;
  variablesSnapshot: Record<string, number>;
}

export interface ParseError {
  line: number;
  message: string;
  suggestion: string;
}

export type ParseResult =
  | {
      ok: true;
      nodes: ProgramNode[];
      variables: Record<string, number>;
    }
  | { ok: false; error: ParseError };

export interface SimulationStep {
  stepIndex: number;
  sourceLine: number;
  command: RobotCommandType;
  position: GridPosition;
  direction: Direction;
  collectedKeys: string[];
  variablesSnapshot: Record<string, number>;
  teleported?: boolean;
  error?: {
    line: number;
    message: string;
    suggestion: string;
  };
}

export interface SimulationResult {
  steps: SimulationStep[];
  success: boolean;
  crystalsCollected: number;
  totalCrystals: number;
  failure?: {
    line: number;
    message: string;
    suggestion: string;
  };
}

export interface RobotModel {
  id: 'strider' | 'vortex' | 'aegis' | 'spectre' | 'nexus';
  name: string;
  role: string;
  requiredLevels: number;
  primaryColor: string;
  secondaryColor: string;
  description: string;
}

export interface RobotAccessory {
  id: string;
  name: string;
  slot: AccessorySlot;
  slotLabel: string;
  price: number;
  description: string;
  accentHex: string;
}

export interface OperatorAvatarOption {
  id: string;
  label: string;
  primaryHex: string;
  accentHex: string;
}

export interface RankDefinition {
  id: string;
  order: string;
  title: string;
  minLevel: number;
  minCompletedLevels: number;
  coinBonus: number;
  perk: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  avatarId: string;
  xp: number;
  completedCount: number;
  optimalCount: number;
  rankTitle: string;
  isCurrentUser?: boolean;
}

export interface UserProgress {
  playerName: string;
  avatarId: string;
  xp: number;
  coins: number;
  highestRewardedLevel: number;
  claimedRankIds: string[];
  claimedTierBonuses: WorldTier[];
  selectedRobotId: RobotModel['id'];
  ownedAccessories: string[];
  equippedAccessories: string[];
  completedLevels: string[];
  optimalLevels: string[];
  crystalsTotal: number;
  savedCodeByLevel: Record<string, string>;
}

export interface BackendHealth {
  reachable: boolean;
  mode: 'fastapi' | 'local';
  detail: string;
}
