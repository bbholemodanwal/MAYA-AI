import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';
import {
  buildReplayTurns,
  buildSystemInstruction,
  deduplicateSources,
  mapReasoningToThinkingLevel,
  sanitizeMessageText,
} from './src/utils/chatLogic.ts';
import type {
  AgentMode,
  CitationSource,
  LanguageMode,
  MemoryItem,
  ReasoningDepth,
  ResponseTone,
} from './src/types/chat.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_LANGUAGES = new Set<LanguageMode>(['auto', 'en', 'hi', 'hinglish']);
const ALLOWED_TONES = new Set<ResponseTone>(['concise', 'balanced', 'detailed']);
const ALLOWED_AGENTS = new Set<AgentMode>(['general', 'research', 'study', 'coding', 'planning']);
const ALLOWED_DEPTHS = new Set<ReasoningDepth>(['fast', 'balanced', 'deep']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_BASE64_LENGTH = 5_500_000; // ~4MB binary

function extractErrorInfo(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key')
  ) {
    return {
      status: 401,
      message:
        'MAYA AI could not verify the API key. Please check the key configured in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached right now. Please wait a moment and try again.',
    };
  }
  if (lower.includes('timeout') || lower.includes('fetch failed') || lower.includes('network')) {
    return {
      status: 503,
      message: 'Could not reach MAYA AI right now. Check your connection and retry.',
    };
  }
  return {
    status: 502,
    message: 'Something went wrong while generating a reply. Please try again.',
  };
}

