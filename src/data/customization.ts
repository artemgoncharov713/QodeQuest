import type {
  OperatorAvatarOption,
  RankDefinition,
  RobotAccessory,
  RobotModel,
} from '../types/game';

export const XP_PER_LEVEL = 250;
export const COINS_PER_LEVEL = 40;
export const COINS_OPTIMAL_BONUS = 25;
export const COINS_PER_LEVEL_UP = 50;
export const COINS_TIER_LINK_BONUS = 100;
export const COINS_GHOST_DUEL_BONUS = 30;

export const RANKS: RankDefinition[] = [
  {
    id: 'rank-1',
    order: '01',
    title: 'Стажёр Сектора',
    minLevel: 1,
    minCompletedLevels: 0,
    coinBonus: 0,
    perk: 'Стартовый допуск в Сектор Инициализации и базовые команды.',
  },
  {
    id: 'rank-2',
    order: '02',
    title: 'Оператор Контура',
    minLevel: 2,
    minCompletedLevels: 2,
    coinBonus: 50,
    perk: 'Подтверждённый навык навигации и работы с поворотами.',
  },
  {
    id: 'rank-3',
    order: '03',
    title: 'Инженер Переменных',
    minLevel: 3,
    minCompletedLevels: 5,
    coinBonus: 75,
    perk: 'Мастерство использования переменных и циклов repeat(N):.',
  },
  {
    id: 'rank-4',
    order: '04',
    title: 'Взломщик Периметра',
    minLevel: 5,
    minCompletedLevels: 9,
    coinBonus: 100,
    perk: 'Доступ к защищённым зонам и оптимизация сложных трасс.',
  },
  {
    id: 'rank-5',
    order: '05',
    title: 'Специалист Ядра',
    minLevel: 7,
    minCompletedLevels: 14,
    coinBonus: 125,
    perk: 'Высокая точность маршрутов с минимальным числом строк кода.',
  },
  {
    id: 'rank-6',
    order: '06',
    title: 'Страж Орбиты',
    minLevel: 10,
    minCompletedLevels: 19,
    coinBonus: 150,
    perk: 'Элитный допуск к орбитальному узлу и крипто-матрицам.',
  },
  {
    id: 'rank-7',
    order: '07',
    title: 'Архитектор Нексуса',
    minLevel: 13,
    minCompletedLevels: 24,
    coinBonus: 250,
    perk: 'Высший ранг платформы за полное покорение всех 12 миров.',
  },
];

export function calculatePlayerLevel(xp: number): number {
  return Math.floor(xp / XP_PER_LEVEL) + 1;
}

export function isRankAchieved(
  rank: RankDefinition,
  playerLevel: number,
  completedLevelsCount: number
): boolean {
  return playerLevel >= rank.minLevel && completedLevelsCount >= rank.minCompletedLevels;
}

export function getCurrentRank(
  playerLevel: number,
  completedLevelsCount: number
): RankDefinition {
  const achieved = RANKS.filter((r) =>
    isRankAchieved(r, playerLevel, completedLevelsCount)
  );
  return achieved.length > 0 ? achieved[achieved.length - 1] : RANKS[0];
}

export const OPERATOR_AVATARS: OperatorAvatarOption[] = [
  {
    id: 'cypher',
    label: 'Шифратор',
    primaryHex: '#06B6D4',
    accentHex: '#F59E0B',
  },
  {
    id: 'netrunner',
    label: 'Сетевик',
    primaryHex: '#22D3EE',
    accentHex: '#10B981',
  },
  {
    id: 'architect',
    label: 'Архитектор',
    primaryHex: '#F59E0B',
    accentHex: '#38BDF8',
  },
  {
    id: 'sentinel',
    label: 'Страж',
    primaryHex: '#10B981',
    accentHex: '#22D3EE',
  },
  {
    id: 'phantom',
    label: 'Фантом',
    primaryHex: '#F43F5E',
    accentHex: '#22D3EE',
  },
  {
    id: 'core',
    label: 'Ядро',
    primaryHex: '#EAB308',
    accentHex: '#F43F5E',
  },
];

