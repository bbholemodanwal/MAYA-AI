import { AlertCircle, RotateCcw, X } from 'lucide-react';
import type { MicErrorCode } from '../utils/voiceState';
import type { UIStrings } from '../data/i18n';

interface MicPermissionBannerProps {
  errorCode: MicErrorCode;
  strings: UIStrings;
  onRetry: () => void;
  onDismiss?: () => void;
  compact?: boolean;
}

export function MicPermissionBanner({
  errorCode,
  strings,
  onRetry,
  onDismiss,
  compact = false,
}: MicPermissionBannerProps) {
  const details = strings.micErrorDetails[errorCode] ?? strings.micErrorDetails.unknown;

  return (
    <div
      role="alert"
      className={`rounded-2xl border border-amber-400/30 bg-[#17121b]/95 text-left text-amber-50 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-100">{details.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-100/85">{details.message}</p>
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={strings.close}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-amber-200/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <ol className="mt-2.5 list-decimal space-y-1 pl-6 text-xs leading-relaxed text-slate-200">
        {details.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{strings.retryText}</span>
        </button>
      </div>
    </div>
  );
}
