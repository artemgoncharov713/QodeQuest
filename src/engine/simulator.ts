import type {
  Direction,
  GridPosition,
  LevelDefinition,
  ProgramNode,
  SensorCondition,
  SimulationResult,
  SimulationStep,
} from '../types/game';

const MAX_RUNTIME_STEPS = 200;
const DIRECTIONS: Direction[] = ['up', 'right', 'down', 'left'];

const DIRECTION_DELTA: Record<Direction, GridPosition> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export function posKey(pos: GridPosition): string {
  return `${pos.x},${pos.y}`;
}

export function turnRight(dir: Direction): Direction {
  const idx = DIRECTIONS.indexOf(dir);
  return DIRECTIONS[(idx + 1) % DIRECTIONS.length];
}

export function turnLeft(dir: Direction): Direction {
  const idx = DIRECTIONS.indexOf(dir);
  return DIRECTIONS[(idx + 3) % DIRECTIONS.length];
}

function resolvePortalDestination(
  level: LevelDefinition,
  pos: GridPosition
): GridPosition | null {
  if (!level.portals || level.portals.length === 0) return null;
  for (const portal of level.portals) {
    if (portal.a.x === pos.x && portal.a.y === pos.y) {
      return { ...portal.b };
    }
    if (portal.b.x === pos.x && portal.b.y === pos.y) {
      return { ...portal.a };
    }
  }
  return null;
}

