import { useState } from 'react';
import { Coins, Menu, X } from 'lucide-react';
import type { AppView } from '../types/game';

interface NavbarProps {
  activeView: AppView;
  coins: number;
  onNavigate: (view: AppView) => void;
  onPlayCurrent: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'worlds', label: 'Миры' },
  { id: 'builder', label: 'Конструктор' },
  { id: 'docs', label: 'Справочник' },
  { id: 'dashboard', label: 'Профиль' },
  { id: 'arena', label: 'Арена' },
];

export function Navbar({ activeView, coins, onNavigate, onPlayCurrent }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (view: AppView) => {
    setMobileMenuOpen(false);
    onNavigate(view);
  };

  const handlePlay = () => {
    setMobileMenuOpen(false);
    onPlayCurrent();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070A10]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded cursor-pointer"
        >
          CODEQUEST
        </button>

        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors duration-150 rounded cursor-pointer ${
                  isActive
                    ? 'font-semibold text-cyan-400'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            title="Монеты"
            className="hidden sm:inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-400 whitespace-nowrap hover:text-amber-300 cursor-pointer tabular-nums"
          >
            <Coins className="h-3.5 w-3.5" />
            <span>{coins}</span>
          </button>

          <button
            type="button"
            onClick={handlePlay}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-cyan-300 cursor-pointer"
          >
            Играть
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0D121D] text-slate-200 md:hidden hover:bg-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-[#0D121D] px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1.5 text-sm font-medium text-slate-200">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex min-h-[42px] w-full items-center rounded-lg px-3 text-left cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/15 font-semibold text-cyan-300'
                      : 'hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handlePlay}
              className="mt-2 flex min-h-[42px] w-full items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              Играть
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
