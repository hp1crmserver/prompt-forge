import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({ ok: true, aiAvailable: hasGemini });
  });

  app.post('/api/optimize', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'La clave GEMINI_API_KEY no está configurada en el entorno del servidor. Usa el modo Heurístico Local o configura el secreto en Settings > Secrets.',
      });
      return;
    }

    const { original, engine, includeExamples, variablesSummary } = req.body ?? {};
    if (typeof original !== 'string' || !original.trim()) {
      res.status(400).json({ error: 'El prompt original no puede estar vacío.' });
      return;
    }

    const engineFormatMap: Record<string, string> = {
      openai: 'OpenAI / GPT: usa encabezados Markdown claros (### Rol del Sistema, ### Objetivo, ### Contexto, ### Instrucciones, ### Restricciones, ### Formato de Salida) e incluye indicación de razonamiento paso a paso y estructura JSON si aplica.',
      claude: 'Anthropic Claude: envuelve cada sección en etiquetas XML semánticas (<role>, <context>, <instructions>, <constraints>, <output_format>, <examples>) colocando el contexto primero y las instrucciones al final.',
      gemini: 'Google Gemini: usa secciones Markdown limpias con enfoque multimodal/grounding cuando proceda y esquema de salida explícito.',
      deepseek: 'DeepSeek R1 / V3: directivo, técnico y orientado a verificación lógica paso a paso con comprobación de casos límite.',
      llama: 'Meta Llama / Mistral: instrucciones directas, compactas y delimitadas con ### sin texto conversacional introductorio.',
      perplexity: 'Perplexity Search: enfoque investigativo con rango temporal, citas en línea y jerarquía de fuentes primarias.',
      grok: 'xAI Grok: análisis directo de alta densidad, sin rodeos corporativos y con contraste de contraargumentos.',
      midjourney: 'Midjourney / Stable Diffusion: genera un prompt descriptivo visual de alta precisión separado por comas (Sujeto, Entorno, Estilo, Iluminación, Cámara/Lente) seguido de parámetros (--ar, --style) y Negative Prompt (--no ...).',
      flux: 'Flux / DALL·E 3: prosa descriptiva espacial en oraciones completas describiendo primer plano, fondo, iluminación y tipografía exacta entre comillas si aplica.',
      generic: 'Genérico: estructura Markdown portátil ROL → OBJETIVO → CONTEXTO → INSTRUCCIONES → RESTRICCIONES → FORMATO DE SALIDA.',
    };

    const formatGuide = engineFormatMap[String(engine)] ?? engineFormatMap.generic;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Prompt original del usuario:\n"""\n${original.trim()}\n"""`,
          variablesSummary ? `Variables definidas por el usuario (conserva los marcadores {{nombre}} exactamente así):\n${variablesSummary}` : '',
          `Formato objetivo del motor:\n${formatGuide}`,
          includeExamples ? 'Incluye una breve sección de EJEMPLOS (few-shot) relevante.' : 'Omite la sección de ejemplos salvo que el original ya incluya uno.',
        ]
          .filter(Boolean)
          .join('\n\n'),
        config: {
          systemInstruction:
            'Eres un ingeniero senior de Prompt Engineering. Reescribe y optimiza el prompt del usuario en español profesional manteniendo intacta su intención y conservando cualquier marcador {{variable}} existente. Devuelve únicamente el prompt optimizado listo para usar, sin introducciones ni explicaciones externas.',
        },
      });

      const optimizedText = response.text?.trim();
      if (!optimizedText) {
        res.status(502).json({ error: 'El modelo devolvió una respuesta vacía.' });
        return;
      }

      res.json({ optimized: optimizedText });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al optimizar con Gemini.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/translate', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'La clave GEMINI_API_KEY no está configurada en el servidor. Usa la traducción Local Offline o configura el secreto en Settings > Secrets.',
      });
      return;
    }

    const { text } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      res.status(400).json({ error: 'No hay texto para traducir.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: text,
        config: {
          systemInstruction:
            'Translate the following structured AI prompt from Spanish to natural, idiomatic, production-grade English. Preserve all Markdown headings, XML tags (<role>, <context>, etc.), {{variable}} placeholders, code snippets, and Midjourney flags (--ar, --no, --v) verbatim without altering variable names. Output only the translated prompt.',
        },
      });

      const translatedText = response.text?.trim();
      if (!translatedText) {
        res.status(502).json({ error: 'No se recibió traducción del modelo.' });
        return;
      }

      res.json({ translated: translatedText });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al traducir con Gemini.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PromptForge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
