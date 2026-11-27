import { Check, Copy, Download, FileCode2, FileJson, FileText, Loader2 } from 'lucide-react';
import { estimateTokens } from '../utils/diagnostics';
import type { ExportLanguage } from '../utils/exporter';
import type { TranslationMode } from '../types/prompt';

interface TranslationExportColumnProps {
  translated: string;
  translationEnabled: boolean;
  translationMode: TranslationMode;
  onChangeTranslationMode: (mode: TranslationMode) => void;
  libreEndpoint: string;
  onChangeLibreEndpoint: (url: string) => void;
  isTranslating: boolean;
  translationError: string | null;
  onCopyTranslated: () => void;
  copiedEn: boolean;
  exportLang: ExportLanguage;
  onChangeExportLang: (lang: ExportLanguage) => void;
  onExportTxt: () => void;
  onExportMd: () => void;
  onExportJson: () => void;
  onExportPdf: () => void;
  canExport: boolean;
}

export function TranslationExportColumn({
  translated,
  translationEnabled,
  translationMode,
  onChangeTranslationMode,
  libreEndpoint,
  onChangeLibreEndpoint,
  isTranslating,
  translationError,
  onCopyTranslated,
  copiedEn,
  exportLang,
  onChangeExportLang,
  onExportTxt,
  onExportMd,
  onExportJson,
  onExportPdf,
  canExport,
}: TranslationExportColumnProps) {
  const enTokens = estimateTokens(translated);

  return (
    <section
      aria-label="Traducción al inglés y exportación"
      className="flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              03. Traducción ES → EN y Salida
            </h2>
            {isTranslating && (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-blue-600 dark:text-blue-400"
                aria-label="Traduciendo al inglés"
              />
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{translationEnabled ? 'Sincronización activa' : 'Traducción en pausa'}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>~{enTokens} tokens EN</span>
          </p>
        </div>

        <button
          type="button"
          disabled={!translated || !translationEnabled}
          onClick={onCopyTranslated}
          aria-label="Copiar versión traducida al inglés"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {copiedEn ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Copiado EN</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copiar EN</span>
            </>
          )}
        </button>
      </div>

      {/* Translation strategy */}
      <div className="space-y-2 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="translation-strategy-select"
            className="text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Motor de traducción:
          </label>
          <select
            id="translation-strategy-select"
            value={translationMode}
            onChange={(e) => onChangeTranslationMode(e.target.value as TranslationMode)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="local">Local Offline (instantáneo)</option>
            <option value="ai">IA Gemini (alta fidelidad)</option>
            <option value="libretranslate">LibreTranslate (endpoint)</option>
          </select>
        </div>

        {translationMode === 'libretranslate' && (
          <div>
            <label htmlFor="libre-endpoint" className="sr-only">
              URL de servidor LibreTranslate
            </label>
            <input
              id="libre-endpoint"
              type="url"
              value={libreEndpoint}
              onChange={(e) => onChangeLibreEndpoint(e.target.value)}
              placeholder="https://libretranslate.com"
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />
          </div>
        )}
      </div>

      {translationError && (
        <div
          role="alert"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {translationError}
        </div>
      )}

      {/* Translated English output */}
      <div className="studio-scroll flex-1 overflow-y-auto p-4">
        {!translationEnabled ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Traducción en pausa
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Activa &laquo;ES → EN&raquo; en la barra superior para sincronizar el prompt en inglés en tiempo real.
            </p>
          </div>
        ) : !translated.trim() ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Versión en inglés lista al escribir
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Se conservarán intactos los marcadores {'{{variable}}'}, etiquetas XML y parámetros.
            </p>
          </div>
        ) : (
          <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-slate-800 dark:text-slate-200">
            {translated}
          </pre>
        )}
      </div>

      {/* Export dock */}
      <div className="border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Exportar archivo
          </span>
          <select
            aria-label="Idioma de exportación"
            value={exportLang}
            onChange={(e) => onChangeExportLang(e.target.value as ExportLanguage)}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="both">Bilingüe (ES + EN)</option>
            <option value="es">Solo Español</option>
            <option value="en">Solo Inglés</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            disabled={!canExport}
            onClick={onExportTxt}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.txt</span>
          </button>

          <button
            type="button"
            disabled={!canExport}
            onClick={onExportMd}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.md</span>
          </button>

          <button
            type="button"
            disabled={!canExport}
            onClick={onExportJson}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.json</span>
          </button>

          <button
            type="button"
            disabled={!canExport}
            onClick={onExportPdf}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>.pdf</span>
          </button>
        </div>
      </div>
    </section>
  );
}
