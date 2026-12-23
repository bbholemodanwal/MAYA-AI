import { useCallback, useEffect, useState } from 'react';
import { deriveConversationTitle } from '../utils/chatLogic';
import type {
  AgentMode,
  ChatMessage,
  CitationSource,
  Conversation,
  LanguageMode,
  ReasoningDepth,
  ResponseTone,
  UserSettings,
} from '../types/chat';

const STORAGE_KEY_CHATS = 'maya_ai_conversations_v1';
const STORAGE_KEY_SETTINGS = 'maya_ai_settings_v1';

const DEFAULT_SETTINGS: UserSettings = {
  userName: 'Friend',
  language: 'auto',
  tone: 'balanced',
  agent: 'general',
  reasoningDepth: 'fast',
  smartSearch: false,
  autoSpeak: true,
  continuousVoice: true,
  glowMode: true,
};

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadInitialConversations(): Conversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CHATS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((conv: Conversation) => ({
      ...conv,
      messages: Array.isArray(conv.messages)
        ? conv.messages.map((m: ChatMessage) => ({ ...m, isStreaming: false }))
        : [],
    }));
  } catch {
    return [];
  }
}

function loadInitialSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      userName:
        typeof parsed.userName === 'string' && parsed.userName.trim()
          ? parsed.userName.trim().slice(0, 32)
          : DEFAULT_SETTINGS.userName,
      language:
        parsed.language === 'auto' ||
        parsed.language === 'en' ||
        parsed.language === 'hi' ||
        parsed.language === 'hinglish'
          ? parsed.language
          : 'auto',
      tone:
        parsed.tone === 'concise' || parsed.tone === 'balanced' || parsed.tone === 'detailed'
          ? parsed.tone
          : 'balanced',
      agent:
        parsed.agent === 'general' ||
        parsed.agent === 'research' ||
        parsed.agent === 'study' ||
        parsed.agent === 'coding' ||
        parsed.agent === 'planning'
          ? parsed.agent
          : 'general',
      reasoningDepth:
        parsed.reasoningDepth === 'fast' ||
        parsed.reasoningDepth === 'balanced' ||
        parsed.reasoningDepth === 'deep'
          ? parsed.reasoningDepth
          : 'fast',
      smartSearch: typeof parsed.smartSearch === 'boolean' ? parsed.smartSearch : false,
      autoSpeak: typeof parsed.autoSpeak === 'boolean' ? parsed.autoSpeak : true,
      continuousVoice: typeof parsed.continuousVoice === 'boolean' ? parsed.continuousVoice : true,
      glowMode: typeof parsed.glowMode === 'boolean' ? parsed.glowMode : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export interface StartTurnOptions {
  agent?: AgentMode;
  usedSearch?: boolean;
  imageName?: string;
  imagePreview?: string;
  suggestedMemories?: string[];
}

