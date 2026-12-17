export type CommandCategory =
  | 'motion'
  | 'variables'
  | 'loops'
  | 'conditions'
  | 'arena';

export interface CommandDocItem {
  id: string;
  category: CommandCategory;
  categoryLabel: string;
  syntax: string;
  summary: string;
  example: string;
}

export const COMMAND_DOCS: CommandDocItem[] = [
  {
    id: 'move',
    category: 'motion',
    categoryLabel: 'Движение',
    syntax: 'robot.move()',
    summary: 'Перемещает робота на 1 клетку вперёд по текущему направлению.',
    example: 'robot.move()',
  },
  {
    id: 'move-n',
    category: 'motion',
    categoryLabel: 'Движение',
    syntax: 'robot.move(steps)',
    summary: 'Делает сразу несколько шагов вперёд (от 1 до 25). Принимает число или переменную.',
    example: 'steps = 3\nrobot.move(steps)',
  },
  {
    id: 'turn-right',
    category: 'motion',
    categoryLabel: 'Движение',
    syntax: 'robot.turn_right()',
    summary: 'Поворачивает робота на 90° по часовой стрелке без сдвига с клетки.',
    example: 'robot.turn_right()',
  },
  {
    id: 'turn-left',
    category: 'motion',
    categoryLabel: 'Движение',
    syntax: 'robot.turn_left()',
    summary: 'Поворачивает робота на 90° против часовой стрелки на месте.',
    example: 'robot.turn_left()',
  },
  {
    id: 'collect',
    category: 'motion',
    categoryLabel: 'Движение',
    syntax: 'robot.collect()',
    summary: 'Собирает кристалл под роботом. Вызывайте только на клетке с кристаллом.',
    example: 'robot.move()\nrobot.collect()',
  },
  {
    id: 'var-assign',
    category: 'variables',
    categoryLabel: 'Переменные',
    syntax: 'steps = 3',
    summary: 'Сохраняет целое число в память. Значение видно в строке «Память» над кодом.',
    example: 'steps = 4\nrobot.move(steps)',
  },
  {
    id: 'var-math',
    category: 'variables',
    categoryLabel: 'Переменные',
    syntax: 'span = steps + 1',
    summary: 'Поддерживает вычисления +, - и * с числами и другими переменными.',
    example: 'w = 3\nh = w * 2 - 1\nrobot.move(h)',
  },
  {
    id: 'loop-repeat',
    category: 'loops',
    categoryLabel: 'Циклы',
    syntax: 'repeat(N):',
    summary: 'Повторяет команды с отступом в 2 пробела N раз. Можно передать переменную.',
    example: 'repeat(3):\n  robot.move()\n  robot.collect()',
  },
  {
    id: 'loop-for',
    category: 'loops',
    categoryLabel: 'Циклы',
    syntax: 'for i in range(N):',
    summary: 'Классический цикл Python. Работает аналогично repeat(N):.',
    example: 'for i in range(4):\n  robot.move()',
  },
  {
    id: 'if-front',
    category: 'conditions',
    categoryLabel: 'Условия',
    syntax: 'if robot.front_clear():',
    summary: 'Выполняет вложенный блок, только если впереди нет стены или края поля.',
    example: 'if robot.front_clear():\n  robot.move()',
  },
  {
    id: 'if-not-front',
    category: 'conditions',
    categoryLabel: 'Условия',
    syntax: 'if not robot.front_clear():',
    summary: 'Срабатывает, когда путь впереди преграждён стеной или границей арены.',
    example: 'if not robot.front_clear():\n  robot.turn_right()',
  },
  {
    id: 'if-crystal',
    category: 'conditions',
    categoryLabel: 'Условия',
    syntax: 'if robot.on_crystal():',
    summary: 'Проверяет, находится ли под роботом несобранный кристалл.',
    example: 'if robot.on_crystal():\n  robot.collect()',
  },
  {
    id: 'if-else',
    category: 'conditions',
    categoryLabel: 'Условия',
    syntax: 'else:',
    summary: 'Выполняется, если условие if выше не сработало. Пишется с тем же отступом, что и if.',
    example: 'if robot.front_clear():\n  robot.move()\nelse:\n  robot.turn_right()',
  },
  {
    id: 'portal-tile',
    category: 'arena',
    categoryLabel: 'Арена',
    syntax: 'Портал (P)',
    summary: 'Когда робот шагает на клетку портала P, он мгновенно переносится на парную точку.',
    example: 'robot.move(2)',
  },
  {
    id: 'comments',
    category: 'arena',
    categoryLabel: 'Арена',
    syntax: '# комментарий',
    summary: 'Строки с # игнорируются и не учитываются в счётчике оптимальных строк. Запуск: Ctrl + Enter.',
    example: '# Идём вперёд\nrobot.move()',
  },
];
