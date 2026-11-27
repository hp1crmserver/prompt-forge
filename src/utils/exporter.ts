import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import type { DiagnosticResult, PromptState } from '../types/prompt';

export type ExportLanguage = 'es' | 'en' | 'both';

export function buildFilename(originalPrompt: string, ext: 'txt' | 'md' | 'json' | 'pdf'): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  const rawSlug = originalPrompt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join('-');

  const slug = rawSlug || 'prompt';
  return `promptforge-${slug}-${dateStr}.${ext}`;
}

export function exportAsTxt(state: PromptState, lang: ExportLanguage = 'both'): void {
  const lines: string[] = [
    `PROMPTFORGE — EXPORTACIÓN DE PROMPT`,
    `Motor: ${state.engine.toUpperCase()} | Puntuación: ${state.score}/100 | Fecha: ${new Date(state.timestamp).toLocaleString('es-ES')}`,
    `================================================================`,
    '',
  ];

  if (lang === 'es' || lang === 'both') {
    lines.push('--- PROMPT OPTIMIZADO (ES) ---', '', state.optimized || '(Vacío)', '');
  }

  if (lang === 'en' || lang === 'both') {
    lines.push('--- OPTIMIZED PROMPT (EN) ---', '', state.translated || '(Empty)', '');
  }

  if (state.variables.length > 0) {
    lines.push('--- VARIABLES ---');
    for (const v of state.variables) {
      const val = v.value || v.defaultValue || '(sin valor)';
      lines.push(`• {{${v.name}}} [${v.scope} · ${v.type}${v.required ? ' · obligatoria' : ''}]: ${val}`);
    }
    lines.push('');
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  saveAs(blob, buildFilename(state.original, 'txt'));
}

export function exportAsMarkdown(state: PromptState, lang: ExportLanguage = 'both'): void {
  const lines: string[] = [
    `# PromptForge — Prompt Optimizado`,
    '',
    `- **Motor:** \`${state.engine}\``,
    `- **Calidad:** ${state.score}/100`,
    `- **Fecha:** ${new Date(state.timestamp).toISOString()}`,
    '',
  ];

  if (lang === 'es' || lang === 'both') {
    lines.push(`## Prompt Optimizado (Español)`, '', state.optimized || '_Vacío_', '');
  }

  if (lang === 'en' || lang === 'both') {
    lines.push(`## Optimized Prompt (English)`, '', state.translated || '_Empty_', '');
  }

  if (state.variables.length > 0) {
    lines.push(
      `## Variables Configuradas`,
      '',
      `| Variable | Ámbito | Tipo | Obligatoria | Valor | Descripción |`,
      `| :--- | :--- | :--- | :--- | :--- | :--- |`
    );
    for (const v of state.variables) {
      const val = (v.value || v.defaultValue || '—').replace(/\|/g, '\\|');
      const desc = (v.description || '—').replace(/\|/g, '\\|');
      lines.push(
        `| \`{{${v.name}}}\` | ${v.scope} | ${v.type} | ${v.required ? 'Sí' : 'No'} | ${val} | ${desc} |`
      );
    }
    lines.push('');
  }

  lines.push(`## Prompt Original`, '', '```text', state.original || '', '```', '');

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  saveAs(blob, buildFilename(state.original, 'md'));
}

export function exportAsJson(state: PromptState, diagnostics: DiagnosticResult): void {
  const payload = {
    original: state.original,
    optimized: state.optimized,
    translated: state.translated,
    engine: state.engine,
    variables: state.variables,
    metadata: {
      score: state.score,
      charCount: diagnostics.charCount,
      wordCount: diagnostics.wordCount,
      estimatedTokens: diagnostics.estimatedTokens,
      criteria: diagnostics.criteria.map((c) => ({
        id: c.id,
        label: c.label,
        score: c.score,
        maxScore: c.maxScore,
      })),
      generator: 'PromptForge',
    },
    timestamp: new Date(state.timestamp).toISOString(),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  saveAs(blob, buildFilename(state.original, 'json'));
}

export function exportAsPdf(
  state: PromptState,
  diagnostics: DiagnosticResult,
  lang: ExportLanguage = 'both'
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  const writeSectionHeading = (title: string) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(37, 99, 235);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
  };

  const writeWrappedBody = (content: string, mono = false) => {
    doc.setFont(mono ? 'courier' : 'helvetica', 'normal');
    doc.setFontSize(mono ? 9.2 : 10);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(content || '(Vacío)', maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 14;
    }
    y += 10;
  };

  // Document header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text('PromptForge — Especificación de Prompt', margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Motor: ${state.engine.toUpperCase()}  |  Calidad: ${state.score}/100  |  Tokens estimados: ~${diagnostics.estimatedTokens}  |  Fecha: ${new Date(state.timestamp).toLocaleDateString('es-ES')}`,
    margin,
    y
  );
  y += 24;

  if (lang === 'es' || lang === 'both') {
    writeSectionHeading('PROMPT OPTIMIZADO (ESPAÑOL)');
    writeWrappedBody(state.optimized, true);
  }

  if (lang === 'en' || lang === 'both') {
    writeSectionHeading('OPTIMIZED PROMPT (ENGLISH)');
    writeWrappedBody(state.translated, true);
  }

  if (state.variables.length > 0) {
    writeSectionHeading('VARIABLES CONFIGURADAS');
    for (const v of state.variables) {
      const val = v.value || v.defaultValue || '—';
      writeWrappedBody(
        `{{${v.name}}} (${v.scope}, ${v.type}${v.required ? ', obligatoria' : ''}): ${val}`,
        false
      );
    }
  }

  writeSectionHeading('PROMPT ORIGINAL');
  writeWrappedBody(state.original, false);

  doc.save(buildFilename(state.original, 'pdf'));
}
