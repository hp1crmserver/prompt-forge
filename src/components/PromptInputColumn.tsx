import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  FolderOpen,
  PlusCircle,
  Repeat,
  SlidersHorizontal,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { DiagnosticResult, EngineId, Variable } from '../types/prompt';

interface PromptInputColumnProps {
  original: string;
  onChangeOriginal: (value: string) => void;
  diagnostics: DiagnosticResult;
  variables: Variable[];
  missingVarNames: string[];
  engine: EngineId;
  onQuickCreateVariable: (name: string) => void;
  onUpdateVariableValue: (id: string, value: string) => void;
  onApplyFix: (snippet: string) => void;
  onOpenTemplates: () => void;
  onOpenVariablesModal: () => void;
}

function getScoreBadge(score: number): { label: string; textClass: string; barClass: string } {
  if (score >= 80) {
    return {
      label: 'Profesional',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
    };
  }
  if (score >= 55) {
    return {
      label: 'Sólido',
      textClass: 'text-blue-700 dark:text-blue-400',
      barClass: 'bg-blue-600 dark:bg-blue-500',
    };
  }
  if (score >= 30) {
    return {
      label: 'Mejorable',
      textClass: 'text-amber-700 dark:text-amber-400',
      barClass: 'bg-amber-500',
    };
  }
  return {
    label: 'Básico',
    textClass: 'text-red-700 dark:text-red-400',
    barClass: 'bg-red-600 dark:bg-red-500',
  };
}

