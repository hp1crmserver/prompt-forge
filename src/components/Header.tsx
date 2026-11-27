import { Check, Copy } from 'lucide-react';

export type ActiveSection = 'studio' | 'templates' | 'variables' | 'history';

interface HeaderProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  onCopyOptimized: () => void;
  copiedRecently: boolean;
  canCopy: boolean;
}

export function Header({
  activeSection,
  onSelectSection,
  onCopyOptimized,
  copiedRecently,
  canCopy,
}: HeaderProps) {
  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: 'studio', label: 'Estudio' },
    { id: 'templates', label: 'Plantillas' },
    { id: 'variables', label: 'Variables' },
    { id: 'history', label: 'Historial' },
  ];

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-8 px-4 py-3 sm:px-6">
        <a
          href="#estudio"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('studio');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-100"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white dark:bg-blue-500"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4.5 w-4.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 7 4 12l4 5" />
              <path d="M16 7l4 5-4 5" />
              <path d="M13 5l-2 14" />
            </svg>
          </span>
          <span>PromptForge</span>
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'border-blue-600 text-slate-900 dark:border-blue-400 dark:text-slate-100'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={!canCopy}
            onClick={onCopyOptimized}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {copiedRecently ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiar Prompt</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
