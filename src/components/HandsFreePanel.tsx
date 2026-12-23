import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MayaOrb } from './MayaOrb';
import { AIWaveform } from './AIWaveform';
import { MicPermissionBanner } from './MicPermissionBanner';
import {
  isMicActivePhase,
  type MicErrorCode,
  type VoiceSessionPhase,
} from '../utils/voiceState';
import type { LanguageMode } from '../types/chat';
import type { UIStrings } from '../data/i18n';

interface HandsFreePanelProps {
  isOpen: boolean;
  phase: VoiceSessionPhase;
  language: LanguageMode;
  autoSpeak: boolean;
  continuousVoice: boolean;
  liveTranscript: string;
  lastUserTranscript: string;
  lastAssistantReply: string;
  errorMessage: string | null;
  errorCode: MicErrorCode | null;
  statusNote: string | null;
  strings: UIStrings;
  onLanguageChange: (mode: LanguageMode) => void;
  onToggleAutoSpeak: () => void;
  onToggleContinuous: () => void;
  onPause: () => void;
  onResume: () => void;
  onRetryPermission: () => void;
  onSendNow: () => void;
  onInterruptAndListen: () => void;
  onEnd: () => void;
}

export function HandsFreePanel({
  isOpen,
  phase,
  language,
  autoSpeak,
  continuousVoice,
  liveTranscript,
  lastUserTranscript,
  lastAssistantReply,
  errorMessage,
  errorCode,
  statusNote,
  strings,
  onLanguageChange,
  onToggleAutoSpeak,
  onToggleContinuous,
  onPause,
  onResume,
  onRetryPermission,
  onSendNow,
  onInterruptAndListen,
  onEnd,
}: HandsFreePanelProps) {
  const [showPrivacyNote, setShowPrivacyNote] = useState(false);

  if (!isOpen) return null;

  const micActive = isMicActivePhase(phase);
  const waveMode =
    phase === 'listening'
      ? 'listening'
      : phase === 'speaking'
        ? 'speaking'
        : phase === 'thinking' || phase === 'processing'
          ? 'thinking'
          : 'idle';

  const statusLabel = (() => {
    switch (phase) {
      case 'requesting-permission':
        return strings.handsFreeStatusRequesting;
      case 'listening':
        return strings.handsFreeStatusListening;
      case 'processing':
        return strings.handsFreeStatusProcessing;
      case 'thinking':
        return strings.handsFreeStatusThinking;
      case 'speaking':
        return strings.handsFreeStatusSpeaking;
      case 'paused':
        return strings.handsFreeStatusPaused;
      case 'error':
        return strings.handsFreeStatusError;
      default:
        return strings.handsFreeStatusIdle;
    }
  })();

  const helperHint = (() => {
    switch (phase) {
      case 'requesting-permission':
        return strings.handsFreeHintPermission;
      case 'listening':
        return strings.handsFreeHintListening;
      case 'processing':
      case 'thinking':
        return strings.handsFreeHintThinking;
      case 'speaking':
        return strings.handsFreeHintSpeaking;
      case 'paused':
        return strings.handsFreeHintPaused;
      case 'error':
        return errorMessage || strings.handsFreePermissionDenied;
      default:
        return strings.handsFreeHintIdle;
    }
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hands-free-heading"
      className="maya-ambient-backdrop fixed inset-0 z-50 flex h-[100dvh] w-full flex-col justify-between overflow-hidden text-slate-100"
    >
      {/* Top header */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-blue-400/12 bg-[#040812]/85 px-4 backdrop-blur-md sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5" role="status" aria-live="polite">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
              micActive
                ? 'border-sky-400/60 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.35)]'
                : phase === 'error'
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-blue-400/20 bg-[#0b1426] text-slate-300'
            }`}
          >
            {micActive ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <h2 id="hands-free-heading" className="truncate font-display text-sm font-semibold text-white">
              {strings.handsFreeTitle}
            </h2>
            <p className="truncate text-xs text-slate-300">
              <span>{micActive ? strings.handsFreeMicActive : strings.handsFreeMicOff}</span>
              <span aria-hidden="true"> · </span>
              <span
                className={
                  micActive ? 'text-sky-300' : phase === 'error' ? 'text-amber-300' : 'text-slate-400'
                }
              >
                {statusLabel}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onEnd}
          aria-label={strings.handsFreeEnd}
          className="flex min-h-[42px] items-center gap-1.5 rounded-xl border border-blue-400/20 bg-[#0b1426] px-3.5 text-sm font-medium text-slate-200 transition-colors hover:border-red-400/40 hover:bg-red-500/15 hover:text-red-100 whitespace-nowrap shrink-0"
        >
          <X className="h-4 w-4" />
          <span>{strings.handsFreeEnd}</span>
        </button>
      </div>

      {/* Main voice stage */}
      <div className="maya-scroll flex-1 overflow-y-auto px-5 py-6">
        <div className="mx-auto my-auto flex min-h-full w-full max-w-lg flex-col items-center justify-center">
          {/* Language selector including Hinglish */}
          <div
            className="mb-6 inline-flex items-center gap-1 rounded-xl border border-blue-400/15 bg-[#081327]/90 p-1"
            role="group"
            aria-label={strings.languageLabel}
          >
            {([
              { id: 'auto', label: strings.languageAuto },
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'हिन्दी' },
              { id: 'hinglish', label: 'Hinglish' },
            ] as Array<{ id: LanguageMode; label: string }>).map((item) => {
              const active = language === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onLanguageChange(item.id)}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600/35 text-sky-100 ring-1 ring-sky-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <MayaOrb
            size="hero"
            thinking={phase === 'listening' || phase === 'thinking' || phase === 'speaking'}
          />

          <AIWaveform mode={waveMode} bars={22} className="mt-4" />

          <p
            className={`mt-5 text-center font-display text-2xl font-semibold tracking-tight sm:text-3xl ${
              phase === 'error' ? 'text-amber-200' : 'text-white'
            }`}
          >
            {statusLabel}
          </p>

          {phase !== 'error' && (
            <p className="mt-1.5 max-w-md text-center text-sm leading-relaxed text-slate-300">
              {helperHint}
            </p>
          )}

          {statusNote && phase !== 'error' && (
            <p
              role="status"
              className="mt-3 max-w-md rounded-xl border border-blue-400/20 bg-[#081327]/90 px-4 py-2 text-center text-xs text-sky-200"
            >
              {statusNote}
            </p>
          )}

          {/* Actionable Android Microphone Permission Error Banner */}
          {phase === 'error' && (
            <div className="mt-4 w-full max-w-md">
              <MicPermissionBanner
                errorCode={errorCode ?? 'permission-denied'}
                strings={strings}
                onRetry={onRetryPermission}
              />
            </div>
          )}

          {(liveTranscript || lastUserTranscript || lastAssistantReply) && (
            <div className="mt-6 w-full max-w-lg space-y-2.5">
              {(liveTranscript || lastUserTranscript) && (
                <div className="rounded-2xl border border-blue-400/25 bg-blue-600/18 px-4 py-3">
                  <p className="text-[11px] font-medium text-sky-300">{strings.handsFreeYouSaidLabel}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white">
                    {liveTranscript || lastUserTranscript}
                  </p>
                </div>
              )}
              {lastAssistantReply && phase !== 'listening' && (
                <div className="maya-card rounded-2xl px-4 py-3">
                  <p className="text-[11px] font-medium text-slate-400">
                    {strings.handsFreeMayaReplyLabel}
                  </p>
                  <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-slate-200">
                    {lastAssistantReply}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 w-full max-w-lg">
            <button
              type="button"
              aria-expanded={showPrivacyNote}
              onClick={() => setShowPrivacyNote((prev) => !prev)}
              className="mx-auto flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs text-slate-400 transition-colors hover:text-sky-200"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400/80" />
              <span>{strings.handsFreeBackgroundNoticeTitle}</span>
              {showPrivacyNote ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>
            {showPrivacyNote && (
              <p className="mt-2 rounded-2xl border border-blue-400/14 bg-[#071124]/95 p-3.5 text-center text-xs leading-relaxed text-slate-300">
                {strings.handsFreeBackgroundNoticeBody}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom control bar */}
      <div className="shrink-0 border-t border-blue-400/12 bg-[#040812]/92 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2.5">
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              aria-pressed={autoSpeak}
              onClick={onToggleAutoSpeak}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                autoSpeak
                  ? 'border-blue-400/40 bg-blue-600/22 text-sky-100'
                  : 'border-blue-400/14 bg-[#081327] text-slate-400 hover:text-slate-200'
              }`}
            >
              {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              <span>{autoSpeak ? strings.autoVoiceOn : strings.autoVoiceOff}</span>
            </button>

            <button
              type="button"
              aria-pressed={continuousVoice}
              onClick={onToggleContinuous}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                continuousVoice
                  ? 'border-blue-400/40 bg-blue-600/22 text-sky-100'
                  : 'border-blue-400/14 bg-[#081327] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Mic className="h-4 w-4" />
              <span>{continuousVoice ? 'Auto-loop On' : 'Auto-loop Off'}</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-3">
            {phase === 'error' ? (
              <button
                type="button"
                onClick={onRetryPermission}
                className="maya-send-glow flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 px-5 text-sm font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{strings.retryText}</span>
              </button>
            ) : phase === 'paused' || phase === 'idle' ? (
              <button
                type="button"
                onClick={onResume}
                className="maya-send-glow flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 px-5 text-sm font-semibold text-white transition-all hover:brightness-110 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{strings.handsFreeResume}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPause}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl border border-blue-400/25 bg-[#0b1830] px-5 text-sm font-medium text-white hover:bg-[#122446]"
              >
                <Pause className="h-4 w-4" />
                <span>{strings.handsFreePause}</span>
              </button>
            )}

            {phase === 'listening' && liveTranscript.trim().length > 0 && (
              <button
                type="button"
                onClick={onSendNow}
                className="maya-send-glow flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 px-5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Send className="h-4 w-4" />
                <span>{strings.handsFreeSendNow}</span>
              </button>
            )}

            {phase === 'speaking' && (
              <button
                type="button"
                onClick={onInterruptAndListen}
                className="maya-send-glow flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 px-5 text-sm font-semibold text-white hover:brightness-110"
              >
                <Mic className="h-4 w-4" />
                <span>{strings.handsFreeInterrupt}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
