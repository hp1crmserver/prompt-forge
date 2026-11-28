import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_LOOP_VARIABLES, ENGINE_PRESETS } from './data/engines';
import { PROMPT_TYPE_PRESETS } from './data/promptTypes';
import { analyzePrompt } from './utils/diagnostics';
import { interpolateVariables, optimizePromptHeuristic } from './utils/optimizer';
import { translatePromptLocal, translateWithLibreTranslate } from './utils/translator';
import {
  exportAsJson,
  exportAsMarkdown,
  exportAsPdf,
  exportAsTxt,
  type ExportLanguage,
} from './utils/exporter';
import { Header, type ActiveSection } from './components/Header';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { PromptInputColumn } from './components/PromptInputColumn';
import { OptimizationColumn } from './components/OptimizationColumn';
import { TranslationExportColumn } from './components/TranslationExportColumn';
import { VariablesModal } from './components/VariablesModal';
import { TemplatesModal } from './components/TemplatesModal';
import { HistoryModal } from './components/HistoryModal';
import type {
  EngineId,
  OptimizationMode,
  PromptSnapshot,
  PromptState,
  PromptTemplate,
  PromptTypeId,
  TranslationMode,
  Variable,
} from './types/prompt';

const STORAGE_HISTORY_KEY = 'promptforge_history_v1';
const STORAGE_THEME_KEY = 'promptforge_theme_v1';
const STORAGE_DRAFT_KEY = 'promptforge_draft_v2';

interface SavedDraft {
  original: string;
  engine: EngineId;
  promptType?: PromptTypeId;
  variables: Variable[];
}

function ensureLoopVariables(vars: Variable[]): Variable[] {
  const existingNames = new Set(vars.map((v) => v.name));
  const missingLoopVars = DEFAULT_LOOP_VARIABLES.filter((lv) => !existingNames.has(lv.name)).map(
    (lv) => ({ ...lv })
  );
  return [...vars, ...missingLoopVars];
}

