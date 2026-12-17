import type {
  ParseError,
  ParseResult,
  ProgramNode,
  RobotCommandType,
  SensorCondition,
} from '../types/game';

const MAX_REPEAT_COUNT = 25;
const MAX_BLOCK_DEPTH = 4;

const RESERVED_NAMES = new Set([
  'robot',
  'repeat',
  'for',
  'in',
  'range',
  'if',
  'else',
  'not',
]);

function getIndent(line: string): number {
  const match = line.match(/^(\s*)/);
  if (!match) return 0;
  return match[1].replace(/\t/g, '  ').length;
}

function evaluateIntExpression(
  expr: string,
  variables: Record<string, number>,
  lineNum: number
): { ok: true; value: number } | { ok: false; message: string; suggestion: string } {
  const cleaned = expr.trim();
  if (!cleaned) {
    return {
      ok: false,
      message: 'Ожидалось число или имя переменной.',
      suggestion: 'Укажите число или переменную, например: steps = 3.',
    };
  }

  const tokenRegex = /\s*([a-zA-Z_]\w*|\d+|[+\-*])\s*/g;
  const tokens: string[] = [];
  let matchedLength = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(cleaned)) !== null) {
    if (match.index !== matchedLength) {
      return {
        ok: false,
        message: `Недопустимое выражение "${cleaned}" в строке ${lineNum}.`,
        suggestion: 'Используйте целые числа, переменные и операции +, -, *.',
      };
    }
    tokens.push(match[1]);
    matchedLength = tokenRegex.lastIndex;
  }

  if (matchedLength !== cleaned.length || tokens.length === 0) {
    return {
      ok: false,
      message: `Не удалось разобрать значение "${cleaned}".`,
      suggestion: 'Используйте целые числа или простые выражения (steps = 3).',
    };
  }

  const resolveOperand = (
    tok: string
  ): { ok: true; num: number } | { ok: false; message: string; suggestion: string } => {
    if (/^\d+$/.test(tok)) {
      return { ok: true, num: Number.parseInt(tok, 10) };
    }
    if (/^[a-zA-Z_]\w*$/.test(tok)) {
      if (tok in variables) {
        return { ok: true, num: variables[tok] };
      }
      return {
        ok: false,
        message: `Переменная "${tok}" ещё не создана.`,
        suggestion: `Объявите переменную выше этой строки, например: ${tok} = 3.`,
      };
    }
    return {
      ok: false,
      message: `Неожиданный элемент "${tok}".`,
      suggestion: 'Используйте целые числа или имена переменных.',
    };
  };

  if (tokens.length % 2 === 0) {
    return {
      ok: false,
      message: `Неполное выражение "${cleaned}".`,
      suggestion: 'Проверьте знаки операций (+, -, *) в строке.',
    };
  }

  const values: number[] = [];
  const ops: string[] = [];

  const firstVal = resolveOperand(tokens[0]);
  if (!firstVal.ok) return firstVal;
  values.push(firstVal.num);

  for (let idx = 1; idx < tokens.length; idx += 2) {
    const op = tokens[idx];
    const rhsTok = tokens[idx + 1];
    if (op !== '+' && op !== '-' && op !== '*') {
      return {
        ok: false,
        message: `Неподдерживаемая операция "${op}".`,
        suggestion: 'Поддерживаются только +, - и *.',
      };
    }
    const rhs = resolveOperand(rhsTok);
    if (!rhs.ok) return rhs;

    if (op === '*') {
      const lhs = values.pop()!;
      values.push(lhs * rhs.num);
    } else {
      ops.push(op);
      values.push(rhs.num);
    }
  }

  let total = values[0];
  for (let idx = 0; idx < ops.length; idx += 1) {
    if (ops[idx] === '+') {
      total += values[idx + 1];
    } else {
      total -= values[idx + 1];
    }
  }

  return { ok: true, value: total };
}

