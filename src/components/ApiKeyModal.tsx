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
import { soundService } from '../services/soundService';
import { PRIORITY, speechService } from '../services/speechService';
import { testApiKey } from '../services/visionService';

interface ApiKeyModalProps {
  initialKey: string;
  onSave: (key: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export function ApiKeyModal({
  initialKey,
  onSave,
  onClear,
  onClose,
}: ApiKeyModalProps) {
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
      const msg = 'Enter an API key first before testing.';
      setTestStatus({ type: 'error', message: msg });
      soundService.playAlert();
      speechService.speak(msg, PRIORITY.NORMAL);
      return;
    }

    setTesting(true);
    setTestStatus(null);
    soundService.playScanStart();

    const result = await testApiKey(trimmed);
    setTesting(false);

    if (result.ok) {
      const msg = 'API key verified and active';
      setTestStatus({
        type: 'success',
        message: `${msg} (${result.model ?? 'Gemini'}).`,
      });
      soundService.playSuccess();
      void speechService.triggerHaptic('success');
      speechService.speak(msg, PRIORITY.NORMAL);
    } else {
      const errorMsg = result.error || 'API key verification failed.';
      setTestStatus({ type: 'error', message: errorMsg });
      soundService.playAlert();
      void speechService.triggerHaptic('warning');
      speechService.speak(errorMsg, PRIORITY.NORMAL);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border-4 border-[#FFD60A] bg-black p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound
              className="h-7 w-7 shrink-0 text-[#FFD60A]"
              aria-hidden="true"
            />
            <h2
              id="api-modal-title"
              className="text-2xl font-black tracking-wide text-[#FFD60A]"
            >
              GEMINI API KEY
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API key modal"
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-white bg-black text-white active:scale-95"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-base font-semibold text-white sm:text-lg">
          Stored locally on this device for currency reading, medicine labels,
          scene descriptions, and visual Q&amp;A.
        </p>

        <label
          htmlFor="gemini-api-input"
          className="mt-4 block text-lg font-extrabold text-[#FFD60A]"
        >
          Google Gemini API Key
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
            className="min-h-14 w-full rounded-xl border-2 border-white bg-neutral-950 px-4 text-xl font-bold text-white placeholder:text-neutral-500"
          />
          <button
            type="button"
            onClick={() => setShowKey((prev) => !prev)}
            aria-label={showKey ? 'Hide API key' : 'Show API key'}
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
            className={`mt-3 flex items-start gap-2 rounded-xl border-2 p-3 text-base font-bold ${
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

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="min-h-14 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] px-3 text-lg font-black whitespace-nowrap text-black active:scale-95 sm:px-4 sm:text-xl"
          >
            SAVE KEY
          </button>

          <button
            type="button"
            onClick={() => void handleTest()}
            disabled={testing}
            className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-[#FFD60A] bg-black px-3 text-lg font-black whitespace-nowrap text-[#FFD60A] active:scale-95 disabled:opacity-60 sm:px-4 sm:text-xl"
          >
            {testing && (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            )}
            <span>{testing ? 'TESTING…' : 'TEST KEY'}</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex min-h-14 items-center justify-center gap-1.5 rounded-xl border-2 border-[#FF3B30] bg-black px-3 text-lg font-black whitespace-nowrap text-[#FF3B30] active:scale-95 sm:px-4 sm:text-xl"
          >
            <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>CLEAR KEY</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-14 rounded-xl border-2 border-white bg-black px-3 text-lg font-black whitespace-nowrap text-white active:scale-95 sm:px-4 sm:text-xl"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
