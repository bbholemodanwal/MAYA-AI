import { useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { AGENT_OPTIONS, type UIStrings } from '../data/i18n';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  AgentMode,
  LanguageMode,
  ReasoningDepth,
  ResponseTone,
  UserSettings,
} from '../types/chat';

interface SettingsViewProps {
  settings: UserSettings;
  strings: UIStrings;
  conversationCount: number;
  onUserNameChange: (name: string) => void;
  onLanguageChange: (mode: LanguageMode) => void;
  onToneChange: (tone: ResponseTone) => void;
  onAgentChange: (agent: AgentMode) => void;
  onReasoningChange: (depth: ReasoningDepth) => void;
  onAutoSpeakChange: (enabled: boolean) => void;
  onContinuousVoiceChange: (enabled: boolean) => void;
  onGlowModeChange: (enabled: boolean) => void;
  onClearHistory: () => void;
}

export function SettingsView({
  settings,
  strings,
  conversationCount,
  onUserNameChange,
  onLanguageChange,
  onToneChange,
  onAgentChange,
  onReasoningChange,
  onAutoSpeakChange,
  onContinuousVoiceChange,
  onGlowModeChange,
  onClearHistory,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
          {strings.settings}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Customize MAYA AI’s language, voice replies, AI agent, and privacy settings.
        </p>
      </div>

      {/* Display name */}
      <section className="maya-card space-y-2.5 rounded-2xl p-4 sm:p-5">
        <label htmlFor="maya-user-name" className="block text-sm font-semibold text-white">
          Your Name
        </label>
        <input
          id="maya-user-name"
          type="text"
          maxLength={32}
          value={settings.userName}
          onChange={(e) => onUserNameChange(e.target.value)}
          placeholder="Friend"
          className="min-h-[42px] w-full rounded-xl border border-blue-400/18 bg-[#061022] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400/50 focus:outline-none sm:max-w-xs"
        />
      </section>

      {/* Language selector (Auto / English / Hindi / Hinglish) */}
      <section className="maya-card space-y-3 rounded-2xl p-4 sm:p-5">
        <p className="text-sm font-semibold text-white">{strings.languageLabel}</p>
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-blue-400/15 bg-[#061022] p-1 sm:grid-cols-4">
          {([
            { id: 'auto', label: strings.languageAuto },
            { id: 'en', label: strings.languageEn },
            { id: 'hi', label: strings.languageHi },
            { id: 'hinglish', label: strings.languageHinglish },
          ] as Array<{ id: LanguageMode; label: string }>).map((item) => {
            const active = settings.language === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onLanguageChange(item.id)}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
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
      </section>

      {/* Response Style & Reasoning Depth */}
      <section className="maya-card space-y-4 rounded-2xl p-4 sm:p-5">
        <div>
          <p className="mb-2.5 text-sm font-semibold text-white">{strings.toneLabel}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(['concise', 'balanced', 'detailed'] as ResponseTone[]).map((tone) => {
              const active = settings.tone === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToneChange(tone)}
                  className={`flex min-h-[58px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-sky-400/50 bg-blue-600/25 text-white'
                      : 'border-blue-400/14 bg-[#061022] text-slate-300 hover:border-blue-400/30'
                  }`}
                >
                  <span className="text-sm font-medium">{strings.toneNames[tone]}</span>
                  <span className="mt-0.5 text-[11px] text-slate-400">
                    {strings.toneDescriptions[tone]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-blue-400/12 pt-4">
          <p className="mb-2.5 text-sm font-semibold text-white">Reasoning Depth</p>
          <div className="grid grid-cols-3 gap-2">
            {(['fast', 'balanced', 'deep'] as ReasoningDepth[]).map((depth) => {
              const active = settings.reasoningDepth === depth;
              return (
                <button
                  key={depth}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onReasoningChange(depth)}
                  className={`min-h-[42px] rounded-xl border text-sm font-medium capitalize transition-colors ${
                    active
                      ? 'border-sky-400/50 bg-blue-600/25 text-white'
                      : 'border-blue-400/14 bg-[#061022] text-slate-300 hover:border-blue-400/30'
                  }`}
                >
                  {depth}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-blue-400/12 pt-4">
          <p className="mb-2.5 text-sm font-semibold text-white">Default AI Agent</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {AGENT_OPTIONS.map((agent) => {
              const active = settings.agent === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onAgentChange(agent.id)}
                  className={`min-h-[42px] rounded-xl border px-3 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-sky-400/50 bg-blue-600/25 text-white'
                      : 'border-blue-400/14 bg-[#061022] text-slate-300 hover:border-blue-400/30'
                  }`}
                >
                  {agent.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Voice & Visual Toggles */}
      <section className="maya-card space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">{strings.autoSpeakTitle}</p>
            <p className="mt-0.5 text-xs text-slate-400">{strings.autoSpeakDesc}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.autoSpeak}
            onClick={() => onAutoSpeakChange(!settings.autoSpeak)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              settings.autoSpeak ? 'bg-blue-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
                settings.autoSpeak ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">{strings.continuousVoiceTitle}</p>
            <p className="mt-0.5 text-xs text-slate-400">{strings.continuousVoiceDesc}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.continuousVoice}
            onClick={() => onContinuousVoiceChange(!settings.continuousVoice)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              settings.continuousVoice ? 'bg-blue-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
                settings.continuousVoice ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Electric-Blue Ambient Glow</p>
            <p className="mt-0.5 text-xs text-slate-400">
              Switch between glowing futuristic navy backdrop and calmer solid obsidian.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.glowMode}
            onClick={() => onGlowModeChange(!settings.glowMode)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
              settings.glowMode ? 'bg-blue-500' : 'bg-slate-700'
            }`}
          >
            <span
              className={`block h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
                settings.glowMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-blue-400/14 bg-[#061022] p-3 text-xs leading-relaxed text-slate-300">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <div>
            <p className="font-medium text-slate-200">{strings.handsFreeBackgroundNoticeTitle}</p>
            <p className="mt-0.5 text-slate-400">{strings.handsFreeBackgroundNoticeBody}</p>
          </div>
        </div>
      </section>

      <PWAInstallButton strings={strings} />

      {/* Clear history */}
      <section className="maya-card rounded-2xl p-4 sm:p-5">
        {!confirmClear ? (
          <button
            type="button"
            disabled={conversationCount === 0}
            onClick={() => setConfirmClear(true)}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-red-400/25 bg-red-500/10 px-4 text-sm font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>{strings.clearHistory}</span>
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-red-400/25 bg-red-950/30 p-3.5">
            <p className="text-sm text-red-100">{strings.clearConfirmTitle}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[38px] flex-1 rounded-xl bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                {strings.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="min-h-[38px] flex-1 rounded-xl bg-red-600 text-xs font-medium text-white hover:bg-red-500"
              >
                {strings.clearConfirmAction}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