export function simulateProgram(
  level: LevelDefinition,
  nodes: ProgramNode[]
): SimulationResult {
  const wallSet = new Set(level.walls.map(posKey));
  const crystalSet = new Set(level.crystals.map(posKey));
  const collectedSet = new Set<string>();

  let position: GridPosition = { ...level.start };
  let direction: Direction = level.startDirection;
  let lastLine = 1;

  const steps: SimulationStep[] = [];
  let fatalFailure: SimulationResult['failure'] | undefined;

  const isFrontClear = (): boolean => {
    const delta = DIRECTION_DELTA[direction];
    const next = { x: position.x + delta.x, y: position.y + delta.y };
    if (
      next.x < 0 ||
      next.y < 0 ||
      next.x >= level.gridSize ||
      next.y >= level.gridSize
    ) {
      return false;
    }
    return !wallSet.has(posKey(next));
  };

  const evaluateCondition = (cond: SensorCondition): boolean => {
    const key = posKey(position);
    const standingOnUncollected = crystalSet.has(key) && !collectedSet.has(key);
    switch (cond) {
      case 'front_clear':
        return isFrontClear();
      case 'not_front_clear':
        return !isFrontClear();
      case 'on_crystal':
        return standingOnUncollected;
      case 'not_on_crystal':
        return !standingOnUncollected;
    }
  };

  const executeNodes = (block: ProgramNode[]) => {
    for (const node of block) {
      if (fatalFailure) return;

      if (node.kind === 'repeat') {
        for (let r = 0; r < node.count; r += 1) {
          executeNodes(node.body);
          if (fatalFailure) return;
        }
        continue;
      }

      if (node.kind === 'if') {
        const branch = evaluateCondition(node.condition)
          ? node.thenBody
          : node.elseBody;
        executeNodes(branch);
        continue;
      }

      // Command node
      lastLine = node.sourceLine;

      if (steps.length >= MAX_RUNTIME_STEPS) {
        fatalFailure = {
          line: node.sourceLine,
          message: `Превышен лимит в ${MAX_RUNTIME_STEPS} шагов.`,
          suggestion: 'Сократите число повторений в цикле.',
        };
        return;
      }

      if (node.type === 'turn_right') {
        direction = turnRight(direction);
        steps.push({
          stepIndex: steps.length,
          sourceLine: node.sourceLine,
          command: node.type,
          position: { ...position },
          direction,
          collectedKeys: Array.from(collectedSet),
          variablesSnapshot: node.variablesSnapshot,
        });
        continue;
      }

      if (node.type === 'turn_left') {
        direction = turnLeft(direction);
        steps.push({
          stepIndex: steps.length,
          sourceLine: node.sourceLine,
          command: node.type,
          position: { ...position },
          direction,
          collectedKeys: Array.from(collectedSet),
          variablesSnapshot: node.variablesSnapshot,
        });
        continue;
      }

      if (node.type === 'move') {
        const delta = DIRECTION_DELTA[direction];
        const nextPos: GridPosition = {
          x: position.x + delta.x,
          y: position.y + delta.y,
        };

        if (
          nextPos.x < 0 ||
          nextPos.y < 0 ||
          nextPos.x >= level.gridSize ||
          nextPos.y >= level.gridSize
        ) {
          const failure = {
            line: node.sourceLine,
            message: `Выход за границы поля из (${position.x}, ${position.y}).`,
            suggestion:
              'Перед краем поверните робота или используйте if robot.front_clear():.',
          };
          steps.push({
            stepIndex: steps.length,
            sourceLine: node.sourceLine,
            command: node.type,
            position: { ...position },
            direction,
            collectedKeys: Array.from(collectedSet),
            variablesSnapshot: node.variablesSnapshot,
            error: failure,
          });
          fatalFailure = failure;
          return;
        }

        if (wallSet.has(posKey(nextPos))) {
          const failure = {
            line: node.sourceLine,
            message: `Столкновение со стеной в (${nextPos.x}, ${nextPos.y}).`,
            suggestion:
              'Проверьте преграду с помощью if robot.front_clear(): или поверните раньше.',
          };
          steps.push({
            stepIndex: steps.length,
            sourceLine: node.sourceLine,
            command: node.type,
            position: { ...position },
            direction,
            collectedKeys: Array.from(collectedSet),
            variablesSnapshot: node.variablesSnapshot,
            error: failure,
          });
          fatalFailure = failure;
          return;
        }

        const warpedTo = resolvePortalDestination(level, nextPos);
        position = warpedTo ?? nextPos;
        steps.push({
          stepIndex: steps.length,
          sourceLine: node.sourceLine,
          command: node.type,
          position: { ...position },
          direction,
          collectedKeys: Array.from(collectedSet),
          variablesSnapshot: node.variablesSnapshot,
          teleported: Boolean(warpedTo),
        });
        continue;
      }

      if (node.type === 'collect') {
        const currentKey = posKey(position);
        if (!crystalSet.has(currentKey)) {
          const failure = {
            line: node.sourceLine,
            message: `На клетке (${position.x}, ${position.y}) нет кристалла.`,
            suggestion:
              'Вызывайте robot.collect() только на кристалле или проверяйте if robot.on_crystal():.',
          };
          steps.push({
            stepIndex: steps.length,
            sourceLine: node.sourceLine,
            command: node.type,
            position: { ...position },
            direction,
            collectedKeys: Array.from(collectedSet),
            variablesSnapshot: node.variablesSnapshot,
            error: failure,
          });
          fatalFailure = failure;
          return;
        }

        if (collectedSet.has(currentKey)) {
          const failure = {
            line: node.sourceLine,
            message: `Кристалл в (${position.x}, ${position.y}) уже собран.`,
            suggestion: 'Уберите лишний вызов robot.collect().',
          };
          steps.push({
            stepIndex: steps.length,
            sourceLine: node.sourceLine,
            command: node.type,
            position: { ...position },
            direction,
            collectedKeys: Array.from(collectedSet),
            variablesSnapshot: node.variablesSnapshot,
            error: failure,
          });
          fatalFailure = failure;
          return;
        }

        collectedSet.add(currentKey);
        steps.push({
          stepIndex: steps.length,
          sourceLine: node.sourceLine,
          command: node.type,
          position: { ...position },
          direction,
          collectedKeys: Array.from(collectedSet),
          variablesSnapshot: node.variablesSnapshot,
        });
      }
    }
  };

  executeNodes(nodes);

  if (fatalFailure) {
    return {
      steps,
      success: false,
      crystalsCollected: collectedSet.size,
      totalCrystals: crystalSet.size,
      failure: fatalFailure,
    };
  }

  const allCollected = collectedSet.size === crystalSet.size;
  if (!allCollected) {
    return {
      steps,
      success: false,
      crystalsCollected: collectedSet.size,
      totalCrystals: crystalSet.size,
      failure: {
        line: lastLine,
        message: `Собрано кристаллов: ${collectedSet.size} из ${crystalSet.size}.`,
        suggestion: 'Соберите оставшиеся кристаллы на арене.',
      },
    };
  }

  return {
    steps,
    success: true,
    crystalsCollected: collectedSet.size,
    totalCrystals: crystalSet.size,
  };
}

