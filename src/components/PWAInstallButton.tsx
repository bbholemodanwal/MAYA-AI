import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { UIStrings } from '../data/i18n';

interface PWAInstallButtonProps {
  strings: UIStrings;
  compact?: boolean;
}

export function PWAInstallButton({ strings, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/15 font-medium text-sky-200 transition-colors hover:bg-blue-500/25 focus-visible:outline-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 ${
          compact ? 'px-3 text-xs' : 'w-full px-4 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{strings.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-blue-400/25 bg-blue-500/10 font-medium text-sky-200 transition-colors hover:bg-blue-500/20 focus-visible:outline-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0 ${
            compact ? 'px-3 text-xs' : 'w-full px-4 text-sm'
          }`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{strings.installIOS}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl border border-blue-400/20 bg-[#0a1222] p-6 shadow-2xl">
              <h3 id="ios-install-title" className="font-display text-lg font-semibold text-white">
                {strings.iosGuideTitle}
              </h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-300">
                <li>{strings.iosGuideStep1}</li>
                <li>{strings.iosGuideStep2}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-sky-400"
              >
                {strings.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
