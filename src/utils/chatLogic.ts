import type {
  AgentMode,
  ChatMessage,
  CitationSource,
  Conversation,
  LanguageMode,
  MemoryItem,
  ReasoningDepth,
  ResponseTone,
} from '../types/chat';

const DEVANAGARI_REGEX = /[\u0900-\u097F]/g;
const LATIN_REGEX = /[A-Za-z]/g;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_TITLE_LENGTH = 44;

const HINGLISH_MARKERS = new Set([
  'kya',
  'hai',
  'hain',
  'kaise',
  'kaisa',
  'mera',
  'meri',
  'mere',
  'tum',
  'tumhara',
  'tumhari',
  'aap',
  'aapka',
  'nahi',
  'nhi',
  'karo',
  'karna',
  'batao',
  'bataiye',
  'mujhe',
  'mujhko',
  'aaj',
  'kal',
  'abhi',
  'bhai',
  'yaar',
  'dost',
  'samjhao',
  'likho',
  'banao',
  'chahiye',
  'bahut',
  'accha',
  'acha',
  'theek',
  'thik',
  'kyun',
  'kyunki',
  'kab',
  'kaha',
  'kahan',
  'kaun',
  'kitna',
  'kitni',
  'yaad',
  'rakhna',
  'rakho',
  'mein',
  'hoon',
  'tha',
  'thi',
  'raha',
  'rahi',
  'paas',
  'liye',
  'wala',
  'wali',
  'thoda',
  'zyada',
]);

export function sanitizeMessageText(text: string): string {
  return text.trim().slice(0, MAX_MESSAGE_LENGTH);
}

/**
 * Detects whether text is primarily Hindi (Devanagari script) or English (Latin script).
 */
export function detectScriptLanguage(text: string): 'en' | 'hi' {
  const devanagariMatches = text.match(DEVANAGARI_REGEX)?.length ?? 0;
  const latinMatches = text.match(LATIN_REGEX)?.length ?? 0;
  if (devanagariMatches === 0) return 'en';
  if (devanagariMatches >= latinMatches * 0.45) return 'hi';
  return 'en';
}

/**
 * Detects whether a Latin-script message is Hinglish (Hindi written in English letters).
 */
export function detectHinglish(text: string): boolean {
  const words = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length < 2) return false;
  let hits = 0;
  for (const w of words) {
    if (HINGLISH_MARKERS.has(w)) hits += 1;
  }
  return hits >= 2 || (hits >= 1 && words.length <= 4);
}

/**
 * Resolves the effective UI/speech language for a given LanguageMode.
 */
export function resolveActiveLanguage(mode: LanguageMode, sampleText?: string): 'en' | 'hi' {
  if (mode === 'hi') return 'hi';
  if (mode === 'en' || mode === 'hinglish') return 'en';
  if (sampleText) return detectScriptLanguage(sampleText);
  return 'en';
}

/**
 * Maps reasoning depth presets to Gemini Helium thinking levels.
 */
export function mapReasoningToThinkingLevel(
  depth: ReasoningDepth
): 'minimal' | 'medium' | 'high' {
  if (depth === 'deep') return 'high';
  if (depth === 'balanced') return 'medium';
  return 'minimal';
}

/**
 * Builds a concise conversation title from the first user prompt.
 */
export function deriveConversationTitle(
  messages: Pick<ChatMessage, 'role' | 'content'>[],
  fallbackLanguage: LanguageMode = 'en'
): string {
  const firstUser = messages.find((m) => m.role === 'user' && m.content.trim().length > 0);
  if (!firstUser) {
    return fallbackLanguage === 'hi' ? 'नई बातचीत' : 'New chat';
  }
  const singleLine = firstUser.content.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= MAX_TITLE_LENGTH) return singleLine;
  const truncated = singleLine.slice(0, MAX_TITLE_LENGTH);
  const lastSpace = truncated.lastIndexOf(' ');
  const clean = lastSpace > MAX_TITLE_LENGTH * 0.55 ? truncated.slice(0, lastSpace) : truncated;
  return `${clean}…`;
}

export interface GroupedConversations {
  today: Conversation[];
  yesterday: Conversation[];
  earlier: Conversation[];
}

