import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  // Native Chromium / Android / Desktop install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
            : 'inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-zinc-100 px-4 py-2.5 text-sm font-medium text-white dark:text-carbon-950 hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0 min-h-[44px]'
        }
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Install App
      </button>
    );
  }

  // iOS Safari guided install flow, or card variant manual install instructions
  if (isIOS || variant === 'card') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            variant === 'header'
              ? 'inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-carbon-700 bg-white dark:bg-carbon-850 px-3.5 py-2 text-xs font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
              : 'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-4 py-2.5 text-sm font-medium text-[#12151A] dark:text-[#F3F5F7] hover:bg-slate-50 dark:hover:bg-carbon-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]'
          }
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {isIOS ? 'Install on iOS' : 'Install PWA'}
        </button>

        {showGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-850 p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <h3 id="pwa-install-guide-title" className="text-lg font-semibold text-[#12151A] dark:text-[#F3F5F7]">
                  {isIOS ? 'Install Kinetix on iPhone / iPad' : 'Install Kinetix as an App'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close install instructions"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-[#9BA1A6] hover:bg-slate-100 dark:hover:bg-carbon-800 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {isIOS ? (
                <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-zinc-300 list-decimal pl-5">
                  <li>
                    Tap the <span className="inline-flex items-center gap-1 font-medium text-[#12151A] dark:text-[#F3F5F7]"><Share className="h-3.5 w-3.5" aria-hidden="true" /> Share</span> button in Safari.
                  </li>
                  <li>
                    Scroll down and select <strong className="text-[#12151A] dark:text-[#F3F5F7]">Add to Home Screen</strong>.
                  </li>
                  <li>Tap <strong className="text-[#12151A] dark:text-[#F3F5F7]">Add</strong> to launch Kinetix fullscreen offline.</li>
                </ol>
              ) : (
                <ol className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-zinc-300 list-decimal pl-5">
                  <li>Open your browser menu or click the install icon in the address bar.</li>
                  <li>Select <strong className="text-[#12151A] dark:text-[#F3F5F7]">Install Kinetix</strong> or <strong className="text-[#12151A] dark:text-[#F3F5F7]">Add to Home Screen</strong>.</li>
                  <li>Your weight logs, meals, diet plans, and workouts remain available offline.</li>
                </ol>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-xl bg-volt-800 dark:bg-volt-400 py-2.5 text-sm font-semibold text-white dark:text-carbon-950 hover:bg-volt-700 dark:hover:bg-volt-300 transition-colors min-h-[44px]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
