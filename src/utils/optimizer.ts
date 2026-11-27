import type { EngineId, Variable } from '../types/prompt';

export interface OptimizeOptions {
  original: string;
  engine: EngineId;
  variables: Variable[];
  includeExamples: boolean;
  injectValues: boolean;
}

interface ParsedSections {
  role: string;
  goal: string;
  context: string;
  instructions: string[];
  constraints: string[];
  outputFormat: string;
  examples: string;
}

function getVarVal(variables: Variable[], name: string, fallback: string): string {
  const found = variables.find((v) => v.name === name);
  if (!found) return fallback;
  const val = found.value.trim() || found.defaultValue.trim();
  return val || fallback;
}

function getRawOrInterpolatedLoopToken(
  variables: Variable[],
  injectValues: boolean
): { loopActive: boolean; iterationExpr: string; numericCount: number } {
  const modeVal = getVarVal(variables, 'modo_loop', 'false');
  const rawIter = getVarVal(variables, 'iteraciones_loop', '3');
  const parsed = Math.max(1, Math.min(20, Number.parseInt(rawIter, 10) || 1));
  const loopActive = modeVal === 'true' && parsed >= 1;
  const iterationExpr = injectValues ? String(parsed) : '{{iteraciones_loop}}';
  return { loopActive, iterationExpr, numericCount: parsed };
}

function inferDomainRole(text: string): string {
  const lower = text.toLowerCase();
  if (/(código|typescript|javascript|python|react|api|sql|arquitect|bug|refactor|función|webhook)/i.test(lower)) {
    return 'Arquitecto de Software Senior especializado en código limpio, tipado estricto y rendimiento';
  }
  if (/(marketing|lanzamiento|campaña|seo|ads|embudo|kpi|cac|ltv|redes|marca)/i.test(lower)) {
    return 'Director de Estrategia de Marketing Digital y Growth orientado a métricas';
  }
  if (/(copy|landing|titular|email|venta|cta|anuncio|persuas|storytelling|texto)/i.test(lower)) {
    return 'Copywriter Senior de Conversión especializado en claridad y propuesta de valor';
  }
  if (/(análisis|datos|cohorte|financ|métrica|tabla|excel|csv|informe|estadíst|churn|retención)/i.test(lower)) {
    return 'Analista de Datos y Estrategia Cuantitativa experto en síntesis ejecutiva';
  }
  if (/(diseño|ux|ui|interfaz|producto|wireframe|usuario|accesibilidad)/i.test(lower)) {
    return 'Product Designer Senior especializado en usabilidad y arquitectura de información';
  }
  if (/(legal|contrato|cláusula|normativa|rgpd|privacidad)/i.test(lower)) {
    return 'Asesor Legal Corporativo especializado en redacción clara y cumplimiento normativo';
  }
  return 'Especialista Senior con criterio técnico, rigor editorial y enfoque práctico';
}