export function useChatStore() {
  const [conversations, setConversations] = useState<Conversation[]>(loadInitialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>(loadInitialSettings);

  useEffect(() => {
    try {
      // Strip oversized base64 image previews before persisting to keep localStorage fast & resilient
      const serializable = conversations.map((c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.imagePreview && m.imagePreview.length > 80_000
            ? { ...m, imagePreview: undefined }
            : m
        ),
      }));
      window.localStorage.setItem(STORAGE_KEY_CHATS, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [conversations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [settings]);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  const createNewChat = useCallback(() => {
    setActiveId(null);
  }, []);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
      }
    },
    [activeId]
  );

  const clearAllConversations = useCallback(() => {
    setConversations([]);
    setActiveId(null);
  }, []);

  const setUserName = useCallback((userName: string) => {
    const cleaned = userName.trim().slice(0, 32) || 'Friend';
    setSettings((prev) => ({ ...prev, userName: cleaned }));
  }, []);

  const setLanguage = useCallback((language: LanguageMode) => {
    setSettings((prev) => ({ ...prev, language }));
  }, []);

  const setTone = useCallback((tone: ResponseTone) => {
    setSettings((prev) => ({ ...prev, tone }));
  }, []);

  const setAgent = useCallback((agent: AgentMode) => {
    setSettings((prev) => ({
      ...prev,
      agent,
      smartSearch: agent === 'research' ? true : prev.smartSearch,
    }));
  }, []);

  const setReasoningDepth = useCallback((reasoningDepth: ReasoningDepth) => {
    setSettings((prev) => ({ ...prev, reasoningDepth }));
  }, []);

  const setSmartSearch = useCallback((smartSearch: boolean) => {
    setSettings((prev) => ({ ...prev, smartSearch }));
  }, []);

  const setAutoSpeak = useCallback((autoSpeak: boolean) => {
    setSettings((prev) => ({ ...prev, autoSpeak }));
  }, []);

  const setContinuousVoice = useCallback((continuousVoice: boolean) => {
    setSettings((prev) => ({ ...prev, continuousVoice }));
  }, []);

  const setGlowMode = useCallback((glowMode: boolean) => {
    setSettings((prev) => ({ ...prev, glowMode }));
  }, []);

  const startTurn = useCallback(
    (
      userText: string,
      detectedLang: 'en' | 'hi',
      targetConversationId: string | null,
      options?: StartTurnOptions
    ): {
      conversationId: string;
      userMessageId: string;
      assistantMessageId: string;
      historyForRequest: ChatMessage[];
    } => {
      const now = Date.now();
      const userMessage: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: userText,
        createdAt: now,
        language: detectedLang,
        imageName: options?.imageName,
        imagePreview: options?.imagePreview,
        suggestedMemories: options?.suggestedMemories,
      };
      const assistantMessage: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        content: '',
        createdAt: now + 1,
        language: detectedLang,
        isStreaming: true,
        agent: options?.agent ?? settings.agent,
        usedSearch: options?.usedSearch ?? settings.smartSearch,
      };

      const existing = targetConversationId
        ? conversations.find((c) => c.id === targetConversationId)
        : undefined;

      if (existing) {
        const updatedMessages = [...existing.messages, userMessage];
        setConversations((prev) =>
          prev.map((c) =>
            c.id === existing.id
              ? {
                  ...c,
                  updatedAt: now,
                  title:
                    c.messages.length === 0
                      ? deriveConversationTitle(updatedMessages, settings.language)
                      : c.title,
                  messages: [...updatedMessages, assistantMessage],
                }
              : c
          )
        );
        return {
          conversationId: existing.id,
          userMessageId: userMessage.id,
          assistantMessageId: assistantMessage.id,
          historyForRequest: updatedMessages,
        };
      }

      const newConvId = generateId();
      const newConversation: Conversation = {
        id: newConvId,
        title: deriveConversationTitle([userMessage], settings.language),
        createdAt: now,
        updatedAt: now,
        messages: [userMessage, assistantMessage],
      };
      setConversations((prev) => [newConversation, ...prev]);
      setActiveId(newConvId);
      return {
        conversationId: newConvId,
        userMessageId: userMessage.id,
        assistantMessageId: assistantMessage.id,
        historyForRequest: [userMessage],
      };
    },
    [conversations, settings.agent, settings.language, settings.smartSearch]
  );

  const appendAssistantDelta = useCallback(
    (conversationId: string, assistantMessageId: string, delta: string) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId
            ? c
            : {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, content: m.content + delta } : m
                ),
              }
        )
      );
    },
    []
  );

  const setAssistantSources = useCallback(
    (conversationId: string, assistantMessageId: string, sources: CitationSource[]) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, sources, usedSearch: true } : m
                ),
              }
        )
      );
    },
    []
  );

  const dismissMemorySuggestion = useCallback(
    (conversationId: string, messageId: string, memoryText: string) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId
                    ? {
                        ...m,
                        suggestedMemories: (m.suggestedMemories ?? []).filter(
                          (item) => item !== memoryText
                        ),
                      }
                    : m
                ),
              }
        )
      );
    },
    []
  );

  const finalizeAssistantMessage = useCallback(
    (conversationId: string, assistantMessageId: string, error?: string) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId
            ? c
            : {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, isStreaming: false, ...(error ? { error } : {}) }
                    : m
                ),
              }
        )
      );
    },
    []
  );

  const prepareRetry = useCallback(
    (
      conversationId: string,
      failedAssistantId: string
    ): { assistantMessageId: string; historyForRequest: ChatMessage[] } | null => {
      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) return null;
      const idx = conv.messages.findIndex((m) => m.id === failedAssistantId);
      if (idx <= 0) return null;
      const historyForRequest = conv.messages.slice(0, idx);
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== conversationId
            ? c
            : {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === failedAssistantId
                    ? {
                        ...m,
                        content: '',
                        error: undefined,
                        isStreaming: true,
                        sources: undefined,
                        createdAt: Date.now(),
                      }
                    : m
                ),
              }
        )
      );
      return { assistantMessageId: failedAssistantId, historyForRequest };
    },
    [conversations]
  );

  return {
    conversations,
    activeConversation,
    activeId,
    settings,
    createNewChat,
    selectConversation,
    deleteConversation,
    clearAllConversations,
    setUserName,
    setLanguage,
    setTone,
    setAgent,
    setReasoningDepth,
    setSmartSearch,
    setAutoSpeak,
    setContinuousVoice,
    setGlowMode,
    startTurn,
    appendAssistantDelta,
    setAssistantSources,
    dismissMemorySuggestion,
    finalizeAssistantMessage,
    prepareRetry,
  };
}