function parseCondition(
  rawCondition: string
):
  | { ok: true; condition: SensorCondition }
  | { ok: false; message: string; suggestion: string } {
  const norm = rawCondition.trim().replace(/\s+/g, ' ');
  if (norm === 'robot.front_clear()') {
    return { ok: true, condition: 'front_clear' };
  }
  if (norm === 'not robot.front_clear()') {
    return { ok: true, condition: 'not_front_clear' };
  }
  if (norm === 'robot.on_crystal()') {
    return { ok: true, condition: 'on_crystal' };
  }
  if (norm === 'not robot.on_crystal()') {
    return { ok: true, condition: 'not_on_crystal' };
  }

  return {
    ok: false,
    message: `Неизвестное условие "${norm}".`,
    suggestion:
      'Доступно: robot.front_clear(), not robot.front_clear(), robot.on_crystal().',
  };
}

function parseRobotCommand(
  trimmed: string,
  lineNum: number,
  variables: Record<string, number>
):
  | { ok: true; commands: RobotCommandType[] }
  | { ok: false; message: string; suggestion: string } {
  if (trimmed === 'robot.move()') {
    return { ok: true, commands: ['move'] };
  }
  if (trimmed === 'robot.turn_right()') {
    return { ok: true, commands: ['turn_right'] };
  }
  if (trimmed === 'robot.turn_left()') {
    return { ok: true, commands: ['turn_left'] };
  }
  if (trimmed === 'robot.collect()') {
    return { ok: true, commands: ['collect'] };
  }

  const moveWithArg = trimmed.match(/^robot\.move\(\s*(.+)\s*\)$/);
  if (moveWithArg) {
    const evaluated = evaluateIntExpression(moveWithArg[1], variables, lineNum);
    if (!evaluated.ok) return evaluated;
    if (evaluated.value < 1 || evaluated.value > MAX_REPEAT_COUNT) {
      return {
        ok: false,
        message: `Количество шагов в robot.move(${moveWithArg[1]}) должно быть от 1 до ${MAX_REPEAT_COUNT}.`,
        suggestion: 'Укажите положительное число от 1 до 25.',
      };
    }
    return {
      ok: true,
      commands: Array.from({ length: evaluated.value }, () => 'move' as const),
    };
  }

  if (trimmed.startsWith('robot.')) {
    const withoutPrefix = trimmed.slice('robot.'.length);
    if (!withoutPrefix.includes('(') || !withoutPrefix.endsWith(')')) {
      return {
        ok: false,
        message: `В команде "${trimmed}" пропущены скобки ().`,
        suggestion: `Добавьте скобки в конце: ${trimmed.replace(/\(?\)?$/, '()')}`,
      };
    }

    return {
      ok: false,
      message: `Неизвестная команда "${trimmed}".`,
      suggestion:
        'Доступно: robot.move(), robot.move(steps), robot.turn_right(), robot.turn_left(), robot.collect().',
    };
  }

  if (
    trimmed === 'move()' ||
    trimmed === 'turn_right()' ||
    trimmed === 'turn_left()' ||
    trimmed === 'collect()'
  ) {
    return {
      ok: false,
      message: `Команда "${trimmed}" написана без robot.`,
      suggestion: `Напишите robot.${trimmed} в строке ${lineNum}.`,
    };
  }

  return {
    ok: false,
    message: `Неизвестная строка "${trimmed}".`,
    suggestion:
      'Используйте переменные (steps = 3), команды robot.move(), циклы repeat(N): или условия if robot.front_clear():.',
  };
}

interface NonEmptyLine {
  lineNum: number;
  indent: number;
  trimmed: string;
}

