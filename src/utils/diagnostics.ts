import type {
  DiagnosticCriterion,
  DiagnosticIssue,
  DiagnosticResult,
  EngineId,
} from '../types/prompt';

const ROLE_PATTERNS =
  /\b(actúa como|eres un|eres una|como experto|rol:|role:|arquitecto|consultor|especialista|redactor|diseñador|analista|ingeniero|director|profesor|abogado|médico|estratega|fotógrafo)\b/i;

const ACTION_VERBS =
  /\b(crea|genera|redacta|analiza|diseña|resume|traduce|refactoriza|audita|estructura|propón|evalúa|explica|compara|planifica|desarrolla|escribe|optimiza|extrae|clasifica|fotografía|ilustra|dibuja|renderiza)\b/i;

const CONTEXT_PATTERNS =
  /\b(contexto|para una?|dirigido a|audiencia|público|mercado|empresa|escenario|situación|objetivo|producto|cliente|usuario|sector|entorno|presupuesto|periodo|trimestre|enfocado en|considerando|sobre)\b/i;

const INSTRUCTION_PATTERNS =
  /\b(paso a paso|pasos|instrucciones|incluye|considera|estructura|divide|ordena|enumera|primero|luego|finalmente|identifica|detecta|formula|presenta|entrega)\b/i;

const CONSTRAINT_PATTERNS =
  /\b(evita|no uses|sin |límite|máximo|mínimo|restricci|prohibido|únicamente|solo |estrictamente|nunca|debe tener|no incluyas|excluye|latencia|presupuesto|palabras|caracteres)\b/i;

const FORMAT_PATTERNS =
  /\b(formato|json|markdown|tabla|lista|viñetas|xml|csv|html|sql|código|secciones|titular|esquema|plantilla|aspect ratio|--ar|16:9|4:3|1:1|en español|en inglés|párrafos)\b/i;

const EXAMPLE_PATTERNS =
  /\b(ejemplo|ejemplos|por ejemplo|como referencia|estilo similar a|few-shot|muestra|caso de uso|input:|output:)\b/i;

const AMBIGUOUS_WORDS =
  /\b(algo|cosa|cosas|bueno|buena|bonito|bonita|mejor|rápido|interesante|genial|etc\.?|varios|normal|lo que sea|hazlo bien)\b/gi;

const FILLER_WORDS =
  /\b(por favor|si puedes|me gustaría que|quisiera que|básicamente|en realidad|o sea|digamos|la verdad es que|si no es molestia)\b/gi;

export function extractVariableNames(text: string): string[] {
  const matches = text.matchAll(/\{\{\s*([a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ-]+)\s*\}\}/g);
  const seen = new Set<string>();
  for (const m of matches) {
    if (m[1]) {
      seen.add(m[1].trim());
    }
  }
  return Array.from(seen);
}

export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const words = trimmed.split(/\s+/).length;
  return Math.max(1, Math.ceil(words * 1.32 + trimmed.length / 22));
}

