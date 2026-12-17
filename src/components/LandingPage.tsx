import { ArrowRight, Coins, UserCheck } from 'lucide-react';
import { ROBOTS } from '../data/customization';
import type { RobotModel } from '../types/game';
import { HeroDemoSandbox } from './HeroDemoSandbox';
import { RobotSprite } from './RobotAvatar';

interface LandingPageProps {
  demoTriggerKey: number;
  selectedRobotId: RobotModel['id'];
  equippedAccessories: string[];
  onTriggerDemo: () => void;
  onEnterArena: () => void;
  onOpenWorlds: () => void;
  onOpenBuilder: () => void;
  onOpenDocs: () => void;
  onOpenHangar: () => void;
}

const STEPS = [
  { index: '01', title: 'Переменные, циклы и if' },
  { index: '02', title: '12 миров и телепорты' },
  { index: '03', title: '5 роботов, ранги и рейтинг' },
  { index: '04', title: 'Свой конструктор карт' },
];

export function LandingPage({
  demoTriggerKey,
  selectedRobotId,
  equippedAccessories,
  onTriggerDemo,
  onEnterArena,
  onOpenWorlds,
  onOpenBuilder,
  onOpenDocs,
  onOpenHangar,
}: LandingPageProps) {
  return (
    <main id="top" className="cyber-grid-bg pb-12">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-12 pb-14 lg:pt-16 lg:pb-18">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <h1 className="font-display text-[clamp(2.2rem,4vw,3.4rem)] font-bold leading-[1.08] tracking-tight text-white text-balance">
              Учись коду, управляя роботом
            </h1>

            <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-slate-400 sm:text-lg">
              12 миров, переменные, условия и конструктор уровней без сложного старта.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onEnterArena}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors hover:bg-cyan-300 cursor-pointer"
              >
                <span>Начать игру</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenHangar}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#0D121D] px-5 py-2.5 text-sm font-semibold text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:border-slate-500 hover:text-white cursor-pointer"
              >
                <UserCheck className="h-4 w-4 text-amber-400" />
                <span>Ангар</span>
              </button>

              <button
                type="button"
                onClick={onTriggerDemo}
                className="px-2 py-2 text-xs font-medium text-slate-400 hover:text-cyan-400 cursor-pointer"
              >
                Демо справа
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroDemoSandbox
              autoTriggerKey={demoTriggerKey}
              selectedRobotId={selectedRobotId}
              equippedAccessories={equippedAccessories}
            />
          </div>
        </div>

        <div className="mt-12 grid grid-cols-2 divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#0D121D] md:grid-cols-4 md:divide-x md:divide-y-0">
          {STEPS.map((item) => (
            <div key={item.index} className="px-5 py-4">
              <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
                {item.index}
              </span>
              <p className="mt-1 text-sm font-medium text-slate-200">{item.title}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Robots */}
      <section className="border-t border-slate-800/80 bg-[#090D16] py-14 lg:py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Роботы и Ангар
            </h2>

            <button
              type="button"
              onClick={onOpenHangar}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 hover:bg-amber-400/20 cursor-pointer"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>Открыть Ангар</span>
            </button>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {ROBOTS.map((bot, idx) => (
              <div
                key={bot.id}
                className="flex flex-col items-center rounded-xl border border-slate-800 bg-[#0D121D] p-4 text-center"
              >
                <div className="flex w-full items-center justify-center rounded-lg bg-[#070A10] py-4">
                  <RobotSprite
                    robotId={bot.id}
                    equippedAccessories={
                      idx === 0
                        ? []
                        : idx === 1
                        ? ['visor-optic']
                        : idx === 2
                        ? ['wings-shield']
                        : idx === 3
                        ? ['visor-antenna', 'wings-fins']
                        : ['visor-crown', 'core-amber', 'wings-thrusters']
                    }
                    size="md"
                  />
                </div>
                <h3 className="mt-3 font-display text-sm font-bold text-white">
                  {bot.name}
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  {bot.requiredLevels === 0 ? 'Старт' : `${bot.requiredLevels} миссий`}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800 bg-[#070A10] py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 text-xs text-slate-500">
          <span className="font-display font-bold text-slate-300">CODEQUEST</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onOpenWorlds}
              className="hover:text-white cursor-pointer"
            >
              Миры
            </button>
            <button
              type="button"
              onClick={onOpenBuilder}
              className="hover:text-white cursor-pointer"
            >
              Конструктор
            </button>
            <button
              type="button"
              onClick={onOpenDocs}
              className="hover:text-white cursor-pointer"
            >
              Справочник
            </button>
            <button
              type="button"
              onClick={onOpenHangar}
              className="hover:text-white cursor-pointer"
            >
              Профиль
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