function parseBlock(
  lines: NonEmptyLine[],
  startIdx: number,
  expectedIndent: number,
  variables: Record<string, number>,
  depth: number
):
  | { ok: true; nodes: ProgramNode[]; nextIdx: number }
  | { ok: false; error: ParseError } {
  if (depth > MAX_BLOCK_DEPTH) {
    return {
      ok: false,
      error: {
        line: lines[startIdx]?.lineNum ?? 1,
        message: 'Слишком глубокая вложенность блоков.',
        suggestion: 'Упростите структуру циклов и условий.',
      },
    };
  }

  const nodes: ProgramNode[] = [];
  let i = startIdx;

  while (i < lines.length) {
    const item = lines[i];

    if (item.indent < expectedIndent) {
      break;
    }

    if (item.indent > expectedIndent) {
      return {
        ok: false,
        error: {
          line: item.lineNum,
          message: `Неожиданный отступ перед "${item.trimmed}".`,
          suggestion: 'Выровняйте отступы внутри блока или уберите лишние пробелы.',
        },
      };
    }

    const trimmed = item.trimmed;

    if (trimmed === 'else:' || trimmed.startsWith('else')) {
      return {
        ok: false,
        error: {
          line: item.lineNum,
          message: 'Блок else: должен идти сразу после if.',
          suggestion: 'Убедитесь, что перед else: есть блок if с таким же отступом.',
        },
      };
    }

    // Variable assignment
    const assignMatch = trimmed.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && !trimmed.startsWith('robot.')) {
      if (depth > 0) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: 'Переменные объявляются на верхнем уровне без отступа.',
            suggestion: `Вынесите "${trimmed}" выше цикла или условия.`,
          },
        };
      }

      const varName = assignMatch[1];
      if (RESERVED_NAMES.has(varName)) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: `Имя "${varName}" зарезервировано системой.`,
            suggestion: 'Используйте другое имя, например: steps = 3 или dist = 4.',
          },
        };
      }

      const evaluated = evaluateIntExpression(assignMatch[2], variables, item.lineNum);
      if (!evaluated.ok) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: evaluated.message,
            suggestion: evaluated.suggestion,
          },
        };
      }

      variables[varName] = evaluated.value;
      i += 1;
      continue;
    }

    // If conditional: if <cond>: ... optional else:
    if (trimmed.startsWith('if ') || trimmed === 'if') {
      const ifMatch = trimmed.match(/^if\s+(.+?)\s*:$/);
      if (!ifMatch) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: `Неверный синтаксис условия "${trimmed}".`,
            suggestion: 'Пример: if robot.front_clear(): с двоеточием в конце.',
          },
        };
      }

      const condParsed = parseCondition(ifMatch[1]);
      if (!condParsed.ok) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: condParsed.message,
            suggestion: condParsed.suggestion,
          },
        };
      }

      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= item.indent) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: 'Тело условия if пустое.',
            suggestion: 'Добавьте команду на следующей строке с отступом 2 пробела.',
          },
        };
      }

      const thenRes = parseBlock(lines, i + 1, nextLine.indent, variables, depth + 1);
      if (!thenRes.ok) return thenRes;

      let nextIdx = thenRes.nextIdx;
      let elseBody: ProgramNode[] = [];

      if (
        nextIdx < lines.length &&
        lines[nextIdx].indent === item.indent &&
        lines[nextIdx].trimmed.startsWith('else')
      ) {
        const elseLine = lines[nextIdx];
        if (!/^else\s*:$/.test(elseLine.trimmed)) {
          return {
            ok: false,
            error: {
              line: elseLine.lineNum,
              message: `Ожидалось "else:" в строке ${elseLine.lineNum}.`,
              suggestion: 'Напишите else: с двоеточием.',
            },
          };
        }

        const elseNext = lines[nextIdx + 1];
        if (!elseNext || elseNext.indent <= item.indent) {
          return {
            ok: false,
            error: {
              line: elseLine.lineNum,
              message: 'Тело else: пустое.',
              suggestion: 'Добавьте команду с отступом после else:.',
            },
          };
        }

        const elseRes = parseBlock(
          lines,
          nextIdx + 1,
          elseNext.indent,
          variables,
          depth + 1
        );
        if (!elseRes.ok) return elseRes;
        elseBody = elseRes.nodes;
        nextIdx = elseRes.nextIdx;
      }

      nodes.push({
        kind: 'if',
        condition: condParsed.condition,
        sourceLine: item.lineNum,
        thenBody: thenRes.nodes,
        elseBody,
        variablesSnapshot: { ...variables },
      });

      i = nextIdx;
      continue;
    }

    // Loop block: repeat(N): or for i in range(N):
    if (trimmed.startsWith('repeat') || trimmed.startsWith('for ')) {
      let countArg: string | null = null;
      const repeatMatch = trimmed.match(/^repeat\(\s*(.+?)\s*\)\s*:$/);
      const forMatch = trimmed.match(
        /^for\s+[a-zA-Z_]\w*\s+in\s+range\(\s*(.+?)\s*\)\s*:$/
      );

      if (repeatMatch) {
        countArg = repeatMatch[1];
      } else if (forMatch) {
        countArg = forMatch[1];
      } else {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: `Неверный синтаксис цикла "${trimmed}".`,
            suggestion: 'Используйте repeat(3): или repeat(steps): с двоеточием.',
          },
        };
      }

      const evaluatedCount = evaluateIntExpression(countArg, variables, item.lineNum);
      if (!evaluatedCount.ok) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: evaluatedCount.message,
            suggestion: evaluatedCount.suggestion,
          },
        };
      }

      const repeatCount = evaluatedCount.value;
      if (repeatCount < 1 || repeatCount > MAX_REPEAT_COUNT) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: `Число повторов (${repeatCount}) должно быть от 1 до ${MAX_REPEAT_COUNT}.`,
            suggestion: 'Укажите значение от 1 до 25.',
          },
        };
      }

      const nextLine = lines[i + 1];
      if (!nextLine || nextLine.indent <= item.indent) {
        return {
          ok: false,
          error: {
            line: item.lineNum,
            message: 'Тело цикла пустое.',
            suggestion: 'Добавьте команду с отступом 2 пробела после строки цикла.',
          },
        };
      }

      const bodyRes = parseBlock(lines, i + 1, nextLine.indent, variables, depth + 1);
      if (!bodyRes.ok) return bodyRes;

      nodes.push({
        kind: 'repeat',
        count: repeatCount,
        sourceLine: item.lineNum,
        body: bodyRes.nodes,
        variablesSnapshot: { ...variables },
      });

      i = bodyRes.nextIdx;
      continue;
    }

    // Robot command
    const parsedCmd = parseRobotCommand(trimmed, item.lineNum, variables);
    if (!parsedCmd.ok) {
      return {
        ok: false,
        error: {
          line: item.lineNum,
          message: parsedCmd.message,
          suggestion: parsedCmd.suggestion,
        },
      };
    }

    for (const cmdType of parsedCmd.commands) {
      nodes.push({
        kind: 'command',
        type: cmdType,
        sourceLine: item.lineNum,
        variablesSnapshot: { ...variables },
      });
    }

    i += 1;
  }

  return { ok: true, nodes, nextIdx: i };
}