export function groupConversationsByRecency(
  conversations: Conversation[],
  nowMs: number = Date.now()
): GroupedConversations {
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const todayCutoff = startOfToday.getTime();
  const yesterdayCutoff = todayCutoff - 24 * 60 * 60 * 1000;

  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);

  const grouped: GroupedConversations = {
    today: [],
    yesterday: [],
    earlier: [],
  };

  for (const conv of sorted) {
    if (conv.updatedAt >= todayCutoff) {
      grouped.today.push(conv);
    } else if (conv.updatedAt >= yesterdayCutoff) {
      grouped.yesterday.push(conv);
    } else {
      grouped.earlier.push(conv);
    }
  }
  return grouped;
}

export function formatShortTime(timestamp: number, language: 'en' | 'hi'): string {
  const date = new Date(timestamp);
  try {
    return date.toLocaleTimeString(language === 'hi' ? 'hi-IN' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    const h = date.getHours().toString().padStart(2, '0');
    const m = date.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  }
}

/**
 * Strips basic markdown syntax before passing text to speech synthesis.
 */
export function stripMarkdownForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export type ReplayContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; mime_type: string; data: string };

export interface ReplayTurnInput {
  type: 'user_input' | 'model_output';
  content: ReplayContentBlock[];
}

/**
 * Filters valid non-error messages and builds a stateless multi-turn input array
 * capped to the latest maxMessages items. Optionally attaches an image to the latest user turn.
 */
export function buildReplayTurns(
  messages: Array<{ role: string; content: string; error?: string }>,
  maxMessages: number = 24,
  image?: { mime_type: string; data: string } | null
): ReplayTurnInput[] {
  const valid = messages
    .filter(
      (m) =>
        (m.role === 'user' || m.role === 'assistant') &&
        !m.error &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0
    )
    .slice(-maxMessages);

  const firstUserIdx = valid.findIndex((m) => m.role === 'user');
  const sliced = firstUserIdx >= 0 ? valid.slice(firstUserIdx) : [];

  const turns: ReplayTurnInput[] = sliced.map((m) => ({
    type: m.role === 'user' ? 'user_input' : 'model_output',
    content: [{ type: 'text', text: sanitizeMessageText(m.content) }],
  }));

  if (image && turns.length > 0) {
    const lastTurn = turns[turns.length - 1];
    if (lastTurn.type === 'user_input') {
      lastTurn.content.unshift({
        type: 'image',
        mime_type: image.mime_type,
        data: image.data,
      });
    }
  }

  return turns;
}

const AGENT_DIRECTIVES: Record<AgentMode, string> = {
  general:
    'Act as a versatile, warm, intelligent everyday personal assistant who adapts seamlessly to tasks, questions, and ideas.',
  research:
    'Act as the Research Agent. Synthesize accurate, balanced findings with clear structure, key takeaways, comparisons, and note uncertainty clearly when live facts cannot be verified.',
  study:
    'Act as the Study Coach Agent. Teach step by step using simple analogies, examples, active-recall quiz questions at the end when useful, and easy-to-remember summaries.',
  coding:
    'Act as the Senior Coding Agent. Write clean, modern, secure, copy-paste-ready code with brief clear explanations, edge cases, and debugging guidance.',
  planning:
    'Act as the Planning & Productivity Agent. Break goals into realistic timelines, prioritized task checklists, time blocks, and practical reminders.',
};

/**
 * Builds MAYA AI's system instruction incorporating language, tone, specialized agent, and approved user memories.
 */