export function PromptInputColumn({
  original,
  onChangeOriginal,
  diagnostics,
  variables,
  missingVarNames,
  onQuickCreateVariable,
  onUpdateVariableValue,
  onApplyFix,
  onOpenTemplates,
  onOpenVariablesModal,
}: PromptInputColumnProps) {
  const scoreInfo = getScoreBadge(diagnostics.totalScore);
  const loopModeVar = variables.find((v) => v.name === 'modo_loop');
  const loopIterVar = variables.find((v) => v.name === 'iteraciones_loop');
  const genericVars = variables.filter(
    (v) => v.scope === 'generic' && v.name !== 'modo_loop' && v.name !== 'iteraciones_loop'
  );
  const engineVars = variables.filter((v) => v.scope === 'engine');

  return (
    <section
      aria-label="Entrada, diagnóstico y variables"
      className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
    >
      {/* Column header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            01. Entrada y Diagnóstico
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{diagnostics.charCount} caracteres</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{diagnostics.wordCount} palabras</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>~{diagnostics.estimatedTokens} tokens</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Plantillas</span>
          </button>
          {original.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeOriginal('')}
              aria-label="Limpiar prompt original"
              title="Limpiar texto"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Prompt textarea */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
        <label htmlFor="raw-prompt-input" className="sr-only">
          Prompt genérico original
        </label>
        <textarea
          id="raw-prompt-input"
          value={original}
          onChange={(e) => onChangeOriginal(e.target.value)}
          rows={6}
          placeholder="Escribe tu prompt genérico aquí… Por ejemplo: «Crea una estrategia de lanzamiento para {{producto}} dirigida a {{publico_objetivo}} evitando generalidades»"
          className="studio-scroll w-full resize-y rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-950"
        />

        {/* Autodetected missing variables */}
        {missingVarNames.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 dark:border-blue-900/60 dark:bg-blue-950/30">
            <span className="text-xs text-blue-900 dark:text-blue-200">
              Variables detectadas sin definir:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {missingVarNames.map((varName) => (
                <button
                  key={varName}
                  type="button"
                  onClick={() => onQuickCreateVariable(varName)}
                  className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <PlusCircle className="h-3 w-3" aria-hidden="true" />
                  <span>Crear {`{{${varName}}}`}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Diagnostics + Variables Scrollable Region */}
      <div className="studio-scroll flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
        {/* Quality Score & Criteria */}
        <div className="p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Diagnóstico en vivo
              </h3>
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className={`text-xs font-semibold ${scoreInfo.textClass}`}>
                {scoreInfo.label}
              </span>
              <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {diagnostics.totalScore}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  /100
                </span>
              </span>
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuenow={diagnostics.totalScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Puntuación de calidad del prompt"
            className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          >
            <div
              className={`h-full transition-all duration-200 ${scoreInfo.barClass}`}
              style={{ width: `${diagnostics.totalScore}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1">
            {diagnostics.criteria.map((c) => (
              <div key={c.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate text-slate-700 dark:text-slate-300" title={c.tip}>
                    {c.label}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {c.score}/{c.maxScore}
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full ${
                      c.status === 'ok'
                        ? 'bg-emerald-600 dark:bg-emerald-500'
                        : c.status === 'warn'
                          ? 'bg-amber-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    style={{ width: `${Math.round((c.score / c.maxScore) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Detected gaps */}
          {original.trim().length > 0 && diagnostics.issues.length > 0 && (
            <div className="pt-2 space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Carencias detectadas ({diagnostics.issues.length})
              </p>
              <ul className="space-y-1.5">
                {diagnostics.issues.map((issue) => (
                  <li
                    key={issue.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      {issue.severity === 'high' ? (
                        <XCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600 dark:text-red-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          {issue.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {issue.detail}
                        </p>
                      </div>
                    </div>

                    {issue.fixSnippet && (
                      <button
                        type="button"
                        onClick={() => onApplyFix(issue.fixSnippet)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                        <span>{issue.fixLabel}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {original.trim().length > 0 && diagnostics.issues.length === 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Estructura completa: rol, contexto, restricciones y formato presentes.</span>
            </div>
          )}
        </div>

        {/* Quick-Fill Variables Panel */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Relleno rápido de variables
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenVariablesModal}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap dark:text-blue-400 dark:hover:text-blue-300"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Editar esquema</span>
            </button>
          </div>

          {loopModeVar && loopIterVar && (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loopModeVar.value === 'true'}
                    onChange={(e) =>
                      onUpdateVariableValue(
                        loopModeVar.id,
                        e.target.checked ? 'true' : 'false'
                      )
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                  <Repeat className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Modo Loop (refinamiento iterativo)</span>
                </label>

                <code className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {`{{iteraciones_loop}}`}
                </code>
              </div>

              {loopModeVar.value === 'true' && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label
                    htmlFor="loop-iterations-input"
                    className="text-xs text-slate-600 dark:text-slate-400"
                  >
                    Iteraciones del ciclo (1–20):
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Reducir iteraciones"
                      onClick={() => {
                        const cur = Math.max(1, Number.parseInt(loopIterVar.value || '3', 10) || 1);
                        onUpdateVariableValue(loopIterVar.id, String(Math.max(1, cur - 1)));
                      }}
                      className="h-7 w-7 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      -
                    </button>
                    <input
                      id="loop-iterations-input"
                      type="number"
                      min={1}
                      max={20}
                      value={loopIterVar.value}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '') {
                          onUpdateVariableValue(loopIterVar.id, '1');
                          return;
                        }
                        const num = Math.max(1, Math.min(20, Number.parseInt(raw, 10) || 1));
                        onUpdateVariableValue(loopIterVar.id, String(num));
                      }}
                      className="w-14 rounded-md border border-slate-200 bg-white px-2 py-1 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      aria-label="Aumentar iteraciones"
                      onClick={() => {
                        const cur = Math.max(1, Number.parseInt(loopIterVar.value || '3', 10) || 1);
                        onUpdateVariableValue(loopIterVar.id, String(Math.min(20, cur + 1)));
                      }}
                      className="h-7 w-7 rounded-md border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {genericVars.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Variables de plantilla ({genericVars.length})
              </p>
              {genericVars.map((v) => (
                <VariableQuickField
                  key={v.id}
                  variable={v}
                  onChange={(val) => onUpdateVariableValue(v.id, val)}
                />
              ))}
            </div>
          )}

          {engineVars.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Parámetros del motor ({engineVars.length})
              </p>
              {engineVars.map((v) => (
                <VariableQuickField
                  key={v.id}
                  variable={v}
                  onChange={(val) => onUpdateVariableValue(v.id, val)}
                />
              ))}
            </div>
          )}

          {variables.length === 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No hay variables aún. Usa {'{{variable}}'} en el editor o abre «Editar esquema».
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function VariableQuickField({
  variable,
  onChange,
}: {
  variable: Variable;
  onChange: (value: string) => void;
}) {
  const inputId = `var-field-${variable.id}`;
  const isMissingRequired = variable.required && !variable.value.trim() && !variable.defaultValue.trim();

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="font-mono text-xs font-medium text-slate-800 dark:text-slate-200 truncate"
          title={variable.description}
        >
          {`{{${variable.name}}}`}
        </label>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
          {variable.required ? 'Obligatoria' : 'Opcional'}
        </span>
      </div>

      {variable.type === 'list' && variable.options && variable.options.length > 0 ? (
        <select
          id={inputId}
          value={variable.value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
        >
          {variable.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : variable.type === 'boolean' ? (
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <input
            id={inputId}
            type="checkbox"
            checked={variable.value === 'true'}
            onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <span>{variable.description}</span>
        </label>
      ) : (
        <input
          id={inputId}
          type={variable.type === 'number' ? 'number' : 'text'}
          value={variable.value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={variable.defaultValue || variable.description}
          className={`w-full rounded-lg border bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
            isMissingRequired
              ? 'border-amber-400 focus:border-amber-500 dark:border-amber-700'
              : 'border-slate-200 focus:border-blue-600 dark:border-slate-800 dark:focus:border-blue-500'
          }`}
        />
      )}
    </div>
  );
}
