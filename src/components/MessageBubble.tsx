import { useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  ListPlus,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { formatShortTime, getSourceDomain } from '../utils/chatLogic';
import { AGENT_OPTIONS, type UIStrings } from '../data/i18n';
import { MayaOrb } from './MayaOrb';
import { MarkdownContent } from './MarkdownContent';
import type { ChatMessage } from '../types/chat';

interface MessageBubbleProps {
  message: ChatMessage;
  uiLang: 'en' | 'hi';
  strings: UIStrings;
  isSpeaking: boolean;
  onToggleSpeak: () => void;
  onRetry?: () => void;
  onApproveMemory?: (text: string) => void;
  onDismissMemory?: (text: string) => void;
  onExtractTasks?: (text: string) => Promise<void>;
}

export function MessageBubble({
  message,
  uiLang,
  strings,
  isSpeaking,
  onToggleSpeak,
  onRetry,
  onApproveMemory,
  onDismissMemory,
  onExtractTasks,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [extracting, setExtracting] = useState(false);

  const handleCopy = () => {
    if (!message.content) return;
    navigator.clipboard?.writeText(message.content).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleExtract = async () => {
    if (!onExtractTasks || !message.content || extracting) return;
    setExtracting(true);
    try {
      await onExtractTasks(message.content);
    } finally {
      setExtracting(false);
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="max-w-[88%] sm:max-w-[74%]">
          <div className="rounded-2xl rounded-br-md border border-blue-400/30 bg-gradient-to-br from-blue-600/30 to-blue-700/20 px-4 py-3 text-[15px] leading-[1.6] text-white shadow-[0_6px_22px_rgba(37,99,235,0.16)]">
            {message.imagePreview && (
              <div className="mb-2.5 overflow-hidden rounded-xl border border-blue-300/20">
                <img
                  src={message.imagePreview}
                  alt={message.imageName || 'Uploaded image'}
                  className="max-h-56 w-auto rounded-xl object-contain"
                />
              </div>
            )}
            {message.imageName && !message.imagePreview && (
              <p className="mb-1.5 text-xs text-sky-200">Attached: {message.imageName}</p>
            )}
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          <p className="mt-1.5 pr-1 text-right text-[11px] tabular-nums text-slate-500">
            {formatShortTime(message.createdAt, uiLang)}
          </p>
        </div>

        {/* User-approved Smart Memory proposals */}
        {message.suggestedMemories &&
          message.suggestedMemories.length > 0 &&
          onApproveMemory &&
          onDismissMemory && (
            <div className="flex w-full max-w-[88%] flex-col gap-1.5 sm:max-w-[74%]">
              {message.suggestedMemories.map((suggestion) => (
                <div
                  key={suggestion}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-400/25 bg-[#07152c] px-3 py-2 text-xs text-slate-200"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <BookmarkPlus className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                    <span className="truncate">
                      Save memory: <strong className="font-medium text-white">{suggestion}</strong>
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApproveMemory(suggestion)}
                      className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissMemory(suggestion)}
                      aria-label="Dismiss memory suggestion"
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    );
  }

  const agentLabel = message.agent
    ? AGENT_OPTIONS.find((a) => a.id === message.agent)?.shortName
    : undefined;

  return (
    <div className="flex items-start gap-3">
      <MayaOrb size="xs" thinking={Boolean(message.isStreaming)} className="mt-1" />

      <div className="min-w-0 flex-1">
        {message.error ? (
          <div className="rounded-2xl rounded-tl-md border border-red-400/30 bg-red-950/35 px-4 py-3.5 text-sm text-red-100">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
              <div className="space-y-2.5">
                <p className="leading-relaxed">{message.error}</p>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-red-300/30 bg-red-500/15 px-3.5 text-xs font-medium text-red-100 transition-colors hover:bg-red-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{strings.retryText}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : message.isStreaming && !message.content ? (
          <div
            className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-blue-400/18 bg-[#081327] px-4 py-3.5 text-sm text-sky-200"
            aria-live="polite"
          >
            <span>
              {message.usedSearch ? 'Searching the web & thinking' : strings.thinkingText}
            </span>
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-maya-dot-1" />
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-maya-dot-2" />
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-maya-dot-3" />
            </span>
          </div>
        ) : (
          <div className="maya-card rounded-2xl rounded-tl-md px-4 py-3.5">
            <MarkdownContent content={message.content} />
            {message.isStreaming && (
              <span
                aria-hidden="true"
                className="ml-1 inline-block h-4 w-1.5 translate-y-0.5 rounded-sm bg-sky-400 animate-maya-dot-1"
              />
            )}

            {/* Real clickable Google Search grounding sources */}
            {message.sources && message.sources.length > 0 && (
              <div className="mt-3.5 border-t border-blue-400/14 pt-3">
                <p className="mb-2 text-[11px] font-semibold text-sky-300">Sources</p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {message.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-xl border border-blue-400/15 bg-[#061022] px-3 py-2 text-xs text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{src.title || getSourceDomain(src.url)}</span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {getSourceDomain(src.url)}
                        </span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!message.isStreaming && !message.error && message.content && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1 pl-1">
            <span className="mr-2 text-[11px] tabular-nums text-slate-500">
              MAYA
              {agentLabel && agentLabel !== 'General' ? ` · ${agentLabel}` : ''}
              {message.usedSearch ? ' · Web' : ''}
              {' · '}
              {formatShortTime(message.createdAt, uiLang)}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={copied ? strings.copiedText : strings.copyAria}
              className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-sky-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-sky-300" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleSpeak}
              aria-label={isSpeaking ? strings.stopSpeakAria : strings.speakAria}
              className={`flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg transition-colors ${
                isSpeaking
                  ? 'bg-blue-500/20 text-sky-200'
                  : 'text-slate-400 hover:bg-white/[0.06] hover:text-sky-200'
              }`}
            >
              {isSpeaking ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
            {onExtractTasks && (
              <button
                type="button"
                onClick={handleExtract}
                disabled={extracting}
                aria-label="Turn reply into tasks"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-sky-200 disabled:opacity-50"
              >
                <ListPlus className="h-3.5 w-3.5" />
                <span>{extracting ? 'Adding…' : 'Add tasks'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
