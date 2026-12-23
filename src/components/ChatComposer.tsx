import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  AudioLines,
  Brain,
  Globe,
  ImagePlus,
  Mic,
  MicOff,
  Send,
  Square,
  X,
} from 'lucide-react';
import { AGENT_OPTIONS, type UIStrings } from '../data/i18n';
import { MicPermissionBanner } from './MicPermissionBanner';
import type { MicErrorCode, MicPermissionState } from '../utils/voiceState';
import type { AgentMode, ImageAttachment, ReasoningDepth } from '../types/chat';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  onToggleMic: () => void;
  onRetryMic: () => void;
  onClearVoiceError: () => void;
  onOpenHandsFree: () => void;
  attachedImage: ImageAttachment | null;
  onSelectImage: (file: File) => void;
  onClearImage: () => void;
  smartSearch: boolean;
  onToggleSmartSearch: () => void;
  activeAgent: AgentMode;
  onAgentChange: (agent: AgentMode) => void;
  reasoningDepth: ReasoningDepth;
  onReasoningChange: (depth: ReasoningDepth) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  isStreaming: boolean;
  isListening: boolean;
  permissionState: MicPermissionState;
  voiceError: string | null;
  micErrorCode: MicErrorCode | null;
  strings: UIStrings;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  onToggleMic,
  onRetryMic,
  onClearVoiceError,
  onOpenHandsFree,
  attachedImage,
  onSelectImage,
  onClearImage,
  smartSearch,
  onToggleSmartSearch,
  activeAgent,
  onAgentChange,
  reasoningDepth,
  onReasoningChange,
  fileInputRef,
  isStreaming,
  isListening,
  permissionState,
  voiceError,
  micErrorCode,
  strings,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [value]);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      onStop();
      return;
    }
    if (!value.trim() && !attachedImage) return;
    onSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isStreaming && (value.trim() || attachedImage)) {
        onSubmit();
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onSelectImage(file);
    e.target.value = '';
  };

  const canSend = value.trim().length > 0 || Boolean(attachedImage);
  const currentAgentMeta = AGENT_OPTIONS.find((a) => a.id === activeAgent) ?? AGENT_OPTIONS[0];

  return (
    <div className="shrink-0 bg-gradient-to-t from-[#030712] via-[#030712]/96 to-transparent px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        {/* Actionable Microphone Permission Instructions + Retry */}
        {micErrorCode && (
          <div className="mb-2.5">
            <MicPermissionBanner
              compact
              errorCode={micErrorCode}
              strings={strings}
              onRetry={onRetryMic}
              onDismiss={onClearVoiceError}
            />
          </div>
        )}

        {!micErrorCode && (isListening || voiceError) && (
          <p
            role="status"
            className={`mb-2 px-2 text-center text-xs ${
              voiceError ? 'text-amber-300' : 'text-sky-300'
            }`}
          >
            {voiceError || strings.listeningText}
          </p>
        )}

        {/* Attached image preview */}
        {attachedImage && (
          <div className="mb-2 flex items-center gap-2.5 rounded-xl border border-blue-400/25 bg-[#081327] p-2">
            <img
              src={attachedImage.previewUrl}
              alt={attachedImage.name}
              className="h-12 w-12 shrink-0 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white">{attachedImage.name}</p>
              <p className="text-[11px] text-sky-300">Ready for AI image analysis</p>
            </div>
            <button
              type="button"
              onClick={onClearImage}
              aria-label="Remove attached image"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Hidden file input for Gemini Vision image understanding */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />

        {/* Composer row matching screenshot: [Mic] [Rounded Navy Input] [Send Blue Circle] */}
        <form onSubmit={handleFormSubmit} className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleMic}
            aria-label={isListening ? strings.micStopAria : strings.micStartAria}
            aria-pressed={isListening}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 ${
              isListening
                ? 'border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_20px_rgba(56,189,248,0.45)]'
                : permissionState === 'denied'
                  ? 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'border-blue-400/20 bg-[#081327] text-slate-300 hover:border-sky-400/45 hover:text-white'
            }`}
          >
            {permissionState === 'denied' ? (
              <MicOff className="h-5 w-5" />
            ) : (
              <Mic className="h-5 w-5" />
            )}
          </button>

          <div className="maya-composer-focus flex flex-1 items-center gap-1 rounded-full border border-blue-400/20 bg-[#081327]/95 pr-2 pl-4 transition-all duration-200">
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={strings.composerPlaceholder}
              aria-label={strings.composerPlaceholder}
              className="maya-scroll max-h-[132px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[14px] leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none sm:text-[15px]"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach image for AI analysis"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-sky-200 focus-visible:outline-2 focus-visible:outline-sky-400"
            >
              <ImagePlus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="submit"
            disabled={!isStreaming && !canSend}
            aria-label={isStreaming ? strings.stopAria : strings.sendAria}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-300 ${
              isStreaming
                ? 'border border-sky-400/50 bg-blue-500/30 text-sky-100'
                : canSend
                  ? 'maya-send-glow bg-gradient-to-br from-sky-400 to-blue-600 text-white hover:brightness-110 active:scale-95'
                  : 'bg-blue-600/85 text-white/90 hover:bg-blue-500 disabled:opacity-55'
            }`}
          >
            {isStreaming ? (
              <Square className="h-4 w-4 fill-current" />
            ) : (
              <Send className="h-[18px] w-[18px]" />
            )}
          </button>
        </form>

        {/* Bottom 4 quick action buttons matching screenshot */}
        <div className="relative mt-2.5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            aria-pressed={smartSearch}
            onClick={onToggleSmartSearch}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              smartSearch
                ? 'border-sky-400/55 bg-blue-600/30 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                : 'border-blue-400/16 bg-[#081327]/90 text-slate-300 hover:border-blue-400/35 hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5 text-sky-300" />
            <span>Smart Search</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-blue-400/16 bg-[#081327]/90 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-blue-400/35 hover:text-white whitespace-nowrap"
          >
            <ImagePlus className="h-3.5 w-3.5 text-sky-300" />
            <span>Analyze Image</span>
          </button>

          <div className="relative">
            <button
              type="button"
              aria-expanded={agentMenuOpen}
              onClick={() => setAgentMenuOpen((p) => !p)}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                activeAgent !== 'general' || reasoningDepth !== 'fast'
                  ? 'border-sky-400/55 bg-blue-600/30 text-sky-100'
                  : 'border-blue-400/16 bg-[#081327]/90 text-slate-300 hover:border-blue-400/35 hover:text-white'
              }`}
            >
              <Brain className="h-3.5 w-3.5 text-sky-300" />
              <span>{currentAgentMeta.shortName}</span>
            </button>

            {agentMenuOpen && (
              <div className="absolute right-0 bottom-11 z-40 w-64 rounded-2xl border border-blue-400/25 bg-[#071124] p-2.5 shadow-2xl sm:left-1/2 sm:right-auto sm:-translate-x-1/2">
                <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400">
                  Specialized AI Agent
                </p>
                <div className="space-y-1">
                  {AGENT_OPTIONS.map((agent) => {
                    const selected = agent.id === activeAgent;
                    return (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => {
                          onAgentChange(agent.id);
                          setAgentMenuOpen(false);
                        }}
                        className={`block w-full rounded-xl px-2.5 py-2 text-left transition-colors ${
                          selected
                            ? 'bg-blue-600/30 text-white'
                            : 'text-slate-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <p className="text-xs font-medium">{agent.name}</p>
                        <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                          {agent.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2 border-t border-blue-400/15 pt-2">
                  <p className="px-2 pb-1 text-[11px] font-semibold text-slate-400">
                    Reasoning Depth
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {(['fast', 'balanced', 'deep'] as ReasoningDepth[]).map((depth) => (
                      <button
                        key={depth}
                        type="button"
                        onClick={() => {
                          onReasoningChange(depth);
                          setAgentMenuOpen(false);
                        }}
                        className={`min-h-[30px] rounded-lg text-[11px] font-medium capitalize transition-colors ${
                          reasoningDepth === depth
                            ? 'bg-blue-600/35 text-sky-100 ring-1 ring-sky-400/40'
                            : 'bg-[#0b1830] text-slate-400 hover:text-white'
                        }`}
                      >
                        {depth}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenHandsFree}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-600/20 px-3 text-xs font-medium text-sky-100 transition-colors hover:bg-blue-600/35 whitespace-nowrap"
          >
            <AudioLines className="h-3.5 w-3.5 text-sky-300" />
            <span>Voice Mode</span>
          </button>
        </div>
      </div>
    </div>
  );
}