export function analyzePrompt(rawText: string, engine: EngineId): DiagnosticResult {
  const text = rawText.trim();
  const charCount = rawText.length;
  const wordCount = text ? text.split(/\s+/).length : 0;
  const estimatedTokens = estimateTokens(rawText);
  const detectedVarNames = extractVariableNames(rawText);

  if (!text) {
    const emptyCriteria: DiagnosticCriterion[] = [
      { id: 'role', label: 'Rol / Persona', score: 0, maxScore: 15, status: 'fail', tip: 'Define quién ejecuta la tarea.' },
      { id: 'goal', label: 'Objetivo y acción', score: 0, maxScore: 20, status: 'fail', tip: 'Empieza con un verbo de acción concreto.' },
      { id: 'context', label: 'Contexto y audiencia', score: 0, maxScore: 20, status: 'fail', tip: 'Indica para quién y en qué escenario.' },
      { id: 'instructions', label: 'Instrucciones', score: 0, maxScore: 15, status: 'fail', tip: 'Desglosa criterios o pasos.' },
      { id: 'constraints', label: 'Restricciones', score: 0, maxScore: 15, status: 'fail', tip: 'Marca límites, exclusiones o tono.' },
      { id: 'format', label: 'Formato y ejemplos', score: 0, maxScore: 15, status: 'fail', tip: 'Especifica salida esperada o referencia.' },
    ];
    return {
      totalScore: 0,
      criteria: emptyCriteria,
      issues: [],
      charCount: 0,
      wordCount: 0,
      estimatedTokens: 0,
      detectedVarNames: [],
    };
  }

  const hasRole = ROLE_PATTERNS.test(text);
  const hasAction = ACTION_VERBS.test(text);
  const hasContext = CONTEXT_PATTERNS.test(text) || wordCount >= 18;
  const hasInstructions = INSTRUCTION_PATTERNS.test(text) || text.includes(',') || text.includes('.');
  const hasConstraints = CONSTRAINT_PATTERNS.test(text);
  const hasFormat = FORMAT_PATTERNS.test(text);
  const hasExamples = EXAMPLE_PATTERNS.test(text);
  const ambiguousMatches = text.match(AMBIGUOUS_WORDS) ?? [];
  const fillerMatches = text.match(FILLER_WORDS) ?? [];
  const isVerbose = (charCount > 1050 && !text.includes('\n')) || fillerMatches.length >= 3;

  // For Midjourney, role is visual style/medium instead of persona
  const roleScore =
    engine === 'midjourney'
      ? /\b(fotografía|render|ilustración|pintura|cinematografía|editorial|3d|estilo|óleo)\b/i.test(text)
        ? 15
        : 5
      : hasRole
        ? 15
        : 0;

  const goalScore = hasAction ? (wordCount >= 8 ? 20 : 14) : wordCount >= 6 ? 10 : 4;
  const contextScore =
    (CONTEXT_PATTERNS.test(text) ? 14 : 0) + (wordCount >= 15 ? 6 : wordCount >= 8 ? 3 : 0);
  const instrScore =
    (INSTRUCTION_PATTERNS.test(text) ? 11 : 4) + (text.split(/[,.;\n]/).filter(Boolean).length >= 3 ? 4 : 0);
  const constraintScore = hasConstraints ? 15 : 0;
  const formatScore = (hasFormat ? 10 : 0) + (hasExamples ? 5 : 0);

  let rawTotal = roleScore + goalScore + contextScore + instrScore + constraintScore + formatScore;
  if (ambiguousMatches.length > 0) {
    rawTotal = Math.max(0, rawTotal - Math.min(12, ambiguousMatches.length * 4));
  }
  if (isVerbose) {
    rawTotal = Math.max(0, rawTotal - 6);
  }
  const totalScore = Math.min(100, Math.max(0, Math.round(rawTotal)));

  const criteria: DiagnosticCriterion[] = [
    {
      id: 'role',
      label: engine === 'midjourney' ? 'Medio y dirección visual' : 'Rol / Persona',
      score: roleScore,
      maxScore: 15,
      status: roleScore >= 12 ? 'ok' : roleScore > 0 ? 'warn' : 'fail',
      tip:
        engine === 'midjourney'
          ? 'Indica medio visual (ej. fotografía editorial, render 3D).'
          : 'Asigna un perfil experto al modelo.',
    },
    {
      id: 'goal',
      label: 'Objetivo y acción',
      score: goalScore,
      maxScore: 20,
      status: goalScore >= 16 ? 'ok' : goalScore >= 10 ? 'warn' : 'fail',
      tip: 'Usa un verbo imperativo claro y un entregable concreto.',
    },
    {
      id: 'context',
      label: 'Contexto y audiencia',
      score: Math.min(20, contextScore),
      maxScore: 20,
      status: contextScore >= 16 ? 'ok' : contextScore >= 8 ? 'warn' : 'fail',
      tip: 'Describe público, producto, sector o situación.',
    },
    {
      id: 'instructions',
      label: 'Instrucciones',
      score: Math.min(15, instrScore),
      maxScore: 15,
      status: instrScore >= 11 ? 'ok' : 'warn',
      tip: 'Añade pasos o criterios específicos a evaluar.',
    },
    {
      id: 'constraints',
      label: 'Restricciones',
      score: constraintScore,
      maxScore: 15,
      status: constraintScore >= 12 ? 'ok' : 'fail',
      tip: 'Define qué evitar, límites de longitud o reglas estrictas.',
    },
    {
      id: 'format',
      label: 'Formato y ejemplos',
      score: formatScore,
      maxScore: 15,
      status: formatScore >= 10 ? 'ok' : formatScore > 0 ? 'warn' : 'fail',
      tip: 'Especifica formato (Markdown, JSON, tabla) y referencias.',
    },
  ];

  const issues: DiagnosticIssue[] = [];

  if (roleScore === 0) {
    issues.push({
      id: 'missing_role',
      title: 'Falta de rol o especialidad',
      detail: 'No se define desde qué perspectiva experta debe responder la IA.',
      severity: 'high',
      fixLabel: 'Añadir rol',
      fixSnippet: 'Actúa como un especialista senior en la materia.',
    });
  }

  if (contextScore < 12) {
    issues.push({
      id: 'missing_context',
      title: 'Contexto insuficiente',
      detail: 'Falta especificar audiencia, entorno, sector o finalidad de uso.',
      severity: 'high',
      fixLabel: 'Añadir contexto',
      fixSnippet: 'Dirigido a {{publico_objetivo}} dentro del contexto de {{contexto_proyecto}}.',
    });
  }

  if (!hasFormat) {
    issues.push({
      id: 'missing_format',
      title: 'Sin formato de salida definido',
      detail: 'El modelo puede devolver un bloque de texto difícil de aprovechar.',
      severity: 'medium',
      fixLabel: 'Definir formato',
      fixSnippet:
        engine === 'midjourney'
          ? 'Composición minimalista, luz suave de estudio, lente 50mm, --ar 16:9.'
          : 'Entrega la respuesta en Markdown estructurado con viñetas accionables y tabla resumen.',
    });
  }

  if (!hasConstraints) {
    issues.push({
      id: 'missing_constraints',
      title: 'Faltan restricciones o límites',
      detail: 'Sin límites explícitos suelen aparecer rellenos, clichés o desviaciones.',
      severity: 'medium',
      fixLabel: 'Añadir límites',
      fixSnippet: 'Evita generalidades, no inventes datos no verificados y mantén un tono directo.',
    });
  }

  if (!hasExamples && engine !== 'midjourney') {
    issues.push({
      id: 'missing_examples',
      title: 'Sin ejemplos o referencia (opcional)',
      detail: 'Incluir un caso de referencia mejora drásticamente la consistencia.',
      severity: 'low',
      fixLabel: 'Añadir referencia',
      fixSnippet: 'Incluye un ejemplo breve de aplicación práctica al final.',
    });
  }

  if (ambiguousMatches.length > 0) {
    const sample = Array.from(new Set(ambiguousMatches.map((w) => w.toLowerCase()))).slice(0, 3);
    issues.push({
      id: 'ambiguity',
      title: 'Términos ambiguos detectados',
      detail: `Expresiones vagas (${sample.join(', ')}) reducen la precisión del resultado.`,
      severity: 'medium',
      fixLabel: 'Precisar criterios',
      fixSnippet: 'Con criterios cuantificables y entregables concretos.',
    });
  }

  if (isVerbose) {
    issues.push({
      id: 'verbosity',
      title: 'Verbosidad excesiva o muletillas',
      detail: 'Hay frases de cortesía o párrafos densos sin saltos de estructura.',
      severity: 'low',
      fixLabel: 'Condensar',
      fixSnippet: '',
    });
  }

  return {
    totalScore,
    criteria,
    issues,
    charCount,
    wordCount,
    estimatedTokens,
    detectedVarNames,
  };
}
