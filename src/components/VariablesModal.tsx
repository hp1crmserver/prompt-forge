import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { Variable, VariableScope, VariableType } from '../types/prompt';

interface VariablesModalProps {
  isOpen: boolean;
  onClose: () => void;
  variables: Variable[];
  onAddVariable: (variable: Omit<Variable, 'id'>) => void;
  onUpdateVariable: (id: string, patch: Partial<Variable>) => void;
  onDeleteVariable: (id: string) => void;
  onInsertPlaceholder: (name: string) => void;
}

export function VariablesModal({
  isOpen,
  onClose,
  variables,
  onAddVariable,
  onUpdateVariable,
  onDeleteVariable,
  onInsertPlaceholder,
}: VariablesModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<VariableType>('text');
  const [defaultValue, setDefaultValue] = useState('');
  const [description, setDescription] = useState('');
  const [required, setRequired] = useState(true);
  const [scope, setScope] = useState<VariableScope>('generic');
  const [optionsText, setOptionsText] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_áéíóúñ-]/g, '');

    if (!cleanName) {
      setError('Introduce un nombre válido para la variable (sin espacios).');
      return;
    }

    if (variables.some((v) => v.name === cleanName)) {
      setError(`La variable {{${cleanName}}} ya existe.`);
      return;
    }

    const parsedOptions =
      type === 'list'
        ? optionsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

    const initialVal =
      type === 'boolean'
        ? defaultValue === 'false'
          ? 'false'
          : 'true'
        : defaultValue.trim() || (parsedOptions?.[0] ?? '');

    onAddVariable({
      name: cleanName,
      type,
      value: initialVal,
      defaultValue: initialVal,
      required,
      description: description.trim() || 'Variable personalizada del prompt.',
      scope,
      options: parsedOptions,
    });

    setName('');
    setDefaultValue('');
    setDescription('');
    setOptionsText('');
    setError('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="variables-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2
              id="variables-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Gestor de Variables
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Define variables genéricas {'{{nombre}}'} y parámetros específicos del motor activo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestor de variables"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-6 space-y-6">
          <form
            onSubmit={handleCreate}
            className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 space-y-4"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Nueva variable
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nombre (clave)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="ej. publico_objetivo"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tipo de dato
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as VariableType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="text">Texto</option>
                  <option value="number">Número</option>
                  <option value="list">Lista de opciones</option>
                  <option value="boolean">Booleano (sí/no)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ámbito
                </label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as VariableScope)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="generic">Genérica (plantilla)</option>
                  <option value="engine">Específica del motor</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Valor por defecto
                </label>
                {type === 'boolean' ? (
                  <select
                    value={defaultValue || 'true'}
                    onChange={(e) => setDefaultValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="true">Verdadero (true)</option>
                    <option value="false">Falso (false)</option>
                  </select>
                ) : (
                  <input
                    type={type === 'number' ? 'number' : 'text'}
                    value={defaultValue}
                    onChange={(e) => setDefaultValue(e.target.value)}
                    placeholder="Valor inicial..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Descripción
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Para qué sirve esta variable..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {type === 'list' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Opciones separadas por coma
                </label>
                <input
                  type="text"
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  placeholder="Opción A, Opción B, Opción C"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={required}
                  onChange={(e) => setRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Variable obligatoria</span>
              </label>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Añadir variable</span>
              </button>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
          </form>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Variables activas ({variables.length})
            </h3>
            {variables.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No hay variables configuradas todavía. Crea una arriba o escribe {'{{nombre}}'} en el prompt.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {variables.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <code className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {`{{${v.name}}}`}
                        </code>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          {v.scope === 'generic' ? 'Genérica' : 'Motor'}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{v.type}</span>
                        {v.required && (
                          <>
                            <span className="text-slate-400" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-medium text-amber-700 dark:text-amber-400">
                              Obligatoria
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {v.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onInsertPlaceholder(v.name);
                          onClose();
                        }}
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Insertar en prompt
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateVariable(v.id, { required: !v.required })
                        }
                        className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        {v.required ? 'Hacer opcional' : 'Hacer obligatoria'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteVariable(v.id)}
                        aria-label={`Eliminar variable ${v.name}`}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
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
    </div>
  );
}
