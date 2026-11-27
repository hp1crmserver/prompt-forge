// Local deterministic Spanish -> English prompt translator + optional external API client

const HEADING_MAP: Array<[RegExp, string]> = [
  [/^### ROL DEL SISTEMA$/gm, '### SYSTEM ROLE'],
  [/^### ROL Y ENFOQUE ANALÍTICO$/gm, '### ROLE & ANALYTICAL FOCUS'],
  [/^### ROL DE INVESTIGACIÓN$/gm, '### RESEARCH ROLE'],
  [/^### ROL$/gm, '### ROLE'],
  [/^### OBJETIVO DE BÚSQUEDA$/gm, '### SEARCH OBJECTIVE'],
  [/^### OBJETIVO$/gm, '### OBJECTIVE'],
  [/^### CONTEXTO Y ENTRADA$/gm, '### CONTEXT & INPUT'],
  [/^### PARÁMETROS DE FUENTES$/gm, '### SOURCE PARAMETERS'],
  [/^### CONTEXTO/gm, '### CONTEXT'],
  [/^### INSTRUCCIONES DE RESOLUCIÓN$/gm, '### RESOLUTION INSTRUCTIONS'],
  [/^### INSTRUCCIONES$/gm, '### INSTRUCTIONS'],
  [/^### RESTRICCIONES$/gm, '### CONSTRAINTS'],
  [/^### FORMATO DE SALIDA$/gm, '### OUTPUT FORMAT'],
  [/^### EJEMPLOS$/gm, '### EXAMPLES'],
  [/^### MODO LOOP \(ITERACIONES: ([^)]+)\)$/gm, '### LOOP MODE (ITERATIONS: $1)'],
  [/^### MODO LOOP \(VARIACIONES: ([^)]+)\)$/gm, '### LOOP MODE (VARIATIONS: $1)'],
  [/^### MODO LOOP \(REFINAMIENTO: ([^)]+)\)$/gm, '### LOOP MODE (REFINEMENT: $1)'],
  [/^### Descripción Narrativa de Escena \(Flux \/ DALL·E 3\)$/gm, '### Narrative Scene Description (Flux / DALL·E 3)'],
  [/^### Especificación de Tipografía y Detalle$/gm, '### Typography & Detail Specification'],
  [/^### Sujeto y Escena Principal$/gm, '### Main Subject & Scene'],
  [/^### Dirección Visual y Técnica$/gm, '### Visual & Technical Direction'],
  [/^### Prompt Listo para Render$/gm, '### Render-Ready Prompt'],
];

const PHRASE_MAP: Array<[RegExp, string]> = [
  [/Ejecuta un bucle de mejora controlada de ([^\s]+) iteraciones antes de responder:/gi, 'Execute a controlled improvement loop of $1 iterations before responding:'],
  [/Ejecuta un ciclo iterativo de hasta ([^\s]+) iteraciones internas antes de emitir la entrega final:/gi, 'Execute an iterative cycle of up to $1 internal iterations before emitting the final deliverable:'],
  [/1\. Iteración 1: produce la primera solución completa\./gi, '1. Iteration 1: produce the initial complete solution.'],
  [/2\. Iteraciones 2 a ([^\s:]+): evalúa fallos, lagunas de contexto o incumplimientos de restricciones y corrígelos progresivamente\./gi, '2. Iterations 2 to $1: evaluate flaws, context gaps, or constraint violations and fix them progressively.'],
  [/3\. Criterio de salida: entrega únicamente la versión final consolidada tras completar las ([^\s]+) iteraciones\./gi, '3. Exit criterion: output only the final consolidated version after completing all $1 iterations.'],
  [/1\. Genera un borrador inicial completo en la iteración 1\./gi, '1. Generate a complete initial draft in iteration 1.'],
  [/2\. En cada iteración siguiente \(hasta completar ([^)]+)\), audita huecos lógicos, ambigüedades y cumplimiento de restricciones\./gi, '2. In each subsequent iteration (up to $1), audit logical gaps, ambiguities, and constraint compliance.'],
  [/3\. Refina el resultado conservando únicamente la versión más sólida de la iteración ([^\s]+)\./gi, '3. Refine the output keeping only the strongest version from iteration $1.'],
  [/Ventana temporal prioritaria/gi, 'Priority time window'],
  [/Prioridad de fuentes/gi, 'Source priority'],
  [/Cita cada afirmación cuantitativa con su fuente primaria\./gi, 'Cite every quantitative claim with its primary source.'],
  [/Distingue claramente hechos verificados de proyecciones\./gi, 'Clearly distinguish verified facts from projections.'],
  [/Empieza directamente con la respuesta, sin saludos ni preámbulos\./gi, 'Start directly with the answer, without greetings or preamble.'],
  [/Cero relleno corporativo; incluye al menos un contraargumento sólido\./gi, 'Zero corporate filler; include at least one solid counterargument.'],
  [/Verifica casos límite y consistencia lógica antes de concluir\./gi, 'Verify edge cases and logical consistency before concluding.'],
  [/Temperatura conceptual sugerida/gi, 'Suggested conceptual temperature'],
  [/Estrategia de contexto/gi, 'Context strategy'],
  [/Contexto largo detallado/gi, 'Detailed long context'],
  [/Resumen ejecutivo/gi, 'Executive summary'],
  [/Base documental completa/gi, 'Complete document base'],
  [/Directo, riguroso y sin preámbulos/gi, 'Direct, rigorous, and without preamble'],
  [/Didáctico y cercano/gi, 'Didactic and approachable'],
  [/Ejecutivo conciso/gi, 'Concise executive'],
  [/Técnico exhaustivo/gi, 'Exhaustive technical'],
  [/Tono editorial/gi, 'Editorial tone'],
  [/Tono requerido/gi, 'Required tone'],
  [/Formato esperado/gi, 'Expected format'],
  [/Formato requerido/gi, 'Required format'],
  [/Markdown estructurado/gi, 'Structured Markdown'],
  [/JSON estricto/gi, 'Strict JSON'],
  [/Tabla comparativa/gi, 'Comparison table'],
  [/Texto plano/gi, 'Plain text'],
  [/Razona paso a paso internamente antes de redactar la respuesta final\./gi, 'Reason step by step internally before writing the final response.'],
  [/Aplica razonamiento paso a paso verificando consistencia antes de entregar el resultado final\./gi, 'Apply step-by-step reasoning and verify consistency before delivering the final output.'],
  [/Modalidad de entrada/gi, 'Input modality'],
  [/Solo texto/gi, 'Text only'],
  [/Texto \+ Imagen \/ Captura/gi, 'Text + Image / Screenshot'],
  [/Documento PDF largo/gi, 'Long PDF document'],
  [/Criterio de veracidad \(Grounding\)/gi, 'Grounding policy'],
  [/Solo hechos verificables del contexto/gi, 'Only verifiable facts from context'],
  [/Búsqueda web \/ citas externas/gi, 'Web search / external citations'],
  [/Exploración creativa abierta/gi, 'Open creative exploration'],
  [/Nivel de detalle/gi, 'Detail level'],
  [/Estructurado con viñetas accionables/gi, 'Structured with actionable bullet points'],
  [/Idioma de respuesta/gi, 'Response language'],
  [/Español neutro profesional/gi, 'Professional neutral Spanish'],
  [/Inglés internacional/gi, 'International English'],
  [/Si falta información crítica en la entrada, indícalo explícitamente antes de asumir datos\./gi, 'If critical information is missing from the input, explicitly state it before making assumptions.'],
  [/Adapta el nivel de detalle, vocabulario y enfoque al caso de uso planteado en la petición original, priorizando aplicabilidad inmediata\./gi, 'Adapt the detail level, vocabulary, and framing to the original request, prioritizing immediate applicability.'],
  [/Analiza el núcleo del requerimiento y desglosa los puntos clave en orden lógico\./gi, 'Analyze the core requirement and break down key points in logical order.'],
  [/Desarrolla cada apartado con criterios concretos, verificables y accionables\./gi, 'Develop each section with concrete, verifiable, and actionable criteria.'],
  [/Revisa la coherencia interna antes de emitir la versión final\./gi, 'Review internal coherence before emitting the final version.'],
  [/Justifica brevemente las decisiones clave con criterios medibles\./gi, 'Briefly justify key decisions using measurable criteria.'],
  [/Cierra con próximos pasos concretos o recomendaciones de implementación\./gi, 'Close with concrete next steps or implementation recommendations.'],
  [/Evita introducciones vacías, muletillas genéricas o afirmaciones sin sustento\./gi, 'Avoid empty introductions, generic filler phrases, or unsupported claims.'],
  [/No inventes datos, cifras ni fuentes que no estén explícitamente respaldados\./gi, 'Do not fabricate data, figures, or sources that are not explicitly supported.'],
  [/Presenta la salida con encabezados claros y listas escaneables\./gi, 'Present the output with clear headings and scannable lists.'],
  [/Estructura la respuesta en Markdown limpio con secciones claras, viñetas concretas y resumen final\./gi, 'Structure the response in clean Markdown with clear sections, concrete bullets, and a final summary.'],
  [/Entrada de referencia → Diagnóstico breve \(2 líneas\) \+ Plan estructurado en 3 acciones con métrica objetivo\./gi, 'Reference input → Brief diagnosis (2 lines) + Structured 3-action plan with target metric.'],
  [/Arquitecto de Software Senior especializado en código limpio, tipado estricto y rendimiento/gi, 'Senior Software Architect specializing in clean code, strict typing, and performance'],
  [/Director de Estrategia de Marketing Digital y Growth orientado a métricas/gi, 'Metrics-driven Director of Digital Marketing & Growth Strategy'],
  [/Copywriter Senior de Conversión especializado en claridad y propuesta de valor/gi, 'Senior Conversion Copywriter specializing in clarity and value proposition'],
  [/Analista de Datos y Estrategia Cuantitativa experto en síntesis ejecutiva/gi, 'Data Analyst & Quantitative Strategist expert in executive synthesis'],
  [/Product Designer Senior especializado en usabilidad y arquitectura de información/gi, 'Senior Product Designer specializing in usability and information architecture'],
  [/Asesor Legal Corporativo especializado en redacción clara y cumplimiento normativo/gi, 'Corporate Legal Counsel specializing in plain-language drafting and compliance'],
  [/Especialista Senior con criterio técnico, rigor editorial y enfoque práctico/gi, 'Senior Specialist with technical judgment, editorial rigor, and practical focus'],
  [/Consultor Senior Especializado/gi, 'Specialized Senior Consultant'],
  [/Fotografía editorial minimalista/gi, 'Minimalist editorial photography'],
  [/Render 3D industrial de estudio/gi, 'Industrial 3D studio render'],
  [/Ilustración vectorial limpia/gi, 'Clean vector illustration'],
  [/Cinematografía analógica 35mm/gi, '35mm analog cinematography'],
  [/Luz natural suave lateral de estudio/gi, 'Soft natural studio side lighting'],
  [/Hora dorada cinematográfica/gi, 'Cinematic golden hour lighting'],
  [/Iluminación de contorno \(rim light\)/gi, 'Studio rim lighting'],
  [/Luz difusa nublada/gi, 'Soft overcast diffused lighting'],
  [/enfoque nítido/gi, 'sharp focus'],
  [/composición limpia de alta precisión/gi, 'clean high-precision composition'],
  [/alta definición en texturas, profundidad espacial equilibrada, gradación cromática limpia/gi, 'high-definition textures, balanced spatial depth, clean color grading'],
  [/Iluminación:/gi, 'Lighting:'],
  [/Cámara y óptica:/gi, 'Camera & lens:'],
  [/Composición:/gi, 'Composition:'],
  [/Estilo:/gi, 'Style:'],
  [/Alcance:/gi, 'Scope:'],
];

const WORD_MAP: Record<string, string> = {
  actúa: 'act',
  como: 'as',
  crea: 'create',
  genera: 'generate',
  redacta: 'write',
  analiza: 'analyze',
  diseña: 'design',
  resume: 'summarize',
  traduce: 'translate',
  refactoriza: 'refactor',
  audita: 'audit',
  propone: 'propose',
  evalúa: 'evaluate',
  explica: 'explain',
  compara: 'compare',
  planifica: 'plan',
  desarrolla: 'develop',
  optimiza: 'optimize',
  identifica: 'identify',
  detecta: 'detect',
  formula: 'formulate',
  presenta: 'present',
  incluye: 'include',
  evita: 'avoid',
  estrategia: 'strategy',
  lanzamiento: 'launch',
  dirigida: 'targeted',
  dirigido: 'targeted',
  presupuesto: 'budget',
  mensual: 'monthly',
  canales: 'channels',
  prioritarios: 'priority',
  calendario: 'calendar',
  días: 'days',
  métricas: 'metrics',
  medibles: 'measurable',
  tácticas: 'tactics',
  genéricas: 'generic',
  módulo: 'module',
  considerando: 'considering',
  cuellos: 'bottlenecks',
  botella: 'neck',
  pruebas: 'tests',
  unitarias: 'unit',
  textos: 'copy',
  enfocado: 'focused',
  tono: 'tone',
  claro: 'clear',
  directo: 'direct',
  basado: 'based',
  beneficios: 'benefits',
  entrega: 'deliver',
  titular: 'headline',
  subtítulo: 'subheadline',
  bloques: 'blocks',
  valor: 'value',
  llamada: 'call',
  acción: 'action',
  palabras: 'words',
  vacías: 'empty',
  fotografía: 'photography',
  comercial: 'commercial',
  sobre: 'on',
  superficie: 'surface',
  sombras: 'shadows',
  suaves: 'soft',
  naturales: 'natural',
  paleta: 'palette',
  neutra: 'neutral',
  cálida: 'warm',
  máximo: 'maximum',
  nivel: 'level',
  detalle: 'detail',
  texturas: 'textures',
  datos: 'data',
  retención: 'retention',
  durante: 'during',
  caídas: 'drops',
  significativas: 'significant',
  cohorte: 'cohort',
  hipótesis: 'hypotheses',
  verificables: 'verifiable',
  tabla: 'table',
  ejecutiva: 'executive',
  impacto: 'impact',
  estimado: 'estimated',
  esfuerzo: 'effort',
  implementación: 'implementation',
  para: 'for',
  con: 'with',
  sin: 'without',
  una: 'a',
  un: 'a',
  los: 'the',
  las: 'the',
  del: 'of the',
  de: 'of',
  en: 'in',
  y: 'and',
  o: 'or',
  por: 'per',
  que: 'that',
  texto: 'text',
  marcas: 'watermarks',
  agua: '',
  desenfoque: 'blur',
  manos: 'hands',
  deformes: 'deformed',
  saturación: 'saturation',
  excesiva: 'excessive',
};

export function translatePromptLocal(spanishText: string): string {
  if (!spanishText.trim()) return '';

  // Protect {{variables}} and Midjourney flags like --ar 16:9
  const protectedTokens: string[] = [];
  let text = spanishText.replace(/(\{\{[^}]+\}\}|--(?:ar|style|v|no)\s+[^\n]+)/g, (match) => {
    const token = `__PF_TOK_${protectedTokens.length}__`;
    protectedTokens.push(match);
    return token;
  });

  for (const [pattern, replacement] of HEADING_MAP) {
    text = text.replace(pattern, replacement);
  }

  for (const [pattern, replacement] of PHRASE_MAP) {
    text = text.replace(pattern, replacement);
  }

  // Word-level fallback pass for remaining common Spanish prompt vocabulary
  text = text.replace(/\b([a-záéíóúñ]+)\b/gi, (word) => {
    const lower = word.toLowerCase();
    if (lower.startsWith('__pf_tok_')) return word;
    const mapped = WORD_MAP[lower];
    if (mapped === undefined) return word;
    if (!mapped) return '';
    // Preserve leading capitalization
    if (word[0] && word[0] === word[0].toUpperCase()) {
      return mapped.charAt(0).toUpperCase() + mapped.slice(1);
    }
    return mapped;
  });

  // Restore protected tokens
  text = text.replace(/__PF_TOK_(\d+)__/g, (_m, idx) => protectedTokens[Number(idx)] ?? '');

  return text.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

export async function translateWithLibreTranslate(
  text: string,
  endpointUrl: string
): Promise<string> {
  const cleanUrl = endpointUrl.trim().replace(/\/$/, '');
  if (!cleanUrl) {
    throw new Error('URL de LibreTranslate vacía.');
  }

  const response = await fetch(`${cleanUrl}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      q: text,
      source: 'es',
      target: 'en',
      format: 'text',
    }),
  });

  if (!response.ok) {
    throw new Error(`Error LibreTranslate (${response.status})`);
  }

  const data = (await response.json()) as { translatedText?: string };
  if (!data.translatedText) {
    throw new Error('LibreTranslate no devolvió texto traducido.');
  }
  return data.translatedText;
}
