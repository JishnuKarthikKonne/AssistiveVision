import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import type { LanguageCode } from '../config/appConfig';
import { getTranslations } from '../i18n/translations';
import { soundService } from '../services/soundService';
import { HAPTIC_PATTERNS, speechService } from '../services/speechService';
import { testApiKey } from '../services/visionService';

interface ApiKeyModalProps {
  language: LanguageCode;
  initialKey: string;
  onSave: (key: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export function ApiKeyModal({
  language,
  initialKey,
  onSave,
  onClear,
  onClose,
}: ApiKeyModalProps) {
  const t = getTranslations(language).apiModal;

  const [draftKey, setDraftKey] = useState(initialKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testStatus, setTestStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSave = () => {
    const trimmed = draftKey.trim();
    onSave(trimmed);
  };

  const handleClear = () => {
    setDraftKey('');
    setTestStatus(null);
    onClear();
  };

  const handleTest = async () => {
    const trimmed = draftKey.trim();
    if (!trimmed) {
      setTestStatus({ type: 'error', message: t.enterKeyFirst });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      return;
    }

    setTesting(true);
    setTestStatus(null);
    soundService.playScanStart();

    const result = await testApiKey(trimmed);
    setTesting(false);

    if (result.ok) {
      setTestStatus({
        type: 'success',
        message: `${t.verifiedActive} (${result.model ?? 'Gemini'}).`,
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } else {
      const errorMsg = result.error || 'API key verification failed.';
      setTestStatus({ type: 'error', message: errorMsg });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-3 sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-2xl border-4 border-[#FFD60A] bg-black p-4 text-white shadow-2xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound
              className="h-7 w-7 shrink-0 text-[#FFD60A]"
              aria-hidden="true"
            />
            <h2
              id="api-modal-title"
              className="truncate text-xl font-black tracking-wide text-[#FFD60A] sm:text-2xl"
            >
              {t.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-2 border-white bg-black text-white active:scale-95"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex-1 overflow-y-auto">
          <p className="text-sm leading-snug font-semibold text-white sm:text-base">
            {t.description}
          </p>

          <label
            htmlFor="gemini-api-input"
            className="mt-4 block text-base font-extrabold text-[#FFD60A] sm:text-lg"
          >
            {t.inputLabel}
          </label>

          <div className="mt-2 flex items-center gap-2">
            <input
              id="gemini-api-input"
              type={showKey ? 'text' : 'password'}
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIza..."
              autoComplete="off"
              spellCheck={false}
              className="min-h-14 w-full rounded-xl border-2 border-white bg-neutral-950 px-4 text-lg font-bold text-white placeholder:text-neutral-500 sm:text-xl"
            />
            <button
              type="button"
              onClick={() => setShowKey((prev) => !prev)}
              aria-label={showKey ? t.hideAria : t.showAria}
              aria-pressed={showKey}
              className="inline-flex min-h-14 min-w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#FFD60A] bg-black text-[#FFD60A] active:scale-95"
            >
              {showKey ? (
                <EyeOff className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Eye className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>

          {testStatus && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-3 flex items-start gap-2 rounded-xl border-2 p-3 text-sm font-bold sm:text-base ${
                testStatus.type === 'success'
                  ? 'border-[#30D158] bg-black text-[#30D158]'
                  : 'border-[#FF3B30] bg-black text-[#FF3B30]'
              }`}
            >
              {testStatus.type === 'success' && (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span className="break-words">{testStatus.message}</span>
            </div>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="min-h-13 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] px-2.5 py-2 text-base font-black leading-tight text-black active:scale-95 sm:min-h-14 sm:px-4 sm:text-lg"
          >
            {t.saveKey}
          </button>

          <button
            type="button"
            onClick={() => void handleTest()}
            disabled={testing}
            className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border-2 border-[#FFD60A] bg-black px-2.5 py-2 text-base font-black leading-tight text-[#FFD60A] active:scale-95 disabled:opacity-60 sm:min-h-14 sm:px-4 sm:text-lg"
          >
            {testing && (
              <Loader2 className="h-5 w-5 animate-spin shrink-0" aria-hidden="true" />
            )}
            <span>{testing ? t.testing : t.testKey}</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-13 items-center justify-center gap-1.5 rounded-xl border-2 border-[#FF3B30] bg-black px-2.5 py-2 text-base font-black leading-tight text-[#FF3B30] active:scale-95 sm:min-h-14 sm:px-4 sm:text-lg"
          >
            <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t.clearKey}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-13 rounded-xl border-2 border-white bg-black px-2.5 py-2 text-base font-black leading-tight text-white active:scale-95 sm:min-h-14 sm:px-4 sm:text-lg"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