export const ROBOTS: RobotModel[] = [
  {
    id: 'strider',
    name: 'STRIDER-01',
    role: 'Базовый разведчик',
    requiredLevels: 0,
    primaryColor: '#22D3EE',
    secondaryColor: '#0E7490',
    description: 'Надёжный стартовый дрон для освоения базовых команд и первых миров.',
  },
  {
    id: 'vortex',
    name: 'VORTEX-02',
    role: 'Скоростной курьер',
    requiredLevels: 2,
    primaryColor: '#F59E0B',
    secondaryColor: '#B45309',
    description: 'Маневренная клиновидная модель, открывается после прохождения 2 миссий.',
  },
  {
    id: 'aegis',
    name: 'AEGIS-03',
    role: 'Тяжёлый проходчик',
    requiredLevels: 5,
    primaryColor: '#10B981',
    secondaryColor: '#047857',
    description: 'Усиленный бронированный корпус для прохождения плотных лабиринтов.',
  },
  {
    id: 'spectre',
    name: 'SPECTRE-04',
    role: 'Стелс-аналитик',
    requiredLevels: 9,
    primaryColor: '#38BDF8',
    secondaryColor: '#1D4ED8',
    description: 'Лёгкий орбитальный перехватчик со сдвоенным стабилизатором.',
  },
  {
    id: 'nexus',
    name: 'NEXUS-PRIME',
    role: 'Флагман Цитадели',
    requiredLevels: 14,
    primaryColor: '#FBBF24',
    secondaryColor: '#F43F5E',
    description: 'Элитный золотой дрон высшего допуска для покорителей последних секторов.',
  },
];

export const ACCESSORIES: RobotAccessory[] = [
  {
    id: 'visor-optic',
    name: 'Оптический визор',
    slot: 'visor',
    slotLabel: 'Визор',
    price: 50,
    description: 'Циановый сканер дальнего обзора на переднюю панель.',
    accentHex: '#22D3EE',
  },
  {
    id: 'visor-antenna',
    name: 'Реле-антенна',
    slot: 'visor',
    slotLabel: 'Визор',
    price: 90,
    description: 'Двойная тактическая антенна для связи с орбитальной станцией.',
    accentHex: '#F59E0B',
  },
  {
    id: 'visor-crown',
    name: 'Нейро-корона',
    slot: 'visor',
    slotLabel: 'Визор',
    price: 160,
    description: 'Усиленный командный модуль с тройным лазерным маркером.',
    accentHex: '#F43F5E',
  },
  {
    id: 'core-cyan',
    name: 'Циановый импульс',
    slot: 'core',
    slotLabel: 'Ядро и след',
    price: 60,
    description: 'Яркое крио-ядро и высококонтрастный циановый след на арене.',
    accentHex: '#22D3EE',
  },
  {
    id: 'core-amber',
    name: 'Реактор Солярис',
    slot: 'core',
    slotLabel: 'Ядро и след',
    price: 110,
    description: 'Золотистое ядро питания с янтарной траекторией маршрута.',
    accentHex: '#F59E0B',
  },
  {
    id: 'core-emerald',
    name: 'Матрица Вердант',
    slot: 'core',
    slotLabel: 'Ядро и след',
    price: 140,
    description: 'Изумрудный крипто-реактор, подсвечивающий пройденные клетки.',
    accentHex: '#10B981',
  },
  {
    id: 'wings-fins',
    name: 'Боковые стабилизаторы',
    slot: 'wings',
    slotLabel: 'Корпус',
    price: 75,
    description: 'Аэродинамические боковые пластины для точных поворотов.',
    accentHex: '#38BDF8',
  },
  {
    id: 'wings-shield',
    name: 'Силовые щитки',
    slot: 'wings',
    slotLabel: 'Корпус',
    price: 130,
    description: 'Двойная броня по бокам корпуса для работы в Секторе Брандмауэра.',
    accentHex: '#F59E0B',
  },
  {
    id: 'wings-thrusters',
    name: 'Плазменные крылья',
    slot: 'wings',
    slotLabel: 'Корпус',
    price: 190,
    description: 'Развёрнутые реактивные крылья флагманского класса.',
    accentHex: '#F43F5E',
  },
];

export function isRobotUnlocked(robot: RobotModel, completedLevelsCount: number): boolean {
  return completedLevelsCount >= robot.requiredLevels;
}

export function getRobotById(robotId: string): RobotModel {
  return ROBOTS.find((r) => r.id === robotId) ?? ROBOTS[0];
}

export function getTrailHex(equippedAccessories: string[]): string {
  const equippedCore = ACCESSORIES.find(
    (acc) => acc.slot === 'core' && equippedAccessories.includes(acc.id)
  );
  return equippedCore ? equippedCore.accentHex : '#22D3EE';
}
