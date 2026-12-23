import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LayoutGrid,
  Menu,
  Plus,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { getUIStrings, type QuickPrompt } from './data/i18n';
import {
  detectMemorySuggestions,
  detectScriptLanguage,
  resolveActiveLanguage,
  sanitizeMessageText,
} from './utils/chatLogic';
import { processImageFile } from './utils/imageHelper';
import { useChatStore } from './hooks/useChatStore';
import { useWorkspaceStore } from './hooks/useWorkspaceStore';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useSpeech } from './hooks/useSpeech';
import { useHandsFreeVoice } from './hooks/useHandsFreeVoice';
import { Sidebar } from './components/Sidebar';
import { RightPanel } from './components/RightPanel';
import { WelcomeScreen } from './components/WelcomeScreen';
import { MessageBubble } from './components/MessageBubble';
import { ChatComposer } from './components/ChatComposer';
import { HandsFreePanel } from './components/HandsFreePanel';
import { DashboardView } from './components/DashboardView';
import { TasksCalendarView } from './components/TasksCalendarView';
import { MemoryNotesView } from './components/MemoryNotesView';
import { IntegrationsView } from './components/IntegrationsView';
import { SettingsView } from './components/SettingsView';
import type {
  AgentMode,
  AppSection,
  ChatMessage,
  CitationSource,
  ImageAttachment,
} from './types/chat';