function mergeEngineVariables(currentVars: Variable[], nextEngine: EngineId): Variable[] {
  const genericVars = ensureLoopVariables(currentVars.filter((v) => v.scope === 'generic'));
  const engineDefaults = ENGINE_PRESETS[nextEngine].defaultVariables.map((v) => ({ ...v }));
  return [...genericVars, ...engineDefaults];
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [original, setOriginal] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDraft;
        if (typeof parsed.original === 'string') return parsed.original;
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [engine, setEngine] = useState<EngineId>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDraft;
        if (parsed.engine && ENGINE_PRESETS[parsed.engine]) return parsed.engine;
      }
    } catch {
      // ignore
    }
    return 'generic';
  });

  const [promptType, setPromptType] = useState<PromptTypeId>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDraft;
        if (parsed.promptType && PROMPT_TYPE_PRESETS[parsed.promptType]) {
          return parsed.promptType;
        }
      }
    } catch {
      // ignore
    }
    return 'none';
  });

  const [variables, setVariables] = useState<Variable[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedDraft;
        if (Array.isArray(parsed.variables)) return ensureLoopVariables(parsed.variables);
      }
    } catch {
      // ignore
    }
    return DEFAULT_LOOP_VARIABLES.map((v) => ({ ...v }));
  });

  const [optimizationMode, setOptimizationMode] = useState<OptimizationMode>('heuristic');
  const [translationEnabled, setTranslationEnabled] = useState<boolean>(true);
  const [translationMode, setTranslationMode] = useState<TranslationMode>('local');
  const [libreEndpoint, setLibreEndpoint] = useState<string>('https://libretranslate.com');

  const [includeExamples, setIncludeExamples] = useState<boolean>(false);
  const [injectValues, setInjectValues] = useState<boolean>(true);
  const [exportLang, setExportLang] = useState<ExportLanguage>('both');

  const [optimized, setOptimized] = useState<string>(() =>
    original.trim()
      ? optimizePromptHeuristic({
          original,
          engine,
          variables,
          includeExamples: false,
          injectValues: true,
        })
      : ''
  );
  const [translated, setTranslated] = useState<string>(() =>
    optimized ? translatePromptLocal(optimized) : ''
  );

  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveSection>('studio');
  const [snapshots, setSnapshots] = useState<PromptSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [copiedEs, setCopiedEs] = useState(false);
  const [copiedEn, setCopiedEn] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist current draft
  useEffect(() => {
    try {
      const draft: SavedDraft = { original, engine, promptType, variables };
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, [original, engine, promptType, variables]);

  // Persist snapshots
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(snapshots));
    } catch {
      // ignore
    }
  }, [snapshots]);

  // Live diagnostics
  const diagnostics = useMemo(() => analyzePrompt(original, engine), [original, engine]);

  const missingVarNames = useMemo(() => {
    const defined = new Set(variables.map((v) => v.name));
    return diagnostics.detectedVarNames.filter((name) => !defined.has(name));
  }, [diagnostics.detectedVarNames, variables]);

  // Real-time optimization (debounced ~350ms)
  const runAiOptimization = useCallback(
    async (signal?: AbortSignal) => {
      if (!original.trim()) {
        setOptimized('');
        return;
      }
      setIsOptimizing(true);
      setAiError(null);
      try {
        const variablesSummary = variables
          .map((v) => `- {{${v.name}}} (${v.scope}, ${v.type}): ${v.value || v.defaultValue}`)
          .join('\n');

        const res = await fetch('/api/optimize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            original,
            engine,
            includeExamples,
            variablesSummary,
          }),
          signal,
        });

        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Modo IA backend no disponible en este servidor.');
        }
        const data = (await res.json()) as { optimized?: string; error?: string };
        if (!res.ok || !data.optimized) {
          throw new Error(data.error || 'No se pudo optimizar con IA.');
        }
        const finalOutput = injectValues
          ? interpolateVariables(data.optimized, variables)
          : data.optimized;
        setOptimized(finalOutput);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const msg = err instanceof Error ? err.message : 'Error al conectar con el servidor de IA.';
        setAiError(`${msg} Mostrando salida heurística local.`);
        setOptimized(
          optimizePromptHeuristic({
            original,
            engine,
            variables,
            includeExamples,
            injectValues,
          })
        );
      } finally {
        setIsOptimizing(false);
      }
    },
    [original, engine, variables, includeExamples, injectValues]
  );

  useEffect(() => {
    if (!original.trim()) {
      setOptimized('');
      setAiError(null);
      setIsOptimizing(false);
      return;
    }

    if (optimizationMode === 'heuristic') {
      setAiError(null);
      setIsOptimizing(true);
      const timer = window.setTimeout(() => {
        const next = optimizePromptHeuristic({
          original,
          engine,
          variables,
          includeExamples,
          injectValues,
        });
        setOptimized(next);
        setIsOptimizing(false);
      }, 320);
      return () => window.clearTimeout(timer);
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void runAiOptimization(controller.signal);
    }, 480);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [original, engine, variables, includeExamples, injectValues, optimizationMode, runAiOptimization]);

  // Real-time ES -> EN translation (debounced ~400ms)
  useEffect(() => {
    if (!translationEnabled || !optimized.trim()) {
      if (!optimized.trim()) setTranslated('');
      setTranslationError(null);
      setIsTranslating(false);
      return;
    }

    if (translationMode === 'local') {
      setTranslationError(null);
      setIsTranslating(true);
      const timer = window.setTimeout(() => {
        setTranslated(translatePromptLocal(optimized));
        setIsTranslating(false);
      }, 300);
      return () => window.clearTimeout(timer);
    }

    const controller = new AbortController();
    setIsTranslating(true);
    setTranslationError(null);

    const timer = window.setTimeout(async () => {
      try {
        if (translationMode === 'ai') {
          const res = await fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: optimized }),
            signal: controller.signal,
          });
          const contentType = res.headers.get('content-type') || '';
          if (!contentType.includes('application/json')) {
            throw new Error('Modo IA backend no disponible en este servidor.');
          }
          const data = (await res.json()) as { translated?: string; error?: string };
          if (!res.ok || !data.translated) {
            throw new Error(data.error || 'No se pudo traducir con IA.');
          }
          setTranslated(data.translated);
        } else {
          const textEn = await translateWithLibreTranslate(optimized, libreEndpoint);
          setTranslated(textEn);
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        const msg = err instanceof Error ? err.message : 'Error de traducción externa.';
        setTranslationError(`${msg} Se aplicó traducción local como respaldo.`);
        setTranslated(translatePromptLocal(optimized));
      } finally {
        setIsTranslating(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [optimized, translationEnabled, translationMode, libreEndpoint]);

  const handleChangeEngine = (nextEngine: EngineId) => {
    setEngine(nextEngine);
    setVariables((prev) => mergeEngineVariables(prev, nextEngine));
    showToast(`Motor cambiado a ${ENGINE_PRESETS[nextEngine].label}`);
  };

  const handleChangePromptType = (nextType: PromptTypeId) => {
    const preset = PROMPT_TYPE_PRESETS[nextType];
    setPromptType(nextType);

    const typeVars = preset.variables.map((v) => ({ ...v }));
    setVariables((prev) => {
      const retained = prev.filter((v) => !v.id.startsWith('ptype_'));
      const retainedNames = new Set(retained.map((v) => v.name));
      const uniqueTypeVars = typeVars.filter((tv) => !retainedNames.has(tv.name));
      return ensureLoopVariables([...uniqueTypeVars, ...retained]);
    });

    const isExistingStarter = Object.values(PROMPT_TYPE_PRESETS).some(
      (p) => p.starterPrompt === original.trim()
    );
    if (!original.trim() || isExistingStarter) {
      setOriginal(preset.starterPrompt);
    }

    if (nextType === 'none') {
      showToast('Modo personalizado: solo variables básicas activas');
    } else {
      showToast(`Tipo «${preset.label}»: ${typeVars.length} variables generadas`);
    }
  };

  const handleQuickCreateVariable = (name: string) => {
    setVariables((prev) => [
      {
        id: `var_${Date.now()}_${name}`,
        name,
        type: 'text',
        value: '',
        defaultValue: `[${name}]`,
        required: true,
        description: `Variable detectada automáticamente desde {{${name}}}.`,
        scope: 'generic',
      },
      ...prev,
    ]);
    showToast(`Variable {{${name}}} añadida`);
  };

  const handleAddVariable = (newVar: Omit<Variable, 'id'>) => {
    setVariables((prev) => [
      { ...newVar, id: `var_${Date.now()}_${newVar.name}` },
      ...prev,
    ]);
    showToast(`Variable {{${newVar.name}}} creada`);
  };

  const handleUpdateVariable = (id: string, patch: Partial<Variable>) => {
    setVariables((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  };

  const handleDeleteVariable = (id: string) => {
    setVariables((prev) => prev.filter((v) => v.id !== id));
    showToast('Variable eliminada');
  };

  const handleInsertPlaceholder = (name: string) => {
    const token = `{{${name}}}`;
    setOriginal((prev) => (prev.trim() ? `${prev.trim()} ${token}` : token));
    showToast(`Insertado ${token} en el prompt`);
  };

  const handleApplyFix = (snippet: string) => {
    if (!snippet) return;
    setOriginal((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return snippet;
      return `${trimmed}\n${snippet}`;
    });
    showToast('Mejora aplicada al prompt original');
  };

  const handleLoadTemplate = (tpl: PromptTemplate) => {
    setEngine(tpl.engine);
    setOriginal(tpl.original);
    setVariables(
      ensureLoopVariables([
        ...tpl.variables.map((v) => ({ ...v })),
        ...ENGINE_PRESETS[tpl.engine].defaultVariables.map((v) => ({ ...v })),
      ])
    );
    showToast(`Plantilla «${tpl.title}» cargada`);
  };

  const buildPromptState = (): PromptState => ({
    original,
    optimized,
    translated,
    engine,
    variables,
    score: diagnostics.totalScore,
    timestamp: Date.now(),
  });

  const handleSaveSnapshot = () => {
    if (!original.trim()) return;
    const title = original.trim().split('\n')[0].slice(0, 64) || 'Versión sin título';
    const snap: PromptSnapshot = {
      id: `snap_${Date.now()}`,
      title,
      state: buildPromptState(),
    };
    setSnapshots((prev) => [snap, ...prev].slice(0, 25));
    showToast('Versión guardada en el historial local');
  };

  const handleRestoreSnapshot = (snap: PromptSnapshot) => {
    setEngine(snap.state.engine);
    setOriginal(snap.state.original);
    setVariables(snap.state.variables);
    showToast('Versión restaurada');
  };

  const handleCopyText = async (text: string, which: 'es' | 'en') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (which === 'es') {
        setCopiedEs(true);
        window.setTimeout(() => setCopiedEs(false), 1800);
      } else {
        setCopiedEn(true);
        window.setTimeout(() => setCopiedEn(false), 1800);
      }
      showToast(which === 'es' ? 'Prompt optimizado copiado' : 'Versión en inglés copiada');
    } catch {
      showToast('No se pudo acceder al portapapeles');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeSection={activeModal}
        onSelectSection={(sec) => setActiveModal(sec)}
        onCopyOptimized={() => void handleCopyText(optimized, 'es')}
        copiedRecently={copiedEs}
        canCopy={Boolean(optimized.trim())}
      />

      <WorkspaceToolbar
        promptType={promptType}
        onChangePromptType={handleChangePromptType}
        engine={engine}
        onChangeEngine={handleChangeEngine}
        optimizationMode={optimizationMode}
        onChangeOptimizationMode={setOptimizationMode}
        translationEnabled={translationEnabled}
        onToggleTranslation={() => setTranslationEnabled((v) => !v)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSaveSnapshot={handleSaveSnapshot}
        canSaveSnapshot={Boolean(original.trim())}
      />

      {/* Mobile quick navigation strip */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2 md:hidden dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setActiveModal('templates')}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
        >
          Plantillas
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('variables')}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
        >
          Variables ({variables.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('history')}
          className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
        >
          Historial ({snapshots.length})
        </button>
      </div>

      {/* Main 3-column workbench */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:h-[calc(100vh-192px)] lg:min-h-[580px]">
          <PromptInputColumn
            original={original}
            onChangeOriginal={setOriginal}
            diagnostics={diagnostics}
            variables={variables}
            missingVarNames={missingVarNames}
            engine={engine}
            onQuickCreateVariable={handleQuickCreateVariable}
            onUpdateVariableValue={(id, val) => handleUpdateVariable(id, { value: val })}
            onApplyFix={handleApplyFix}
            onOpenTemplates={() => setActiveModal('templates')}
            onOpenVariablesModal={() => setActiveModal('variables')}
          />

          <OptimizationColumn
            original={original}
            optimized={optimized}
            engine={engine}
            optimizationMode={optimizationMode}
            isOptimizing={isOptimizing}
            aiError={aiError}
            includeExamples={includeExamples}
            onToggleExamples={() => setIncludeExamples((v) => !v)}
            injectValues={injectValues}
            onToggleInjectValues={() => setInjectValues((v) => !v)}
            onRegenerateAi={() => void runAiOptimization()}
            onCopyOptimized={() => void handleCopyText(optimized, 'es')}
            copiedEs={copiedEs}
          />

          <TranslationExportColumn
            translated={translated}
            translationEnabled={translationEnabled}
            translationMode={translationMode}
            onChangeTranslationMode={setTranslationMode}
            libreEndpoint={libreEndpoint}
            onChangeLibreEndpoint={setLibreEndpoint}
            isTranslating={isTranslating}
            translationError={translationError}
            onCopyTranslated={() => void handleCopyText(translated, 'en')}
            copiedEn={copiedEn}
            exportLang={exportLang}
            onChangeExportLang={setExportLang}
            onExportTxt={() => {
              exportAsTxt(buildPromptState(), exportLang);
              showToast('Archivo .txt exportado');
            }}
            onExportMd={() => {
              exportAsMarkdown(buildPromptState(), exportLang);
              showToast('Archivo .md exportado');
            }}
            onExportJson={() => {
              exportAsJson(buildPromptState(), diagnostics);
              showToast('Archivo .json exportado');
            }}
            onExportPdf={() => {
              exportAsPdf(buildPromptState(), diagnostics, exportLang);
              showToast('Archivo .pdf exportado');
            }}
            canExport={Boolean(optimized.trim())}
          />
        </div>
      </main>

      {/* Modals */}
      <TemplatesModal
        isOpen={activeModal === 'templates'}
        onClose={() => setActiveModal('studio')}
        onSelectTemplate={handleLoadTemplate}
      />

      <VariablesModal
        isOpen={activeModal === 'variables'}
        onClose={() => setActiveModal('studio')}
        variables={variables}
        onAddVariable={handleAddVariable}
        onUpdateVariable={handleUpdateVariable}
        onDeleteVariable={handleDeleteVariable}
        onInsertPlaceholder={handleInsertPlaceholder}
      />

      <HistoryModal
        isOpen={activeModal === 'history'}
        onClose={() => setActiveModal('studio')}
        snapshots={snapshots}
        onRestore={handleRestoreSnapshot}
        onDelete={(id) => {
          setSnapshots((prev) => prev.filter((s) => s.id !== id));
          showToast('Versión eliminada');
        }}
        onClearAll={() => {
          setSnapshots([]);
          showToast('Historial vaciado');
        }}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700 dark:text-slate-300">PromptForge</span>
            <span aria-hidden="true">·</span>
            <span>
              Desarrollado por{' '}
              <a
                href="mailto:hp1crm@protonmail.com"
                title="Enviar correo a hp1crm@protonmail.com"
                className="font-semibold text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-600 dark:text-slate-200 dark:decoration-slate-700 dark:hover:text-blue-400"
              >
                HP1CRM
              </a>
            </span>
          </div>
          <span className="tabular-nums">Estudio de Prompt Engineering · 2026</span>
        </div>
      </footer>

      {/* Accessible toast notification */}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50">
        {toastMessage && (
          <div className="rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-slate-700 dark:bg-slate-100 dark:text-slate-900">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
