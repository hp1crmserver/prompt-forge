import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { PROMPT_TEMPLATES } from '../data/templates';
import { ENGINE_PRESETS } from '../data/engines';
import type { PromptTemplate } from '../types/prompt';

interface TemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: PromptTemplate) => void;
}

const CATEGORIES: Array<'Todas' | PromptTemplate['category']> = [
  'Todas',
  'Marketing',
  'Código',
  'Copy',
  'Imagen',
  'Análisis',
];

export function TemplatesModal({
  isOpen,
  onClose,
  onSelectTemplate,
}: TemplatesModalProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<'Todas' | PromptTemplate['category']>('Todas');

  if (!isOpen) return null;

  const filtered =
    selectedCategory === 'Todas'
      ? PROMPT_TEMPLATES
      : PROMPT_TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="templates-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Biblioteca de Plantillas Iniciales
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Carga un caso de uso real con variables y motor recomendado.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar biblioteca de plantillas"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-slate-200 px-6 py-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white dark:bg-blue-500'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-6 space-y-3">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {tpl.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{ENGINE_PRESETS[tpl.engine].label}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{tpl.variables.length} variables</span>
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {tpl.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {tpl.summary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectTemplate(tpl);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
              >
                <span>Cargar plantilla</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