function cleanFillers(text: string): string {
  return text
    .replace(/\b(por favor|si puedes|me gustaría que|quisiera que|si no es molestia|básicamente)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function parseRawIntoSections(raw: string, engine: EngineId, variables: Variable[]): ParsedSections {
  const cleaned = cleanFillers(raw);
  const sentences = cleaned
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let detectedRole = '';
  let detectedContext = '';
  let detectedFormat = '';
  let detectedExamples = '';
  const constraints: string[] = [];
  const instructionCandidates: string[] = [];

  for (const sentence of sentences) {
    if (/^(actúa como|eres un|eres una|como experto|rol:)/i.test(sentence)) {
      detectedRole = sentence.replace(/^(actúa como|eres un|eres una|rol:)\s*/i, '').replace(/\.$/, '');
      continue;
    }
    if (/\b(evita|no uses|sin |prohibido|nunca|únicamente|excluye|límite|máximo|mínimo)\b/i.test(sentence)) {
      constraints.push(sentence.endsWith('.') ? sentence : `${sentence}.`);
      continue;
    }
    if (/\b(formato|entrega|presenta|json|markdown|tabla|xml|viñetas|lista|esquema)\b/i.test(sentence)) {
      detectedFormat = sentence.endsWith('.') ? sentence : `${sentence}.`;
      continue;
    }
    if (/\b(ejemplo|ejemplos|por ejemplo|referencia|few-shot)\b/i.test(sentence)) {
      detectedExamples = sentence;
      continue;
    }
    if (/\b(dirigido a|audiencia|contexto|para |enfocado en|presupuesto|durante|considerando)\b/i.test(sentence) && !detectedContext) {
      detectedContext = sentence.endsWith('.') ? sentence : `${sentence}.`;
      continue;
    }
    instructionCandidates.push(sentence);
  }

  const systemRoleVar = getVarVal(variables, 'system_role', '');
  const role =
    detectedRole ||
    (engine === 'openai' && systemRoleVar ? systemRoleVar : inferDomainRole(cleaned));

  const primarySentence = sentences[0] ?? cleaned;
  const goal = primarySentence
    ? primarySentence.charAt(0).toUpperCase() + primarySentence.slice(1)
    : 'Ejecutar la solicitud principal con máxima precisión y valor accionable.';

  const context =
    detectedContext ||
    'Adapta el nivel de detalle, vocabulario y enfoque al caso de uso planteado en la petición original, priorizando aplicabilidad inmediata.';

  const instructions =
    instructionCandidates.length > 0
      ? instructionCandidates.map((item) => {
          const normalized = item.charAt(0).toUpperCase() + item.slice(1);
          return normalized.endsWith('.') ? normalized : `${normalized}.`;
        })
      : [
          'Analiza el núcleo del requerimiento y desglosa los puntos clave en orden lógico.',
          'Desarrolla cada apartado con criterios concretos, verificables y accionables.',
          'Revisa la coherencia interna antes de emitir la versión final.',
        ];

  if (instructions.length === 1) {
    instructions.push('Justifica brevemente las decisiones clave con criterios medibles.');
    instructions.push('Cierra con próximos pasos concretos o recomendaciones de implementación.');
  }

  if (constraints.length === 0) {
    constraints.push('Evita introducciones vacías, muletillas genéricas o afirmaciones sin sustento.');
    constraints.push('No inventes datos, cifras ni fuentes que no estén explícitamente respaldados.');
  }

  let outputFormat = detectedFormat;
  if (!outputFormat) {
    if (engine === 'openai') {
      const fmt = getVarVal(variables, 'formato_gpt', 'Markdown estructurado');
      const cot = getVarVal(variables, 'cadena_razonamiento', 'true') === 'true';
      outputFormat = `Formato esperado: ${fmt}.${cot ? ' Razona paso a paso internamente antes de redactar la respuesta final.' : ''}`;
    } else if (engine === 'claude') {
      const tone = getVarVal(variables, 'tono_claude', 'Directo, riguroso y sin preámbulos');
      outputFormat = `Presenta la salida con encabezados claros y listas escaneables. Tono requerido: ${tone}.`;
    } else if (engine === 'gemini') {
      const detail = getVarVal(variables, 'nivel_detalle', 'Estructurado con viñetas accionables');
      outputFormat = `Nivel de detalle: ${detail}. Incluye una síntesis inicial y una tabla o lista estructurada al final.`;
    } else if (engine === 'deepseek') {
      const sep = getVarVal(variables, 'separar_analisis', 'true') === 'true';
      outputFormat = sep
        ? 'Separa brevemente los supuestos verificados de la solución final limpia y lista para ejecutar.'
        : 'Entrega la solución técnica directa, verificada y sin texto superfluo.';
    } else if (engine === 'perplexity') {
      outputFormat = 'Incluye citas en línea junto a cada dato, una tabla comparativa de hallazgos y un bloque de fuentes al final.';
    } else if (engine === 'grok') {
      outputFormat = 'Respuesta concisa de alta densidad: diagnóstico directo, puntos clave en viñetas y veredicto accionable.';
    } else {
      outputFormat = 'Estructura la respuesta en Markdown limpio con secciones claras, viñetas concretas y resumen final.';
    }
  }

  const examples =
    detectedExamples ||
    'Entrada de referencia → Diagnóstico breve (2 líneas) + Plan estructurado en 3 acciones con métrica objetivo.';

  return {
    role,
    goal,
    context,
    instructions,
    constraints,
    outputFormat,
    examples,
  };
}

export function interpolateVariables(text: string, variables: Variable[]): string {
  let result = text;
  for (const v of variables) {
    const replacement = v.value.trim() || v.defaultValue.trim() || `{{${v.name}}}`;
    const regex = new RegExp(`\\{\\{\\s*${escapeRegExp(v.name)}\\s*\\}\\}`, 'g');
    result = result.replace(regex, replacement);
  }
  return result;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildLoopBlock(iterationExpr: string, isXml: boolean): string {
  if (isXml) {
    return [
      `<loop_iterations count="${iterationExpr}">`,
      `Ejecuta un ciclo iterativo de hasta ${iterationExpr} iteraciones internas antes de emitir la entrega final:`,
      `1. Genera un borrador inicial completo en la iteración 1.`,
      `2. En cada iteración siguiente (hasta completar ${iterationExpr}), audita huecos lógicos, ambigüedades y cumplimiento de restricciones.`,
      `3. Refina el resultado conservando únicamente la versión más sólida de la iteración ${iterationExpr}.`,
      `</loop_iterations>`,
    ].join('\n');
  }
  return [
    `### MODO LOOP (ITERACIONES: ${iterationExpr})`,
    `Ejecuta un bucle de mejora controlada de ${iterationExpr} iteraciones antes de responder:`,
    `1. Iteración 1: produce la primera solución completa.`,
    `2. Iteraciones 2 a ${iterationExpr}: evalúa fallos, lagunas de contexto o incumplimientos de restricciones y corrígelos progresivamente.`,
    `3. Criterio de salida: entrega únicamente la versión final consolidada tras completar las ${iterationExpr} iteraciones.`,
  ].join('\n');
}

export function optimizePromptHeuristic(options: OptimizeOptions): string {
  const { original, engine, variables, includeExamples, injectValues } = options;
  const trimmed = original.trim();
  if (!trimmed) return '';

  const { loopActive, iterationExpr } = getRawOrInterpolatedLoopToken(variables, injectValues);
  let output = '';

  if (engine === 'midjourney') {
    const style = getVarVal(variables, 'estilo_visual', 'Fotografía editorial minimalista');
    const ar = getVarVal(variables, 'aspect_ratio', '16:9');
    const lighting = getVarVal(variables, 'iluminacion', 'Luz natural suave lateral de estudio');
    const camera = getVarVal(variables, 'camara_lente', 'Leica 50mm f/1.8, enfoque nítido');
    const negative = getVarVal(
      variables,
      'negative_prompt',
      'texto, marcas de agua, desenfoque, manos deformes, saturación excesiva'
    );

    const subject = cleanFillers(trimmed).replace(/\.$/, '');
    const blocks = [
      `### Sujeto y Escena Principal\n${subject}`,
      `### Dirección Visual y Técnica\n- Estilo: ${style}\n- Iluminación: ${lighting}\n- Cámara y óptica: ${camera}\n- Composición: alta definición en texturas, profundidad espacial equilibrada, gradación cromática limpia`,
      `### Prompt Listo para Render\n${subject}, ${style}, ${lighting}, ${camera}, composición limpia de alta precisión --ar ${ar} --style raw --no ${negative}`,
    ];
    if (loopActive) {
      blocks.push(
        `### MODO LOOP (VARIACIONES: ${iterationExpr})\nGenera ${iterationExpr} iteraciones progresivas refinando encuadre y detalle en cada pasada (--repeat ${iterationExpr}).`
      );
    }
    output = blocks.join('\n\n');
    return injectValues ? interpolateVariables(output, variables) : output;
  }

  if (engine === 'flux') {
    const framing = getVarVal(variables, 'encuadre_espacial', 'Plano medio equilibrado con fondo desenfocado');
    const typo = getVarVal(variables, 'texto_en_imagen', 'Sin texto superpuesto');
    const subject = cleanFillers(trimmed).replace(/\.$/, '');
    const blocks = [
      `### Descripción Narrativa de Escena (Flux / DALL·E 3)`,
      `${subject}. La composición utiliza un ${framing.toLowerCase()}, con materiales realistas, iluminación coherente de estudio y separación clara entre sujeto principal y fondo.`,
      `### Especificación de Tipografía y Detalle\n- Texto integrado: ${typo}\n- Coherencia espacial: sin artefactos, proporciones anatómicas y geométricas exactas.`,
    ];
    if (loopActive) {
      blocks.push(
        `### MODO LOOP (REFINAMIENTO: ${iterationExpr})\nItera ${iterationExpr} veces ajustando jerarquía visual y legibilidad antes del render definitivo.`
      );
    }
    output = blocks.join('\n\n');
    return injectValues ? interpolateVariables(output, variables) : output;
  }

  const sections = parseRawIntoSections(trimmed, engine, variables);

  if (engine === 'claude') {
    const useXml = getVarVal(variables, 'usar_etiquetas_xml', 'true') === 'true';
    const ctxDepth = getVarVal(variables, 'profundidad_contexto', 'Contexto largo detallado');
    const tone = getVarVal(variables, 'tono_claude', 'Directo, riguroso y sin preámbulos');

    if (useXml) {
      const blocks = [
        `<role>\n${sections.role}.\n</role>`,
        `<context>\nEstrategia de contexto: ${ctxDepth}.\n${sections.context}\n</context>`,
        `<objective>\n${sections.goal}\n</objective>`,
        `<instructions>\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n</instructions>`,
        `<constraints>\n${sections.constraints.map((c) => `- ${c}`).join('\n')}\n- Tono editorial: ${tone}.\n</constraints>`,
        `<output_format>\n${sections.outputFormat}\n</output_format>`,
      ];
      if (loopActive) {
        blocks.push(buildLoopBlock(iterationExpr, true));
      }
      if (includeExamples) {
        blocks.push(`<examples>\n${sections.examples}\n</examples>`);
      }
      output = blocks.join('\n\n');
    } else {
      output = formatMarkdownPrompt(
        sections,
        includeExamples,
        `Tono: ${tone}`,
        loopActive ? buildLoopBlock(iterationExpr, false) : undefined
      );
    }
  } else if (engine === 'openai') {
    const temp = getVarVal(variables, 'temperatura_conceptual', '0.2 (Preciso)');
    const formatGpt = getVarVal(variables, 'formato_gpt', 'Markdown estructurado');
    const useCot = getVarVal(variables, 'cadena_razonamiento', 'true') === 'true';

    const extraInstructions = [...sections.instructions];
    if (useCot) {
      extraInstructions.push('Aplica razonamiento paso a paso verificando consistencia antes de entregar el resultado final.');
    }

    const blocks = [
      `### ROL DEL SISTEMA\n${sections.role}. (Temperatura conceptual sugerida: ${temp})`,
      `### OBJETIVO\n${sections.goal}`,
      `### CONTEXTO\n${sections.context}`,
      `### INSTRUCCIONES\n${extraInstructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}`,
      `### FORMATO DE SALIDA\n${sections.outputFormat}\n- Formato requerido: ${formatGpt}.`,
    ];
    if (loopActive) {
      blocks.push(buildLoopBlock(iterationExpr, false));
    }
    if (includeExamples) {
      blocks.push(`### EJEMPLOS\n${sections.examples}`);
    }
    output = blocks.join('\n\n');
  } else if (engine === 'gemini') {
    const grounding = getVarVal(variables, 'modo_grounding', 'Solo hechos verificables del contexto');
    const multimodal = getVarVal(variables, 'entrada_multimodal', 'Solo texto');

    const blocks = [
      `### ROL\n${sections.role}.`,
      `### OBJETIVO\n${sections.goal}`,
      `### CONTEXTO Y ENTRADA\n- Modalidad de entrada: ${multimodal}\n- Criterio de veracidad (Grounding): ${grounding}\n- Alcance: ${sections.context}`,
      `### INSTRUCCIONES\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}\n- Si falta información crítica en la entrada, indícalo explícitamente antes de asumir datos.`,
      `### FORMATO DE SALIDA\n${sections.outputFormat}`,
    ];
    if (loopActive) {
      blocks.push(buildLoopBlock(iterationExpr, false));
    }
    if (includeExamples) {
      blocks.push(`### EJEMPLOS\n${sections.examples}`);
    }
    output = blocks.join('\n\n');
  } else if (engine === 'deepseek') {
    const depth = getVarVal(variables, 'profundidad_razonamiento', 'Verificación exhaustiva paso a paso');
    const blocks = [
      `### ROL Y ENFOQUE ANALÍTICO\n${sections.role}. (${depth})`,
      `### OBJETIVO\n${sections.goal}`,
      `### CONTEXTO\n${sections.context}`,
      `### INSTRUCCIONES DE RESOLUCIÓN\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n${sections.instructions.length + 1}. Verifica casos límite y consistencia lógica antes de concluir.`,
      `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}`,
      `### FORMATO DE SALIDA\n${sections.outputFormat}`,
    ];
    if (loopActive) {
      blocks.push(buildLoopBlock(iterationExpr, false));
    }
    output = blocks.join('\n\n');
  } else if (engine === 'llama') {
    const ctxWindow = getVarVal(variables, 'contexto_ventana', 'Compacto (alta densidad)');
    const strictStart = getVarVal(variables, 'salida_sin_preambulo', 'true') === 'true';
    const blocks = [
      `### ROL\n${sections.role}.`,
      `### OBJETIVO\n${sections.goal}`,
      `### CONTEXTO (${ctxWindow})\n${sections.context}`,
      `### INSTRUCCIONES\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}${strictStart ? '\n- Empieza directamente con la respuesta, sin saludos ni preámbulos.' : ''}`,
      `### FORMATO DE SALIDA\n${sections.outputFormat}`,
    ];
    if (loopActive) {
      blocks.push(buildLoopBlock(iterationExpr, false));
    }
    if (includeExamples) {
      blocks.push(`### EJEMPLOS\n${sections.examples}`);
    }
    output = blocks.join('\n\n');
  } else if (engine === 'perplexity') {
    const win = getVarVal(variables, 'rango_temporal', 'Últimos 12 meses (2025–2026)');
    const src = getVarVal(variables, 'prioridad_fuentes', 'Documentación oficial, papers y reportes primarios');
    const blocks = [
      `### ROL DE INVESTIGACIÓN\n${sections.role}.`,
      `### OBJETIVO DE BÚSQUEDA\n${sections.goal}`,
      `### PARÁMETROS DE FUENTES\n- Ventana temporal prioritaria: ${win}\n- Prioridad de fuentes: ${src}\n- Contexto: ${sections.context}`,
      `### INSTRUCCIONES\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n${sections.instructions.length + 1}. Cita cada afirmación cuantitativa con su fuente primaria.`,
      `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}\n- Distingue claramente hechos verificados de proyecciones.`,
      `### FORMATO DE SALIDA\n${sections.outputFormat}`,
    ];
    if (loopActive) {
      blocks.push(buildLoopBlock(iterationExpr, false));
    }
    output = blocks.join('\n\n');
  } else if (engine === 'grok') {
    const focus = getVarVal(variables, 'enfoque_grok', 'Directo al grano con contraargumentos');
    const blocks = [
      `### ROL\n${sections.role}. Enfoque: ${focus}.`,
      `### OBJETIVO\n${sections.goal}`,
      `### CONTEXTO\n${sections.context}`,
      `### INSTRUCCIONES\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
      `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}\n- Cero relleno corporativo; incluye al menos un contraargumento sólido.`,
      `### FORMATO DE SALIDA\n${sections.outputFormat}`,
    ];
    if (loopActive) {
      blocks.push(buildLoopBlock(iterationExpr, false));
    }
    if (includeExamples) {
      blocks.push(`### EJEMPLOS\n${sections.examples}`);
    }
    output = blocks.join('\n\n');
  } else {
    const lang = getVarVal(variables, 'idioma_respuesta', 'Español neutro profesional');
    output = formatMarkdownPrompt(
      sections,
      includeExamples,
      `Idioma de respuesta: ${lang}.`,
      loopActive ? buildLoopBlock(iterationExpr, false) : undefined
    );
  }

  return injectValues ? interpolateVariables(output, variables) : output;
}

function formatMarkdownPrompt(
  sections: ParsedSections,
  includeExamples: boolean,
  extraFormatNote?: string,
  loopBlock?: string
): string {
  const blocks = [
    `### ROL\n${sections.role}.`,
    `### OBJETIVO\n${sections.goal}`,
    `### CONTEXTO\n${sections.context}`,
    `### INSTRUCCIONES\n${sections.instructions.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    `### RESTRICCIONES\n${sections.constraints.map((c) => `- ${c}`).join('\n')}`,
    `### FORMATO DE SALIDA\n${sections.outputFormat}${extraFormatNote ? `\n- ${extraFormatNote}` : ''}`,
  ];
  if (loopBlock) {
    blocks.push(loopBlock);
  }
  if (includeExamples) {
    blocks.push(`### EJEMPLOS\n${sections.examples}`);
  }
  return blocks.join('\n\n');
}
