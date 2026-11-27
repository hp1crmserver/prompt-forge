# PromptForge

Estudio visual e interactivo para analizar, optimizar, parametrizar y traducir prompts en tiempo real para múltiples motores de IA.

## Características principales

- **Diagnóstico en vivo (0–100):** Evaluación por criterios (rol, objetivo, contexto, instrucciones, restricciones, formato) y corrección rápida de carencias.
- **10 motores destino:** OpenAI / GPT, Claude, Gemini, DeepSeek, Llama / Mistral, Perplexity, Grok, Midjourney / SD, Flux / DALL·E 3 y Genérico.
- **Variables y Modo Loop:** Variables genéricas `{{variable}}`, parámetros por motor y ciclo iterativo (`{{modo_loop}}` / `{{iteraciones_loop}}`).
- **Comparador Diff y Traducción ES → EN:** Resaltado de diferencias en vivo y traducción sincronizada con respaldo local sin conexión.
- **Exportación multipropósito:** Descarga directa en `.txt`, `.md`, `.json` y `.pdf`.

## Requisitos

- **Node.js** `>= 20.19.0` (recomendado **Node 22 LTS** para ejecutar `npm start` directamente).
- **npm** `>= 10`.

## Inicio rápido

1. Clona el repositorio e instala dependencias:

```bash
npm install
```

2. Inicia la aplicación en modo desarrollo:

```bash
# Modo completo (frontend Vite + API opcional Express en puerto 3000)
npm run dev

# O solo frontend estático (sin backend, 100% cliente/offline)
npm run dev:client
```

3. Abre `http://localhost:3000` en tu navegador.

## Variables de entorno (opcional)

El modo **Heurístico Local** y la **Traducción Offline** funcionan sin configuración adicional. Si deseas habilitar el modo asistido por IA con Gemini en el backend:

```bash
cp .env.example .env
```

Edita `.env` y añade tu clave `GEMINI_API_KEY`.

## Scripts disponibles

- `npm run dev` — Inicia Express + Vite en desarrollo (`http://localhost:3000`).
- `npm run dev:client` — Inicia únicamente Vite en modo SPA estático.
- `npm run lint` — Verifica tipos con TypeScript (`tsc --noEmit`).
- `npm run build` — Compila el frontend listo para producción en `dist/`.
- `npm start` — Ejecuta el servidor en producción (`node server.ts`, Node >= 22.6).
- `npm run preview` — Previsualiza el build estático `dist/`.

## Despliegue sencillo en GitHub Pages (estático)

El proyecto usa rutas relativas (`base: './'`), por lo que la carpeta `dist/` generada con `npm run build` funciona directamente en GitHub Pages, Vercel, Netlify o Cloudflare Pages sin servidor backend obligatorio.

---

Desarrollado por [HP1CRM](mailto:hp1crm@protonmail.com)
