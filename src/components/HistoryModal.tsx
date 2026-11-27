import { RotateCcw, Trash2, X } from 'lucide-react';
import { ENGINE_PRESETS } from '../data/engines';
import type { PromptSnapshot } from '../types/prompt';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapshots: PromptSnapshot[];
  onRestore: (snapshot: PromptSnapshot) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryModal({
  isOpen,
  onClose,
  snapshots,
  onRestore,
  onDelete,
  onClearAll,
}: HistoryModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="history-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Historial de Versiones
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Guardado localmente en este navegador (localStorage).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {snapshots.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                Vaciar historial
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar historial"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-6">
          {snapshots.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No hay versiones guardadas todavía
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Pulsa &laquo;Guardar versión&raquo; en la barra de herramientas para crear un punto de restauración.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {ENGINE_PRESETS[snap.state.engine].shortLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Calidad {snap.state.score}/100
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {new Date(snap.state.timestamp).toLocaleString('es-ES', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {snap.title}
                    </p>
                    <p className="line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                      {snap.state.original}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onRestore(snap);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restaurar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(snap.id)}
                      aria-label="Eliminar versión"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