function hasExecutableNode(nodes: ProgramNode[]): boolean {
  for (const node of nodes) {
    if (node.kind === 'command') return true;
    if (node.kind === 'repeat' && hasExecutableNode(node.body)) return true;
    if (
      node.kind === 'if' &&
      (hasExecutableNode(node.thenBody) || hasExecutableNode(node.elseBody))
    ) {
      return true;
    }
  }
  return false;
}

export function parseProgram(source: string): ParseResult {
  const rawLines = source.split(/\r?\n/);
  const lines: NonEmptyLine[] = [];

  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const raw = rawLines[idx];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    lines.push({
      lineNum: idx + 1,
      indent: getIndent(raw),
      trimmed,
    });
  }

  if (lines.length === 0) {
    return {
      ok: false,
      error: {
        line: 1,
        message: 'Программа не содержит ни одной команды.',
        suggestion: 'Напишите команду, например: robot.move() или steps = 3.',
      },
    };
  }

  if (lines[0].indent > 0) {
    return {
      ok: false,
      error: {
        line: lines[0].lineNum,
        message: `Лишний отступ в первой строке "${lines[0].trimmed}".`,
        suggestion: 'Начинайте первую строку без пробелов слева.',
      },
    };
  }

  const variables: Record<string, number> = {};
  const parsed = parseBlock(lines, 0, 0, variables, 0);
  if (!parsed.ok) {
    return parsed;
  }

  if (!hasExecutableNode(parsed.nodes)) {
    return {
      ok: false,
      error: {
        line: 1,
        message: 'Добавьте хотя бы одну команду для робота.',
        suggestion: 'Например: robot.move(steps) или robot.collect().',
      },
    };
  }

  return { ok: true, nodes: parsed.nodes, variables };
}

export function countCodeLines(source: string): number {
  return source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#')).length;
}