export default function App() {
  const {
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
  } = useChatStore();

  const workspace = useWorkspaceStore();
  const isOnline = useOnlineStatus();
  const speech = useSpeech();

  const [activeSection, setActiveSection] = useState<AppSection>('chat');
  const [draft, setDraft] = useState('');
  const [attachedImage, setAttachedImage] = useState<ImageAttachment | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [aiServerReady, setAiServerReady] = useState<boolean | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handsFreeCompleteRef = useRef<
    (messageId: string, replyText: string, error?: string) => void
  >(() => undefined);
  const handsFreeOpenRef = useRef(false);
  const sendMessageRef = useRef<
    (
      rawText: string,
      override?: { agent?: AgentMode; useSearch?: boolean; image?: ImageAttachment | null }
    ) => void
  >(() => undefined);

  const strings = useMemo(() => getUIStrings(settings.language), [settings.language]);
  const uiLang = resolveActiveLanguage(settings.language);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Check real server AI readiness for the Control Dashboard
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { aiReady?: boolean }) => {
        if (active && typeof data.aiReady === 'boolean') {
          setAiServerReady(data.aiReady);
        }
      })
      .catch(() => {
        if (active) setAiServerReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  }, []);

  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 96;
    shouldAutoScrollRef.current = nearBottom;
    setShowScrollBottom(
      activeSection === 'chat' && !nearBottom && Boolean(activeConversation?.messages.length)
    );
  }, [activeConversation?.messages.length, activeSection]);

  useEffect(() => {
    if (activeSection === 'chat' && shouldAutoScrollRef.current) {
      scrollToBottom(false);
    }
  }, [activeConversation?.messages, activeSection, scrollToBottom]);

  useEffect(() => {
    shouldAutoScrollRef.current = true;
    setShowScrollBottom(false);
    if (activeSection === 'chat') {
      scrollToBottom(false);
    }
  }, [activeId, activeSection, scrollToBottom]);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const streamReply = useCallback(
    async (
      conversationId: string,
      assistantMessageId: string,
      historyMessages: ChatMessage[],
      requestOptions?: {
        agent?: AgentMode;
        useSearch?: boolean;
        image?: ImageAttachment | null;
      }
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);
      let fullReply = '';

      const effectiveAgent = requestOptions?.agent ?? settings.agent;
      const effectiveSearch = requestOptions?.useSearch ?? settings.smartSearch;

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: historyMessages.map((m) => ({
              role: m.role,
              content: m.content,
              error: m.error,
            })),
            language: settings.language,
            tone: settings.tone,
            agent: effectiveAgent,
            reasoningDepth: settings.reasoningDepth,
            useSearch: effectiveSearch,
            userName: settings.userName,
            memories: workspace.approvedMemories.map((m) => ({
              text: m.text,
              category: m.category,
            })),
            image: requestOptions?.image
              ? {
                  mime_type: requestOptions.image.mimeType,
                  data: requestOptions.image.data,
                }
              : undefined,
          }),
        });

        const contentType = res.headers.get('content-type') || '';
        if (!res.ok && !contentType.includes('text/event-stream')) {
          let errText = 'Could not connect to MAYA AI. Please try again.';
          try {
            const payload = (await res.json()) as { error?: string };
            if (payload?.error) errText = payload.error;
          } catch {
            // keep default error text
          }
          finalizeAssistantMessage(conversationId, assistantMessageId, errText);
          handsFreeCompleteRef.current(assistantMessageId, '', errText);
          return;
        }

        const reader = res.body?.getReader();
        if (!reader) {
          const errText = 'Streaming response was unavailable. Please try again.';
          finalizeAssistantMessage(conversationId, assistantMessageId, errText);
          handsFreeCompleteRef.current(assistantMessageId, '', errText);
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';
        let streamError: string | undefined;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';

          for (const chunk of parts) {
            const line = chunk.trim();
            if (!line.startsWith('data:')) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;
            try {
              const evt = JSON.parse(jsonStr) as {
                type: 'delta' | 'sources' | 'done' | 'error';
                text?: string;
                sources?: CitationSource[];
                message?: string;
              };
              if (evt.type === 'delta' && evt.text) {
                fullReply += evt.text;
                appendAssistantDelta(conversationId, assistantMessageId, evt.text);
              } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
                setAssistantSources(conversationId, assistantMessageId, evt.sources);
              } else if (evt.type === 'error') {
                streamError = evt.message || 'An error occurred while generating a reply.';
              }
            } catch {
              // skip malformed frame
            }
          }
        }

        if (streamError && !fullReply) {
          finalizeAssistantMessage(conversationId, assistantMessageId, streamError);
          handsFreeCompleteRef.current(assistantMessageId, '', streamError);
        } else if (!fullReply) {
          const emptyErr = 'No reply was received. Please retry.';
          finalizeAssistantMessage(conversationId, assistantMessageId, emptyErr);
          handsFreeCompleteRef.current(assistantMessageId, '', emptyErr);
        } else {
          finalizeAssistantMessage(conversationId, assistantMessageId);
          if (handsFreeOpenRef.current) {
            handsFreeCompleteRef.current(assistantMessageId, fullReply);
          } else if (settings.autoSpeak) {
            speech.speakText(assistantMessageId, fullReply, settings.language, { force: true });
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          finalizeAssistantMessage(conversationId, assistantMessageId);
        } else {
          const netErr = 'Unable to reach MAYA AI. Check your connection and try again.';
          finalizeAssistantMessage(conversationId, assistantMessageId, netErr);
          handsFreeCompleteRef.current(assistantMessageId, '', netErr);
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [
      appendAssistantDelta,
      finalizeAssistantMessage,
      setAssistantSources,
      settings.agent,
      settings.autoSpeak,
      settings.language,
      settings.reasoningDepth,
      settings.smartSearch,
      settings.tone,
      settings.userName,
      speech,
      workspace.approvedMemories,
    ]
  );

  const sendMessage = useCallback(
    (
      rawText: string,
      override?: { agent?: AgentMode; useSearch?: boolean; image?: ImageAttachment | null }
    ) => {
      const activeImg = override?.image !== undefined ? override.image : attachedImage;
      const fallbackText = activeImg ? 'Please analyze this image and explain what you see.' : '';
      const cleaned = sanitizeMessageText(rawText || fallbackText);
      if (!cleaned || isStreaming) return;

      speech.clearVoiceError();
      if (speech.isListening) speech.stopListening();

      const detected =
        settings.language === 'auto'
          ? detectScriptLanguage(cleaned)
          : settings.language === 'hi'
            ? 'hi'
            : 'en';

      const suggestedMemories = detectMemorySuggestions(cleaned).filter(
        (suggestion) =>
          !workspace.memories.some((m) => m.text.toLowerCase() === suggestion.toLowerCase())
      );

      setActiveSection('chat');
      shouldAutoScrollRef.current = true;
      setDraft('');
      setAttachedImage(null);

      const turn = startTurn(cleaned, detected, activeId, {
        agent: override?.agent ?? settings.agent,
        usedSearch: override?.useSearch ?? settings.smartSearch,
        imageName: activeImg?.name,
        imagePreview: activeImg?.previewUrl,
        suggestedMemories: suggestedMemories.length > 0 ? suggestedMemories : undefined,
      });

      void streamReply(turn.conversationId, turn.assistantMessageId, turn.historyForRequest, {
        agent: override?.agent ?? settings.agent,
        useSearch: override?.useSearch ?? settings.smartSearch,
        image: activeImg,
      });
    },
    [
      activeId,
      attachedImage,
      isStreaming,
      settings.agent,
      settings.language,
      settings.smartSearch,
      speech,
      startTurn,
      streamReply,
      workspace.memories,
    ]
  );

  const handleSelectQuickPrompt = useCallback(
    (item: QuickPrompt) => {
      if (item.action === 'image') {
        fileInputRef.current?.click();
        return;
      }
      if (item.agent) setAgent(item.agent);
      if (item.useSearch) setSmartSearch(true);
      sendMessage(item.prompt, {
        agent: item.agent ?? settings.agent,
        useSearch: item.useSearch ?? settings.smartSearch,
      });
    },
    [sendMessage, setAgent, setSmartSearch, settings.agent, settings.smartSearch]
  );

  const handleSelectImage = useCallback(
    async (file: File) => {
      try {
        const processed = await processImageFile(file);
        setAttachedImage(processed);
        setActiveSection('chat');
        showToast(`Attached ${processed.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not attach image.');
      }
    },
    [showToast]
  );

  const handleExtractTasks = useCallback(
    async (replyText: string) => {
      try {
        const res = await fetch('/api/tasks/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: replyText }),
        });
        const data = (await res.json()) as {
          tasks?: Array<{
            title: string;
            dueDate?: string;
            dueTime?: string;
            priority?: 'low' | 'medium' | 'high';
            category?: string;
          }>;
          error?: string;
        };
        if (!res.ok || !Array.isArray(data.tasks) || data.tasks.length === 0) {
          showToast(data.error || 'No clear action items found in this reply.');
          return;
        }
        data.tasks.forEach((t) =>
          workspace.addTask({
            title: t.title,
            dueDate: t.dueDate,
            dueTime: t.dueTime,
            priority: t.priority,
            category: t.category || 'AI Plan',
            reminderEnabled: true,
          })
        );
        showToast(`Added ${data.tasks.length} task${data.tasks.length > 1 ? 's' : ''} to Tasks!`);
      } catch {
        showToast('Could not extract tasks right now.');
      }
    },
    [showToast, workspace]
  );

  const handleRetry = useCallback(
    (failedAssistantId: string) => {
      if (!activeConversation || isStreaming) return;
      const prepared = prepareRetry(activeConversation.id, failedAssistantId);
      if (!prepared) return;
      void streamReply(
        activeConversation.id,
        prepared.assistantMessageId,
        prepared.historyForRequest
      );
    },
    [activeConversation, isStreaming, prepareRetry, streamReply]
  );

  sendMessageRef.current = sendMessage;

  const handsFree = useHandsFreeVoice({
    language: settings.language,
    continuousVoice: settings.continuousVoice,
    permissionState: speech.permissionState,
    requestMicPermission: speech.requestMicPermission,
    speakText: speech.speakText,
    stopSpeaking: speech.stopSpeaking,
    onSendTranscript: (text) => sendMessageRef.current(text),
    onCancelStreaming: stopStreaming,
    permissionDeniedMessage: strings.handsFreePermissionDenied,
    unsupportedMessage: strings.handsFreePermissionUnsupported,
    noSpeechMessage: strings.handsFreeNoSpeechTip,
    backgroundPausedMessage: strings.handsFreeBackgroundPausedNote,
  });

  handsFreeCompleteRef.current = handsFree.onAssistantReplyComplete;
  handsFreeOpenRef.current = handsFree.isOpen;

  const handleToggleMic = useCallback(() => {
    void speech.startListening(
      settings.language,
      (transcript) => setDraft(transcript),
      strings.micUnsupported,
      strings.handsFreePermissionDenied
    );
  }, [settings.language, speech, strings.handsFreePermissionDenied, strings.micUnsupported]);

  const handleRetryMic = useCallback(async () => {
    const res = await speech.requestMicPermission();
    if (res.state === 'granted') {
      showToast('Microphone permission granted!');
      void speech.startListening(
        settings.language,
        (transcript) => setDraft(transcript),
        strings.micUnsupported,
        strings.handsFreePermissionDenied
      );
    }
  }, [settings.language, showToast, speech, strings.handsFreePermissionDenied, strings.micUnsupported]);

  const pendingTaskCount = workspace.tasks.filter((t) => !t.completed).length;
  const pendingMemoryCount = workspace.pendingMemories.length;

  return (
    <div
      className={`${
        settings.glowMode ? 'maya-ambient-backdrop' : 'maya-subtle-backdrop'
      } flex h-[100dvh] w-full overflow-hidden text-slate-100`}
    >
      {/* Left Navigation Sidebar matching screenshot */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        conversations={conversations}
        activeId={activeId}
        userName={settings.userName}
        glowMode={settings.glowMode}
        pendingTaskCount={pendingTaskCount}
        pendingMemoryCount={pendingMemoryCount}
        strings={strings}
        onNewChat={() => {
          stopStreaming();
          speech.stopSpeaking();
          createNewChat();
          setActiveSection('chat');
        }}
        onSelectChat={(id) => {
          stopStreaming();
          speech.stopSpeaking();
          selectConversation(id);
          setActiveSection('chat');
        }}
        onDeleteChat={deleteConversation}
        onToggleGlowMode={() => setGlowMode(!settings.glowMode)}
        onEditUserName={setUserName}
      />

      {/* Center Stage */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Compact single-row top header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-blue-400/10 bg-[#040914]/82 px-3 backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={strings.openHistoryAria}
              className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.06] hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <span className="truncate font-display text-base font-semibold tracking-tight text-white whitespace-nowrap">
              {activeSection === 'chat'
                ? activeConversation
                  ? activeConversation.title
                  : 'MAYA AI'
                : activeSection.charAt(0).toUpperCase() + activeSection.slice(1)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              aria-pressed={settings.autoSpeak}
              aria-label={strings.autoVoiceToggleAria}
              onClick={() => {
                if (settings.autoSpeak) speech.stopSpeaking();
                setAutoSpeak(!settings.autoSpeak);
              }}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                settings.autoSpeak
                  ? 'border-sky-400/40 bg-blue-600/22 text-sky-100'
                  : 'border-blue-400/15 bg-[#081327] text-slate-400 hover:text-white'
              }`}
            >
              {settings.autoSpeak ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {settings.autoSpeak ? strings.autoVoiceOn : strings.autoVoiceOff}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const cycle: Record<string, 'auto' | 'en' | 'hi' | 'hinglish'> = {
                  auto: 'hinglish',
                  hinglish: 'hi',
                  hi: 'en',
                  en: 'auto',
                };
                setLanguage(cycle[settings.language] ?? 'auto');
              }}
              aria-label="Cycle language mode"
              className="flex min-h-[36px] items-center justify-center rounded-xl border border-blue-400/20 bg-[#081327] px-2.5 text-xs font-medium text-sky-200 transition-colors hover:border-sky-400/40 whitespace-nowrap"
            >
              {settings.language === 'hi'
                ? 'हिन्दी'
                : settings.language === 'hinglish'
                  ? 'Hinglish'
                  : settings.language === 'en'
                    ? 'English'
                    : 'Auto'}
            </button>

            {activeSection === 'chat' && (
              <button
                type="button"
                onClick={() => {
                  stopStreaming();
                  speech.stopSpeaking();
                  createNewChat();
                }}
                aria-label={strings.newChat}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.06] hover:text-white lg:hidden"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setRightPanelOpen(true)}
              aria-label="Open Integrations and Tasks panel"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-blue-400/18 bg-[#081327] text-sky-300 hover:bg-[#10203d] xl:hidden"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Offline notice */}
        {!isOnline && (
          <div
            role="status"
            className="flex shrink-0 items-center justify-center gap-2 border-b border-amber-400/20 bg-amber-950/50 px-4 py-1.5 text-xs text-amber-200"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>{strings.offlineMessage}</span>
          </div>
        )}

        {/* Active Reminder Toast */}
        {workspace.activeReminderToast && (
          <div
            role="alert"
            className="flex shrink-0 items-center justify-between gap-3 border-b border-sky-400/30 bg-blue-950/80 px-4 py-2 text-xs text-sky-100"
          >
            <span className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-sky-300" />
              <span>
                <strong>Reminder:</strong> {workspace.activeReminderToast.title}
              </span>
            </span>
            <button
              type="button"
              onClick={workspace.dismissReminderToast}
              aria-label="Dismiss reminder"
              className="rounded-lg p-1 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Main Viewport switched by Sidebar Navigation */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="maya-scroll relative flex-1 overflow-y-auto"
        >
          {activeSection === 'chat' && (
            <>
              {!activeConversation || activeConversation.messages.length === 0 ? (
                <WelcomeScreen
                  userName={settings.userName}
                  strings={strings}
                  language={settings.language}
                  isListening={speech.isListening}
                  isSpeaking={Boolean(speech.speakingMessageId)}
                  activeAgent={settings.agent}
                  onSelectPrompt={handleSelectQuickPrompt}
                  onLanguageChange={setLanguage}
                  onOpenVoice={() => {
                    speech.stopListening();
                    void handsFree.startSession();
                  }}
                />
              ) : (
                <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-5 pb-6 sm:px-6">
                  {activeConversation.messages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      uiLang={uiLang}
                      strings={strings}
                      isSpeaking={speech.speakingMessageId === msg.id}
                      onToggleSpeak={() =>
                        speech.speakText(msg.id, msg.content, settings.language)
                      }
                      onRetry={msg.error ? () => handleRetry(msg.id) : undefined}
                      onApproveMemory={(text) => {
                        workspace.addMemory(text, 'fact', true);
                        dismissMemorySuggestion(activeConversation.id, msg.id, text);
                        showToast('Memory saved & approved!');
                      }}
                      onDismissMemory={(text) =>
                        dismissMemorySuggestion(activeConversation.id, msg.id, text)
                      }
                      onExtractTasks={
                        msg.role === 'assistant' ? handleExtractTasks : undefined
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeSection === 'dashboard' && (
            <DashboardView
              settings={settings}
              aiServerReady={aiServerReady}
              speechSupported={speech.speechSupported}
              ttsSupported={speech.ttsSupported}
              micPermission={speech.permissionState}
              notificationPermission={workspace.notificationPermission}
              conversationCount={conversations.length}
              tasks={workspace.tasks}
              memories={workspace.memories}
              onTestMic={() => {
                void speech.requestMicPermission().then((r) => {
                  showToast(
                    r.state === 'granted'
                      ? 'Microphone permission granted!'
                      : 'Microphone blocked — check browser/Android settings.'
                  );
                });
              }}
              onRequestNotifications={() => {
                void workspace.requestNotificationPermission().then((p) => {
                  showToast(
                    p === 'granted'
                      ? 'Reminder notifications enabled!'
                      : 'Notifications remain in-app only.'
                  );
                });
              }}
              onToggleAutoSpeak={() => {
                if (settings.autoSpeak) speech.stopSpeaking();
                setAutoSpeak(!settings.autoSpeak);
              }}
              onToggleSmartSearch={() => setSmartSearch(!settings.smartSearch)}
              onAgentChange={setAgent}
              onReasoningChange={setReasoningDepth}
              onNavigate={setActiveSection}
              onOpenVoice={() => {
                speech.stopListening();
                void handsFree.startSession();
              }}
            />
          )}

          {(activeSection === 'tasks' || activeSection === 'calendar') && (
            <TasksCalendarView
              mode={activeSection}
              tasks={workspace.tasks}
              notificationPermission={workspace.notificationPermission}
              onAddTask={workspace.addTask}
              onToggleTask={workspace.toggleTask}
              onToggleReminder={workspace.toggleTaskReminder}
              onDeleteTask={workspace.deleteTask}
              onRequestNotifications={() => {
                void workspace.requestNotificationPermission();
              }}
            />
          )}

          {activeSection === 'notes' && (
            <MemoryNotesView
              memories={workspace.memories}
              onAddMemory={workspace.addMemory}
              onApproveMemory={workspace.approveMemory}
              onToggleApproval={workspace.toggleMemoryApproval}
              onDeleteMemory={workspace.deleteMemory}
              onClearAll={workspace.clearAllMemories}
            />
          )}

          {activeSection === 'integrations' && (
            <IntegrationsView
              integrations={workspace.integrations}
              micPermission={speech.permissionState}
              notificationPermission={workspace.notificationPermission}
              onSetIntegration={workspace.setIntegrationEnabled}
              onRequestMic={() => {
                void speech.requestMicPermission().then((r) => {
                  showToast(
                    r.state === 'granted'
                      ? 'Microphone access verified!'
                      : 'Microphone permission blocked. Check Android/browser settings.'
                  );
                });
              }}
              onRequestNotifications={() => {
                void workspace.requestNotificationPermission();
              }}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              strings={strings}
              conversationCount={conversations.length}
              onUserNameChange={setUserName}
              onLanguageChange={setLanguage}
              onToneChange={setTone}
              onAgentChange={setAgent}
              onReasoningChange={setReasoningDepth}
              onAutoSpeakChange={setAutoSpeak}
              onContinuousVoiceChange={setContinuousVoice}
              onGlowModeChange={setGlowMode}
              onClearHistory={clearAllConversations}
            />
          )}
        </main>

        {/* Scroll to bottom button */}
        {showScrollBottom && activeSection === 'chat' && (
          <button
            type="button"
            onClick={() => {
              shouldAutoScrollRef.current = true;
              scrollToBottom(true);
            }}
            aria-label="Scroll to latest message"
            className="absolute bottom-[118px] left-1/2 z-20 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-blue-400/35 bg-[#081327]/95 text-sky-200 shadow-lg backdrop-blur-md hover:bg-[#10203d]"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        )}

        {/* Chat Composer (shown in Chat view) */}
        {activeSection === 'chat' && (
          <ChatComposer
            value={draft}
            onChange={setDraft}
            onSubmit={() => sendMessage(draft)}
            onStop={stopStreaming}
            onToggleMic={handleToggleMic}
            onRetryMic={() => void handleRetryMic()}
            onClearVoiceError={speech.clearVoiceError}
            onOpenHandsFree={() => {
              speech.stopListening();
              void handsFree.startSession();
            }}
            attachedImage={attachedImage}
            onSelectImage={(file) => void handleSelectImage(file)}
            onClearImage={() => setAttachedImage(null)}
            smartSearch={settings.smartSearch}
            onToggleSmartSearch={() => setSmartSearch(!settings.smartSearch)}
            activeAgent={settings.agent}
            onAgentChange={setAgent}
            reasoningDepth={settings.reasoningDepth}
            onReasoningChange={setReasoningDepth}
            fileInputRef={fileInputRef}
            isStreaming={isStreaming}
            isListening={speech.isListening}
            permissionState={speech.permissionState}
            voiceError={speech.voiceError}
            micErrorCode={speech.micErrorCode}
            strings={strings}
          />
        )}

        {/* Non-blocking status toast */}
        {toastMsg && (
          <div
            role="status"
            className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-sky-400/35 bg-[#07152e]/95 px-4 py-2 text-xs font-medium text-sky-100 shadow-xl backdrop-blur-md"
          >
            {toastMsg}
          </div>
        )}
      </div>

      {/* Right Panel matching screenshot: Integrations + Today's Tasks + Productivity Ring */}
      <RightPanel
        tasks={workspace.tasks}
        memories={workspace.memories}
        integrations={workspace.integrations}
        notificationPermission={workspace.notificationPermission}
        onToggleTask={workspace.toggleTask}
        onNavigate={setActiveSection}
        isMobileOpen={rightPanelOpen}
        onCloseMobile={() => setRightPanelOpen(false)}
      />

      {/* Full-screen Hands-Free Voice Conversation with Robot + Animated AI Waveform */}
      <HandsFreePanel
        isOpen={handsFree.isOpen}
        phase={handsFree.phase}
        language={settings.language}
        autoSpeak={settings.autoSpeak}
        continuousVoice={settings.continuousVoice}
        liveTranscript={handsFree.liveTranscript}
        lastUserTranscript={handsFree.lastUserTranscript}
        lastAssistantReply={handsFree.lastAssistantReply}
        errorMessage={handsFree.errorMessage}
        errorCode={handsFree.errorCode}
        statusNote={handsFree.statusNote}
        strings={strings}
        onLanguageChange={setLanguage}
        onToggleAutoSpeak={() => {
          if (settings.autoSpeak) speech.stopSpeaking();
          setAutoSpeak(!settings.autoSpeak);
        }}
        onToggleContinuous={() => setContinuousVoice(!settings.continuousVoice)}
        onPause={handsFree.pauseSession}
        onResume={handsFree.resumeSession}
        onRetryPermission={() => void handsFree.retryWithPermission()}
        onSendNow={handsFree.sendNow}
        onInterruptAndListen={handsFree.interruptAndListen}
        onEnd={handsFree.endSession}
      />
    </div>
  );
}