function extractSourcesFromSteps(steps: unknown): CitationSource[] {
  if (!Array.isArray(steps)) return [];
  const raw: CitationSource[] = [];
  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as { type?: string; content?: unknown[] };
    if (s.type === 'model_output' && Array.isArray(s.content)) {
      for (const block of s.content) {
        if (!block || typeof block !== 'object') continue;
        const b = block as { type?: string; annotations?: unknown[] };
        if (b.type === 'text' && Array.isArray(b.annotations)) {
          for (const ann of b.annotations) {
            if (!ann || typeof ann !== 'object') continue;
            const a = ann as { type?: string; url?: string; title?: string };
            if (a.type === 'url_citation' && typeof a.url === 'string') {
              raw.push({ url: a.url, title: typeof a.title === 'string' ? a.title : undefined });
            }
          }
        }
      }
    }
  }
  return deduplicateSources(raw);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiReady = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
    res.json({
      ok: true,
      aiReady,
      capabilities: {
        chat: aiReady,
        reasoning: aiReady,
        webSearch: aiReady,
        imageUnderstanding: aiReady,
        taskExtraction: aiReady,
      },
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      messages?: unknown;
      language?: unknown;
      tone?: unknown;
      agent?: unknown;
      reasoningDepth?: unknown;
      useSearch?: unknown;
      memories?: unknown;
      userName?: unknown;
      image?: unknown;
    };

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === '') {
      res.status(500).json({
        error: 'Gemini API key is not configured. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Please include at least one message.' });
      return;
    }

    const language: LanguageMode =
      typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language as LanguageMode)
        ? (body.language as LanguageMode)
        : 'auto';

    const tone: ResponseTone =
      typeof body.tone === 'string' && ALLOWED_TONES.has(body.tone as ResponseTone)
        ? (body.tone as ResponseTone)
        : 'balanced';

    const agent: AgentMode =
      typeof body.agent === 'string' && ALLOWED_AGENTS.has(body.agent as AgentMode)
        ? (body.agent as AgentMode)
        : 'general';

    const reasoningDepth: ReasoningDepth =
      typeof body.reasoningDepth === 'string' &&
      ALLOWED_DEPTHS.has(body.reasoningDepth as ReasoningDepth)
        ? (body.reasoningDepth as ReasoningDepth)
        : 'fast';

    const useSearch = Boolean(body.useSearch) || agent === 'research';

    let validatedImage: { mime_type: string; data: string } | null = null;
    if (body.image && typeof body.image === 'object') {
      const rawImg = body.image as { mime_type?: unknown; data?: unknown };
      if (
        typeof rawImg.mime_type === 'string' &&
        ALLOWED_IMAGE_MIMES.has(rawImg.mime_type.toLowerCase()) &&
        typeof rawImg.data === 'string' &&
        rawImg.data.length > 0 &&
        rawImg.data.length <= MAX_IMAGE_BASE64_LENGTH
      ) {
        validatedImage = {
          mime_type: rawImg.mime_type.toLowerCase(),
          data: rawImg.data.replace(/^data:[^;]+;base64,/, ''),
        };
      } else {
        res.status(400).json({
          error: 'Invalid image attachment. Use a JPEG, PNG, WebP, or GIF image under 4 MB.',
        });
        return;
      }
    }

    const approvedMemories: Array<Pick<MemoryItem, 'text' | 'category'>> = Array.isArray(body.memories)
      ? body.memories
          .filter(
            (m): m is { text: string; category?: string } =>
              Boolean(m) &&
              typeof m === 'object' &&
              typeof (m as { text?: unknown }).text === 'string'
          )
          .slice(0, 20)
          .map((m) => ({
            text: sanitizeMessageText(m.text).slice(0, 240),
            category:
              m.category === 'preference' ||
              m.category === 'fact' ||
              m.category === 'goal' ||
              m.category === 'note'
                ? m.category
                : 'fact',
          }))
      : [];

    const userName = typeof body.userName === 'string' ? sanitizeMessageText(body.userName).slice(0, 40) : '';

    const incomingMessages = body.messages
      .filter(
        (m): m is { role: string; content: string; error?: string } =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as { role?: unknown }).role === 'string' &&
          typeof (m as { content?: unknown }).content === 'string'
      )
      .map((m) => ({
        role: m.role,
        content: sanitizeMessageText(m.content),
        error: typeof m.error === 'string' ? m.error : undefined,
      }));

    const replayTurns = buildReplayTurns(incomingMessages, 24, validatedImage);
    if (replayTurns.length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const systemInstruction = buildSystemInstruction(
      language,
      tone,
      agent,
      approvedMemories,
      userName
    );
    const thinkingLevel = mapReasoningToThinkingLevel(reasoningDepth);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    try {
      if (useSearch) {
        // Non-stream grounded search guarantees url_citation annotations are extracted cleanly
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: replayTurns,
          system_instruction: systemInstruction,
          tools: [{ type: 'google_search' }],
          generation_config: { thinking_level: thinkingLevel === 'minimal' ? 'low' : thinkingLevel },
          store: false,
        });

        const text = interaction.output_text ?? '';
        const sources = extractSourcesFromSteps(interaction.steps);

        if (!text.trim()) {
          writeEvent({
            type: 'error',
            message: 'No search-grounded reply was generated. Please try again.',
          });
        } else {
          writeEvent({ type: 'delta', text });
          if (sources.length > 0) {
            writeEvent({ type: 'sources', sources });
          }
          writeEvent({ type: 'done', usedSearch: true });
        }
      } else {
        const stream = await ai.interactions.create({
          model: 'gemini-helium',
          input: replayTurns,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: thinkingLevel },
          stream: true,
          store: false,
        });

        let emittedAny = false;
        for await (const event of stream) {
          if (res.writableEnded || clientClosed) break;
          if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
            emittedAny = true;
            writeEvent({ type: 'delta', text: event.delta.text });
          }
        }

        if (!emittedAny) {
          writeEvent({
            type: 'error',
            message: 'No reply was generated. Please try sending your message again.',
          });
        } else {
          writeEvent({ type: 'done', usedSearch: false });
        }
      }

      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      console.error('[MAYA AI /api/chat error]', err);
      const { message } = extractErrorInfo(err);
      writeEvent({ type: 'error', message });
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Extract actionable tasks from any assistant message or prompt
  app.post('/api/tasks/extract', async (req: Request, res: Response) => {
    const body = req.body as { text?: unknown };
    const text = typeof body?.text === 'string' ? sanitizeMessageText(body.text) : '';
    if (!text) {
      res.status(400).json({ error: 'Text is required to extract tasks.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.trim() === '') {
      res.status(500).json({ error: 'Gemini API key is not configured.' });
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Extract up to 5 concise, actionable personal tasks from this text. Today's date is ${todayIso}. Keep titles under 8 words.\n\nText:\n${text}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                dueDate: { type: 'string', description: 'YYYY-MM-DD' },
                dueTime: { type: 'string', description: 'HH:MM in 24h format' },
                priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                category: { type: 'string' },
              },
              required: ['title', 'dueDate', 'dueTime', 'priority'],
            },
          },
        },
      });
      const raw = interaction.output_text?.trim() || '[]';
      const parsed = JSON.parse(raw);
      res.json({ tasks: Array.isArray(parsed) ? parsed.slice(0, 5) : [] });
    } catch (err) {
      console.error('[MAYA AI /api/tasks/extract error]', err);
      const { status, message } = extractErrorInfo(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MAYA AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MAYA AI server:', err);
  process.exit(1);
});
