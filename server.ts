import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no está configurada en el servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Structured AI Game Analysis using Gemini Interactions API
  app.post('/api/analyze-game', async (req, res) => {
    try {
      const { title, whitePlayer, blackPlayer, result, pgn, moves } = req.body ?? {};
      if (!pgn || !Array.isArray(moves) || moves.length === 0) {
        return res.status(400).json({ error: 'Se requiere un PGN válido con al menos una jugada.' });
      }

      const ai = getGeminiClient();
      const compactMoves = moves.slice(0, 160).map((m: Record<string, unknown>) => ({
        ply: m.ply,
        san: m.san,
        uci: m.uci,
        engineEvalCp: m.engineEvalCp,
        engineBestUci: m.engineBestUci,
      }));

      const prompt = [
        `Analiza la siguiente partida de ajedrez jugada a jugada en español.`,
        `Título: ${String(title || 'Partida de ajedrez')}`,
        `Blancas: ${String(whitePlayer || 'Blancas')} | Negras: ${String(blackPlayer || 'Negras')} | Resultado: ${String(result || '*')}`,
        `PGN:\n${String(pgn).slice(0, 8000)}`,
        `Jugadas con evaluación orientativa del motor local (en centipeones desde blancas, + favorece blancas, - favorece negras):\n${JSON.stringify(compactMoves)}`,
        `Devuelve exactamente un elemento en "moves" por cada "ply" recibido, manteniendo la misma numeración "ply".`,
        `Clasificaciones permitidas: BRILLIANT, GREAT, BEST, EXCELLENT, GOOD, INACCURACY, MISTAKE, BLUNDER.`,
        `Todos los comentarios (summary, keyTip, comment) deben estar redactados en español claro, instructivo y conciso.`,
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Eres un Gran Maestro de ajedrez y entrenador pedagógico en español. Evalúas partidas con rigor táctico, señalando sacrificios brillantes, errores graves (blunders) y mejoras concretas.',
        input: prompt,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              whiteAccuracy: { type: 'number', description: 'Precisión estimada de Blancas de 0 a 100.' },
              blackAccuracy: { type: 'number', description: 'Precisión estimada de Negras de 0 a 100.' },
              summary: { type: 'string', description: 'Resumen estratégico y táctico de la partida en español.' },
              keyTip: { type: 'string', description: 'Consejo clave accionable para mejorar en español.' },
              moves: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    ply: { type: 'integer' },
                    evalCp: { type: 'integer', description: 'Evaluación tras la jugada en centipeones (+ blancas, - negras).' },
                    classification: {
                      type: 'string',
                      enum: [
                        'BRILLIANT',
                        'GREAT',
                        'BEST',
                        'EXCELLENT',
                        'GOOD',
                        'INACCURACY',
                        'MISTAKE',
                        'BLUNDER',
                      ],
                    },
                    comment: { type: 'string', description: 'Explicación breve en español de la jugada.' },
                    bestMove: { type: 'string', description: 'Mejor alternativa en SAN o UCI si aplica.' },
                  },
                  required: ['ply', 'evalCp', 'classification', 'comment', 'bestMove'],
                },
              },
            },
            required: ['whiteAccuracy', 'blackAccuracy', 'summary', 'keyTip', 'moves'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Gemini no devolvió una respuesta válida.' });
      }
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al analizar la partida con Gemini.';
      console.error('Error /api/analyze-game:', message);
      return res.status(500).json({ error: message });
    }
  });

  // Streaming AI Coach Chat over current position
  app.post('/api/coach-chat', async (req, res) => {
    try {
      const { fen, moveSan, moveClassification, pgnContext, history, question } = req.body ?? {};
      if (!question || typeof question !== 'string') {
        return res.status(400).json({ error: 'Escribe una pregunta para el entrenador.' });
      }

      const ai = getGeminiClient();

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const historyText = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) =>
              `${h.role === 'user' ? 'Alumno' : 'Entrenador'}: ${String(h.text || '')}`,
            )
            .join('\n')
        : '';

      const prompt = [
        `Posición actual (FEN): ${String(fen || '')}`,
        moveSan ? `Última jugada mostrada: ${String(moveSan)} (${String(moveClassification || '')})` : '',
        pgnContext ? `Contexto de la partida (PGN): ${String(pgnContext).slice(0, 2000)}` : '',
        historyText ? `Conversación previa:\n${historyText}` : '',
        `Pregunta del alumno: ${question.slice(0, 800)}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const stream = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Eres el Gran Maestro Aurelio, entrenador de Gambito — Academia de Ajedrez. Responde siempre en español claro, directo y amable, explicando planes, amenazas tácticas y motivos posicionales sobre el tablero actual en 2 o 4 frases útiles.',
        input: prompt,
        stream: true,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
      });

      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al conectar con el entrenador IA.';
      console.error('Error /api/coach-chat:', message);
      if (!res.headersSent) {
        return res.status(500).json({ error: message });
      }
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  });

  app.get('/', (_req, res) => {
    res.redirect('/Pau-GambitoWeb/');
  });

  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(import.meta.dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use('/Pau-GambitoWeb', express.static(distPath));
      app.get('/Pau-GambitoWeb/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Gambito servidor escuchando en http://0.0.0.0:${PORT}`);
  });
}

void startServer();
