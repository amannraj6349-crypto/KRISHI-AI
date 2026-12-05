import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <p className="text-sm font-medium text-[#2E8B57]">
          Installed on this device as an offline-ready app.
        </p>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'card'
            ? 'inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#123D2A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-2 min-h-[40px] rounded-lg border border-[#123D2A]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#123D2A] hover:bg-[#F1EEE4] transition-colors whitespace-nowrap shrink-0'
        }
      >
        {isIOS ? <Smartphone className="w-4 h-4" /> : <Download className="w-4 h-4" />}
        <span>{isInstallable ? 'Install App' : 'Install on Phone'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E4DFD3] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="text-lg font-bold text-[#123D2A]">
                Install KisanMitra AI on Your Phone
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close installation guide"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#506258] hover:bg-[#F8F6EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {isIOS ? (
              <ol className="space-y-2 text-sm text-[#394A40] list-decimal pl-5 leading-relaxed">
                <li>Tap the <strong>Share</strong> button in your Safari toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Tap <strong>Add</strong> to use KisanMitra AI offline like a native app.</li>
              </ol>
            ) : (
              <ol className="space-y-2 text-sm text-[#394A40] list-decimal pl-5 leading-relaxed">
                <li>Open the browser menu (three dots in Chrome or Edge).</li>
                <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                <li>Launch KisanMitra AI anytime from your home screen, even without internet.</li>
              </ol>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#123D2A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0E2F20] transition-colors"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
