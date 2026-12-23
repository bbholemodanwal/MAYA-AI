import { MayaOrb } from './MayaOrb';
import { AIWaveform } from './AIWaveform';
import type { AgentMode, LanguageMode } from '../types/chat';
import type { QuickPrompt, UIStrings } from '../data/i18n';

interface WelcomeScreenProps {
  userName: string;
  strings: UIStrings;
  language: LanguageMode;
  isListening?: boolean;
  isSpeaking?: boolean;
  onSelectPrompt: (prompt: QuickPrompt) => void;
  onLanguageChange: (mode: LanguageMode) => void;
  onOpenVoice: () => void;
  activeAgent: AgentMode;
}

export function WelcomeScreen({
  userName,
  strings,
  language,
  isListening = false,
  isSpeaking = false,
  onSelectPrompt,
  onLanguageChange,
  onOpenVoice,
}: WelcomeScreenProps) {
  const [p1, p2, p3, p4] = strings.quickPrompts;
  const waveMode = isListening ? 'listening' : isSpeaking ? 'speaking' : 'idle';

  const renderCard = (item: QuickPrompt, align: 'left' | 'right') => (
    <button
      key={item.id}
      type="button"
      onClick={() => onSelectPrompt(item)}
      className={`maya-card maya-card-hover group w-full rounded-2xl px-4 py-3.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-sky-400 active:scale-[0.99] ${
        align === 'right' ? 'xl:text-left' : ''
      }`}
    >
      <p className="text-[13px] font-medium leading-snug text-slate-100 group-hover:text-white">
        {item.label}
      </p>
      <p className="mt-0.5 text-[12px] text-slate-400 group-hover:text-sky-200/85">
        {item.detail}
      </p>
    </button>
  );

  return (
    <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col items-center justify-center px-4 pt-4 pb-2 sm:px-6">
      {/* Greeting headline matching the user's screenshot */}
      <div className="text-center">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
          {strings.greetingHeading},{' '}
          <span className="text-sky-400">{userName || 'Friend'}</span>!
        </h1>
        <p className="mt-1.5 text-lg font-medium text-slate-100/95 sm:text-[22px]">
          {strings.greetingSubtitle}
        </p>
      </div>

      {/* Centerpiece: 4 Floating Prompt Cards symmetrically flanking the futuristic 3D robot */}
      <div className="mt-5 grid w-full grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-5">
        {/* Left 2 floating cards (desktop) */}
        <div className="hidden flex-col gap-5 md:flex">
          {p1 && renderCard(p1, 'left')}
          {p3 && renderCard(p3, 'left')}
        </div>

        {/* Center 3D robot + halo + animated AI waveform */}
        <div className="flex flex-col items-center justify-center py-2">
          <button
            type="button"
            onClick={onOpenVoice}
            aria-label={strings.handsFreeOpenAria}
            className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
          >
            <MayaOrb size="hero" thinking={isListening || isSpeaking} />
          </button>
          <AIWaveform mode={waveMode} bars={18} className="mt-2" />
        </div>

        {/* Right 2 floating cards (desktop) */}
        <div className="hidden flex-col gap-5 md:flex">
          {p2 && renderCard(p2, 'right')}
          {p4 && renderCard(p4, 'right')}
        </div>
      </div>

      {/* Mobile 2x2 prompt cards */}
      <div className="mt-3 grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 md:hidden">
        {strings.quickPrompts.map((item) => renderCard(item, 'left'))}
      </div>

      {/* Compact language switcher for mobile welcome */}
      <div
        className="mt-4 inline-flex items-center gap-1 rounded-xl border border-blue-400/18 bg-[#071124]/90 p-1 lg:hidden"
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
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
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
    </div>
  );
}
