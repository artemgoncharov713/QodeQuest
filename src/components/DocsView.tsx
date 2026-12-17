import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Copy, Search } from 'lucide-react';
import { COMMAND_DOCS, type CommandCategory } from '../data/commandsDocs';

interface DocsViewProps {
  onOpenArena: () => void;
}

type FilterCategory = 'all' | CommandCategory;

const CATEGORIES: { id: FilterCategory; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'motion', label: 'Движение' },
  { id: 'variables', label: 'Переменные' },
  { id: 'loops', label: 'Циклы' },
  { id: 'conditions', label: 'Условия' },
  { id: 'arena', label: 'Арена' },
];

export function DocsView({ onOpenArena }: DocsViewProps) {
  const [category, setCategory] = useState<FilterCategory>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COMMAND_DOCS.filter((item) => {
      const matchCat = category === 'all' || item.category === category;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        item.syntax.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.example.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const handleCopy = async (id: string, example: string) => {
    try {
      await navigator.clipboard.writeText(example);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <main className="cyber-grid-bg mx-auto max-w-6xl px-6 py-8 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-cyan-400" />
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Справочник команд
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenArena}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-1.5 text-xs font-semibold text-slate-950 whitespace-nowrap shrink-0 hover:bg-cyan-300 cursor-pointer"
        >
          <span>В Арену</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Filters + Search */}
      <div className="mt-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0D121D] p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                category === cat.id
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск команды..."
            aria-label="Поиск команды"
            className="min-h-[38px] w-full rounded-lg border border-slate-800 bg-[#0D121D] pr-3 pl-8 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Commands Grid */}
      {filteredDocs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-800 bg-[#0D121D] p-8 text-center text-sm text-slate-400">
          Ничего не найдено
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDocs.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0D121D] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-500">{item.categoryLabel}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(item.id, item.example)}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-300 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">Скопировано</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Копировать</span>
                        </>
                      )}
                    </button>
                  </div>

                  <h2 className="mt-1.5 font-mono text-sm font-bold text-cyan-300">
                    {item.syntax}
                  </h2>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {item.summary}
                  </p>
                </div>

                <pre className="mt-3.5 overflow-x-auto rounded-lg border border-slate-800 bg-[#070A10] px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-200">
                  <code>{item.example}</code>
                </pre>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