export function computeNextHint(
  level: LevelDefinition,
  currentPos: GridPosition,
  currentDir: Direction,
  collectedKeys: string[]
): string {
  const collectedSet = new Set(collectedKeys);
  const remaining = level.crystals.filter((c) => !collectedSet.has(posKey(c)));

  if (remaining.length === 0) {
    return 'Все кристаллы уже собраны.';
  }

  if (remaining.some((c) => c.x === currentPos.x && c.y === currentPos.y)) {
    return 'Вы на кристалле — вызовите robot.collect().';
  }

  const wallSet = new Set(level.walls.map(posKey));
  const targetSet = new Set(remaining.map(posKey));

  interface BfsNode {
    pos: GridPosition;
    dir: Direction;
    firstCommand: string | null;
    stepsCount: number;
  }

  const queue: BfsNode[] = [
    { pos: currentPos, dir: currentDir, firstCommand: null, stepsCount: 0 },
  ];
  const visited = new Set<string>([`${currentPos.x},${currentPos.y},${currentDir}`]);

  while (queue.length > 0) {
    const node = queue.shift()!;

    if (targetSet.has(posKey(node.pos))) {
      return `До кристалла в (${node.pos.x}, ${node.pos.y}) — ${node.stepsCount} шаг(ов). Первый шаг: ${node.firstCommand}.`;
    }

    const delta = DIRECTION_DELTA[node.dir];
    const stepPos = { x: node.pos.x + delta.x, y: node.pos.y + delta.y };
    if (
      stepPos.x >= 0 &&
      stepPos.y >= 0 &&
      stepPos.x < level.gridSize &&
      stepPos.y < level.gridSize &&
      !wallSet.has(posKey(stepPos))
    ) {
      const landed = resolvePortalDestination(level, stepPos) ?? stepPos;
      const stateKey = `${landed.x},${landed.y},${node.dir}`;
      if (!visited.has(stateKey)) {
        visited.add(stateKey);
        queue.push({
          pos: landed,
          dir: node.dir,
          firstCommand: node.firstCommand ?? 'robot.move()',
          stepsCount: node.stepsCount + 1,
        });
      }
    }

    const rightDir = turnRight(node.dir);
    const rightKey = `${node.pos.x},${node.pos.y},${rightDir}`;
    if (!visited.has(rightKey)) {
      visited.add(rightKey);
      queue.push({
        pos: node.pos,
        dir: rightDir,
        firstCommand: node.firstCommand ?? 'robot.turn_right()',
        stepsCount: node.stepsCount + 1,
      });
    }

    const leftDir = turnLeft(node.dir);
    const leftKey = `${node.pos.x},${node.pos.y},${leftDir}`;
    if (!visited.has(leftKey)) {
      visited.add(leftKey);
      queue.push({
        pos: node.pos,
        dir: leftDir,
        firstCommand: node.firstCommand ?? 'robot.turn_left()',
        stepsCount: node.stepsCount + 1,
      });
    }
  }

  return level.hint;
}

export interface GhostStep {
  position: GridPosition;
  direction: Direction;
  command: 'move' | 'turn_right' | 'turn_left' | 'collect';
  collectedCount: number;
  teleported?: boolean;
}