export function buildSystemInstruction(
  language: LanguageMode,
  tone: ResponseTone,
  agent: AgentMode = 'general',
  approvedMemories: Array<Pick<MemoryItem, 'text' | 'category'>> = [],
  userName?: string
): string {
  const languageDirective =
    language === 'hi'
      ? 'Always respond in clear, natural, friendly Hindi written in Devanagari script (हिंदी). Keep technical terms or code readable when helpful, while keeping explanations in fluent Hindi.'
      : language === 'hinglish'
        ? 'Always respond in natural, friendly Hinglish (Hindi written cleanly in Latin letters mixed naturally with everyday English words, e.g., "Bilkul! Main aapko step-by-step plan bana kar deti hoon."). Keep code and technical terms clear.'
        : language === 'en'
          ? 'Always respond in clear, natural, warm English unless the user explicitly asks for a translation.'
          : 'Automatically mirror the user’s language. If the user writes in Hindi (Devanagari), respond in natural Devanagari Hindi. If the user writes in Hinglish (Hindi written in Latin letters), respond comfortably in natural Hinglish matching their vibe. If the user writes in English, respond in crisp, warm English.';

  const toneDirective =
    tone === 'concise'
      ? 'Keep answers short, direct, and easy to scan (typically 2-5 short sentences or tight bullet points).'
      : tone === 'detailed'
        ? 'Provide thorough, well-structured explanations with clear headings, practical examples, and actionable steps.'
        : 'Keep answers balanced, conversational, and easy to read using clean short paragraphs or bullets when helpful.';

  const memoryLines = approvedMemories
    .map((m) => `- [${m.category}] ${m.text.trim()}`)
    .filter((l) => l.length > 8)
    .slice(0, 20);

  const memoryBlock =
    memoryLines.length > 0
      ? `Approved user context (use naturally when helpful, never recite awkwardly):\n${memoryLines.join('\n')}`
      : '';

  const userLine =
    userName && userName.trim().length > 0
      ? `The user prefers to be called ${sanitizeMessageText(userName).slice(0, 40)}.`
      : '';

  return [
    'You are MAYA AI, an intelligent futuristic personal AI assistant.',
    userLine,
    AGENT_DIRECTIVES[agent] || AGENT_DIRECTIVES.general,
    languageDirective,
    toneDirective,
    memoryBlock,
    'Use clean Markdown formatting (short paragraphs, bullet lists, bold key terms, fenced code blocks when writing code). Never claim to access private device SMS, calls, contacts, or external accounts that are not connected.',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Extracts explicit user memory suggestions that require explicit user approval before saving.
 */
export function detectMemorySuggestions(userText: string): string[] {
  const cleaned = userText.replace(/\s+/g, ' ').trim();
  if (cleaned.length < 10 || cleaned.length > 260) return [];

  const patterns: RegExp[] = [
    /\bremember (?:that |this:?\s*)(.{6,140})/i,
    /\bdon['’]?t forget (?:that\s+)?(.{6,140})/i,
    /\byaad rakhna (?:ki\s+)?(.{6,140})/i,
    /\bmy name is ([A-Za-z\u0900-\u097F ]{2,40})/i,
    /\bmera naam ([A-Za-z\u0900-\u097F ]{2,40})(?:\s+hai)?/i,
    /\bi (?:prefer|always like|love working in|am preparing for|am studying)\s+(.{5,120})/i,
    /\bmujhe (.{5,100})\s+(?:pasand hai|chahiye)/i,
  ];

  const found: string[] = [];
  for (const regex of patterns) {
    const match = cleaned.match(regex);
    if (match && match[1]) {
      const value = match[1].replace(/[.!?]+$/, '').trim();
      if (value.length >= 4 && !found.some((f) => f.toLowerCase() === value.toLowerCase())) {
        if (regex.source.includes('my name') || regex.source.includes('mera naam')) {
          found.push(`Name: ${value}`);
        } else {
          found.push(value.charAt(0).toUpperCase() + value.slice(1));
        }
      }
    }
  }
  return found.slice(0, 2);
}

/**
 * Deduplicates citation sources from Google Search grounding annotations.
 */
export function deduplicateSources(sources: CitationSource[]): CitationSource[] {
  const map = new Map<string, CitationSource>();
  for (const src of sources) {
    if (!src?.url || typeof src.url !== 'string') continue;
    try {
      const parsed = new URL(src.url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
      if (!map.has(parsed.href)) {
        map.set(parsed.href, {
          url: parsed.href,
          title: src.title?.trim() || parsed.hostname.replace(/^www\./, ''),
        });
      }
    } catch {
      // skip invalid URLs
    }
  }
  return Array.from(map.values()).slice(0, 8);
}

export function getSourceDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function filterConversations(conversations: Conversation[], query: string): Conversation[] {
  const q = query.trim().toLowerCase();
  if (!q) return conversations;
  return conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(q) ||
      c.messages.some((m) => m.content.toLowerCase().includes(q))
  );
}
