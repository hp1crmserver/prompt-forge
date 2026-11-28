import { BookmarkPlus, Cpu, Languages, Layers, Moon, Sparkles, Sun } from 'lucide-react';
import { ENGINE_ORDER, ENGINE_PRESETS } from '../data/engines';
import { PROMPT_TYPE_ORDER, PROMPT_TYPE_PRESETS } from '../data/promptTypes';
import type { EngineId, OptimizationMode, PromptTypeId } from '../types/prompt';

interface WorkspaceToolbarProps {
  promptType: PromptTypeId;
  onChangePromptType: (type: PromptTypeId) => void;
  engine: EngineId;
  onChangeEngine: (engine: EngineId) => void;
  optimizationMode: OptimizationMode;
  onChangeOptimizationMode: (mode: OptimizationMode) => void;
  translationEnabled: boolean;
  onToggleTranslation: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSaveSnapshot: () => void;
  canSaveSnapshot: boolean;
}

export function WorkspaceToolbar({
  promptType,
  onChangePromptType,
  engine,
  onChangeEngine,
  optimizationMode,
  onChangeOptimizationMode,
  translationEnabled,
  onToggleTranslation,
  theme,
  onToggleTheme,
  onSaveSnapshot,
  canSaveSnapshot,
}: WorkspaceToolbarProps) {
  return (
    <div className="border-b border-slate-200 bg-slate-50/90 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-2.5 px-4 py-2.5 sm:px-6">
        {/* Top row: Prompt Type selector + secondary workspace controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="prompt-type-selector"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0"
            >
              <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span>Tipo de prompt:</span>
            </label>
            <select
              id="prompt-type-selector"
              value={promptType}
              onChange={(e) => onChangePromptType(e.target.value as PromptTypeId)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            >
              {PROMPT_TYPE_ORDER.map((id) => {
                const preset = PROMPT_TYPE_PRESETS[id];
                return (
                  <option key={id} value={id}>
                    {preset.label}
                  </option>
                );
              })}
            </select>
            {promptType !== 'none' && (
              <span className="hidden xl:inline text-xs text-slate-500 dark:text-slate-400">
                {PROMPT_TYPE_PRESETS[promptType].description}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Modo de optimización"
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => onChangeOptimizationMode('heuristic')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  optimizationMode === 'heuristic'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Heurístico Local</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeOptimizationMode('ai')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  optimizationMode === 'ai'
                    ? 'bg-blue-600 text-white dark:bg-blue-500'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>IA Gemini</span>
              </button>
            </div>

            <button
              type="button"
              aria-pressed={translationEnabled}
              onClick={onToggleTranslation}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                translationEnabled
                  ? 'border-blue-600/30 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-950/50 dark:text-blue-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>ES → EN</span>
            </button>

            <button
              type="button"
              disabled={!canSaveSnapshot}
              onClick={onSaveSnapshot}
              title="Guardar versión en el historial local"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Guardar versión</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 transition-colors hover:bg-slate-100 shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Second row: Target AI Engine Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            Motor destino ({ENGINE_ORDER.length}):
          </span>
          <div
            role="tablist"
            aria-label="Selector de motor de IA"
            className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            {ENGINE_ORDER.map((id) => {
              const preset = ENGINE_PRESETS[id];
              const active = engine === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  title={preset.tagline}
                  onClick={() => onChangeEngine(id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                    active
                      ? 'bg-blue-600 text-white dark:bg-blue-500'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