export function computeOptimalGhostRun(level: LevelDefinition): GhostStep[] {
  const n = level.gridSize;
  const crystals = level.crystals;
  const cCount = crystals.length;
  if (cCount === 0) return [];

  const wallSet = new Set(level.walls.map(posKey));
  const crystalIndexAt = new Map<string, number>();
  crystals.forEach((c, idx) => crystalIndexAt.set(posKey(c), idx));

  // Exact bitmask BFS when crystal count <= 8 (fast: max 49*4*256 = 50,176 states)
  if (cCount <= 8) {
    const maskCount = 1 << cCount;
    const goalMask = maskCount - 1;
    const totalStates = n * n * 4 * maskCount;

    const parent = new Int32Array(totalStates).fill(-1);
    const action = new Int8Array(totalStates).fill(-1);
    const visited = new Uint8Array(totalStates);

    const encode = (x: number, y: number, d: number, m: number) =>
      (((y * n + x) * 4 + d) << cCount) | m;

    const startDirIdx = DIRECTIONS.indexOf(level.startDirection);
    const startState = encode(level.start.x, level.start.y, startDirIdx, 0);

    const queue = new Int32Array(totalStates);
    let head = 0;
    let tail = 0;
    queue[tail++] = startState;
    visited[startState] = 1;

    let goalState = -1;

    while (head < tail) {
      const s = queue[head++];
      const mask = s & goalMask;
      if (mask === goalMask) {
        goalState = s;
        break;
      }

      const rest = s >> cCount;
      const d = rest & 3;
      const cellIdx = rest >> 2;
      const x = cellIdx % n;
      const y = Math.floor(cellIdx / n);

      // Action 3: collect (prioritize if on an uncollected crystal)
      const cIdx = crystalIndexAt.get(`${x},${y}`);
      if (cIdx !== undefined && (mask & (1 << cIdx)) === 0) {
        const nextS = encode(x, y, d, mask | (1 << cIdx));
        if (!visited[nextS]) {
          visited[nextS] = 1;
          parent[nextS] = s;
          action[nextS] = 3;
          queue[tail++] = nextS;
        }
      }

      // Action 0: move
      const delta = DIRECTION_DELTA[DIRECTIONS[d]];
      const nx = x + delta.x;
      const ny = y + delta.y;
      if (nx >= 0 && ny >= 0 && nx < n && ny < n && !wallSet.has(`${nx},${ny}`)) {
        const warped = resolvePortalDestination(level, { x: nx, y: ny });
        const lx = warped ? warped.x : nx;
        const ly = warped ? warped.y : ny;
        const nextS = encode(lx, ly, d, mask);
        if (!visited[nextS]) {
          visited[nextS] = 1;
          parent[nextS] = s;
          action[nextS] = 0;
          queue[tail++] = nextS;
        }
      }

      // Action 1: turn_right
      const rd = (d + 1) % 4;
      const rightS = encode(x, y, rd, mask);
      if (!visited[rightS]) {
        visited[rightS] = 1;
        parent[rightS] = s;
        action[rightS] = 1;
        queue[tail++] = rightS;
      }

      // Action 2: turn_left
      const ld = (d + 3) % 4;
      const leftS = encode(x, y, ld, mask);
      if (!visited[leftS]) {
        visited[leftS] = 1;
        parent[leftS] = s;
        action[leftS] = 2;
        queue[tail++] = leftS;
      }
    }

    if (goalState === -1) return [];

    const reversed: GhostStep[] = [];
    let cur = goalState;
    while (cur !== startState && cur !== -1) {
      const act = action[cur];
      const mask = cur & goalMask;
      const rest = cur >> cCount;
      const d = rest & 3;
      const cellIdx = rest >> 2;
      const x = cellIdx % n;
      const y = Math.floor(cellIdx / n);

      let collectedCount = 0;
      for (let b = 0; b < cCount; b += 1) {
        if ((mask & (1 << b)) !== 0) collectedCount += 1;
      }

      const cmd: GhostStep['command'] =
        act === 0
          ? 'move'
          : act === 1
          ? 'turn_right'
          : act === 2
          ? 'turn_left'
          : 'collect';

      reversed.push({
        position: { x, y },
        direction: DIRECTIONS[d],
        command: cmd,
        collectedCount,
      });
      cur = parent[cur];
    }

    reversed.reverse();
    return reversed;
  }

  // Greedy nearest-crystal BFS fallback for custom maps with > 8 crystals
  const remaining = new Set(crystals.map(posKey));
  let curPos = { ...level.start };
  let curDir = level.startDirection;
  const out: GhostStep[] = [];
  let collectedTotal = 0;

  while (remaining.size > 0 && out.length < MAX_RUNTIME_STEPS) {
    interface GNode {
      pos: GridPosition;
      dir: Direction;
      steps: GhostStep[];
    }
    const q: GNode[] = [{ pos: curPos, dir: curDir, steps: [] }];
    const vis = new Set<string>([`${curPos.x},${curPos.y},${curDir}`]);
    let found: GNode | null = null;

    while (q.length > 0) {
      const node = q.shift()!;
      if (remaining.has(posKey(node.pos))) {
        found = node;
        break;
      }

      const delta = DIRECTION_DELTA[node.dir];
      const np = { x: node.pos.x + delta.x, y: node.pos.y + delta.y };
      if (np.x >= 0 && np.y >= 0 && np.x < n && np.y < n && !wallSet.has(posKey(np))) {
        const landed = resolvePortalDestination(level, np) ?? np;
        const k = `${landed.x},${landed.y},${node.dir}`;
        if (!vis.has(k)) {
          vis.add(k);
          q.push({
            pos: landed,
            dir: node.dir,
            steps: [
              ...node.steps,
              {
                position: landed,
                direction: node.dir,
                command: 'move',
                collectedCount: collectedTotal,
              },
            ],
          });
        }
      }

      for (const turn of ['turn_right', 'turn_left'] as const) {
        const nd = turn === 'turn_right' ? turnRight(node.dir) : turnLeft(node.dir);
        const k = `${node.pos.x},${node.pos.y},${nd}`;
        if (!vis.has(k)) {
          vis.add(k);
          q.push({
            pos: node.pos,
            dir: nd,
            steps: [
              ...node.steps,
              {
                position: node.pos,
                direction: nd,
                command: turn,
                collectedCount: collectedTotal,
              },
            ],
          });
        }
      }
    }

    if (!found) break;
    out.push(...found.steps);
    collectedTotal += 1;
    out.push({
      position: found.pos,
      direction: found.dir,
      command: 'collect',
      collectedCount: collectedTotal,
    });
    remaining.delete(posKey(found.pos));
    curPos = found.pos;
    curDir = found.dir;
  }

  return out;
}

