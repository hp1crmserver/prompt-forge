import { useMemo, useState } from 'react';
import { diffWordsWithSpace } from 'diff';
import { Check, Copy, Info, Loader2, RefreshCw } from 'lucide-react';
import { ENGINE_PRESETS } from '../data/engines';
import { estimateTokens } from '../utils/diagnostics';
import type { EngineId, OptimizationMode } from '../types/prompt';

interface OptimizationColumnProps {
  original: string;
  optimized: string;
  engine: EngineId;
  optimizationMode: OptimizationMode;
  isOptimizing: boolean;
  aiError: string | null;
  includeExamples: boolean;
  onToggleExamples: () => void;
  injectValues: boolean;
  onToggleInjectValues: () => void;
  onRegenerateAi: () => void;
  onCopyOptimized: () => void;
  copiedEs: boolean;
}

export function OptimizationColumn({
  original,
  optimized,
  engine,
  optimizationMode,
  isOptimizing,
  aiError,
  includeExamples,
  onToggleExamples,
  injectValues,
  onToggleInjectValues,
  onRegenerateAi,
  onCopyOptimized,
  copiedEs,
}: OptimizationColumnProps) {
  const [viewMode, setViewMode] = useState<'structured' | 'diff'>('structured');
  const preset = ENGINE_PRESETS[engine];

  const diffChunks = useMemo(() => {
    if (viewMode !== 'diff') return [];
    return diffWordsWithSpace(original || '', optimized || '');
  }, [original, optimized, viewMode]);

  const optimizedTokens = estimateTokens(optimized);

  return (
    <section
      aria-label="Motor de optimización en tiempo real"
      className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              02. Prompt Optimizado
            </h2>
            {isOptimizing && (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400"
                aria-label="Optimizando en tiempo real"
              />
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{preset.structureLabel}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>~{optimizedTokens} tokens</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            role="tablist"
            aria-label="Vista de optimización"
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-slate-950"
          >
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === 'structured'}
              onClick={() => setViewMode('structured')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'structured'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Estructurado
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={viewMode === 'diff'}
              onClick={() => setViewMode('diff')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'diff'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Comparador Diff
            </button>
          </div>

          <button
            type="button"
            disabled={!optimized}
            onClick={onCopyOptimized}
            aria-label="Copiar prompt optimizado en español"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copiedEs ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sub-controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={injectValues}
              onChange={onToggleInjectValues}
              className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span>Inyectar valores</span>
          </label>

          {engine !== 'midjourney' && (
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeExamples}
                onChange={onToggleExamples}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Incluir ejemplos</span>
            </label>
          )}
        </div>

        {optimizationMode === 'ai' && (
          <button
            type="button"
            disabled={isOptimizing || !original.trim()}
            onClick={onRegenerateAi}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50 dark:text-blue-400 dark:hover:text-blue-300"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Reescribir con Gemini</span>
          </button>
        )}
      </div>

      {/* Error banner for AI mode if server lacks key */}
      {aiError && (
        <div
          role="alert"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {aiError}
        </div>
      )}

      {/* Main Content Body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-4">
        {!original.trim() ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Esperando tu prompt inicial
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Empieza a escribir en la columna izquierda o selecciona una plantilla para ver la optimización estructurada en vivo.
            </p>
          </div>
        ) : viewMode === 'structured' ? (
          <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-slate-800 dark:text-slate-200">
            {optimized}
          </pre>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-200 dark:bg-emerald-800" aria-hidden="true" />
                <span>Añadido en optimización</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-red-200 dark:bg-red-900" aria-hidden="true" />
                <span>Eliminado / reemplazado</span>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Original
                </p>
                <p className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {original}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Diferencias aplicadas
                </p>
                <div className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                  {diffChunks.map((part, idx) => {
                    if (part.added) {
                      return (
                        <ins
                          key={idx}
                          className="bg-emerald-100 text-emerald-900 no-underline dark:bg-emerald-950/70 dark:text-emerald-300"
                        >
                          {part.value}
                        </ins>
                      );
                    }
                    if (part.removed) {
                      return (
                        <del
                          key={idx}
                          className="bg-red-100 text-red-800 line-through dark:bg-red-950/70 dark:text-red-300"
                        >
                          {part.value}
                        </del>
                      );
                    }
                    return <span key={idx}>{part.value}</span>;
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Engine recommendations footer */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
              Guía para {preset.label}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {preset.recommendations[0]}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
