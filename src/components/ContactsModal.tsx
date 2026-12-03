import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { LanguageCode } from '../config/appConfig';
import { formatTemplate, getTranslations } from '../i18n/translations';
import {
  deleteContact,
  enrollContact,
  getSavedContacts,
  type SavedContact,
} from '../services/faceRecognitionService';
import { soundService } from '../services/soundService';
import { HAPTIC_PATTERNS, speechService } from '../services/speechService';

interface ContactsModalProps {
  language: LanguageCode;
  getVideoElement: () => HTMLVideoElement | null;
  onContactsChange?: (count: number) => void;
  onClose: () => void;
}

export function ContactsModal({
  language,
  getVideoElement,
  onContactsChange,
  onClose,
}: ContactsModalProps) {
  const t = getTranslations(language).contactsModal;

  const [name, setName] = useState('');
  const [consentGranted, setConsentGranted] = useState(false);
  const [contacts, setContacts] = useState<SavedContact[]>(() =>
    getSavedContacts(),
  );
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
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

  const localizeEnrollError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : '';
    const lower = msg.toLowerCase();
    if (lower.includes('no clear face')) return t.noClearFace;
    if (lower.includes('multiple faces')) return t.multipleFaces;
    if (lower.includes('camera preview')) {
      return getTranslations(language).camera.notReadyPreview;
    }
    return t.captureFailed;
  };

  const handleEnroll = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setStatus({ type: 'error', message: t.enterNameFirst });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      return;
    }

    if (!consentGranted) {
      setStatus({ type: 'error', message: t.grantConsentFirst });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
      return;
    }

    setSaving(true);
    setStatus(null);
    soundService.playScanStart();

    try {
      const saved = await enrollContact(getVideoElement(), trimmed);
      const updated = getSavedContacts();
      setContacts(updated);
      onContactsChange?.(updated.length);
      setName('');
      setConsentGranted(false);
      const msg = formatTemplate(t.savedSuccessTemplate, { name: saved.name });
      setStatus({ type: 'success', message: msg });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch (err) {
      const errMsg = localizeEnrollError(err);
      setStatus({ type: 'error', message: errMsg });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (contact: SavedContact) => {
    const updated = deleteContact(contact.id);
    setContacts(updated);
    onContactsChange?.(updated.length);
    const msg = formatTemplate(t.removedTemplate, { name: contact.name });
    setStatus({ type: 'success', message: msg });
    soundService.playAlert();
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contacts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-3 sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-2xl border-4 border-[#FFD60A] bg-black p-4 text-white shadow-2xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Users
              className="h-7 w-7 shrink-0 text-[#FFD60A]"
              aria-hidden="true"
            />
            <h2
              id="contacts-modal-title"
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

        <div className="mt-3 flex items-center gap-2 rounded-xl border-2 border-[#30D158] bg-black px-3 py-2 text-xs font-extrabold text-[#30D158] sm:text-sm">
          <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t.privacyNotice}</span>
        </div>

        <div className="mt-3 flex-1 overflow-y-auto pr-1">
          <label
            htmlFor="contact-name-input"
            className="block text-base font-extrabold text-[#FFD60A] sm:text-lg"
          >
            {t.nameLabel}
          </label>
          <input
            id="contact-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.namePlaceholder}
            autoComplete="off"
            className="mt-1.5 min-h-13 w-full rounded-xl border-2 border-white bg-neutral-950 px-4 text-lg font-bold text-white placeholder:text-neutral-500 sm:text-xl"
          />

          <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-white/60 bg-neutral-950 px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-[#FFD60A]"
            />
            <span className="text-sm font-extrabold text-white sm:text-base">
              {t.consentLabel}
            </span>
          </label>

          {status && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-3 flex items-start gap-2 rounded-xl border-2 p-3 text-sm font-bold sm:text-base ${
                status.type === 'success'
                  ? 'border-[#30D158] bg-black text-[#30D158]'
                  : 'border-[#FF3B30] bg-black text-[#FF3B30]'
              }`}
            >
              {status.type === 'success' && (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>{status.message}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleEnroll()}
            disabled={saving}
            className="mt-4 flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] px-3 py-2 text-lg font-black leading-tight text-black active:scale-95 disabled:opacity-60 sm:text-xl"
          >
            {saving ? (
              <Loader2 className="h-6 w-6 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Camera className="h-6 w-6 shrink-0" aria-hidden="true" />
            )}
            <span>{saving ? t.capturing : t.captureAndSave}</span>
          </button>

          <div className="mt-5">
            <div className="flex items-center gap-2 text-base font-black text-[#FFD60A] sm:text-lg">
              <UserPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {t.savedContactsHeader} ({contacts.length})
              </span>
            </div>

            {contacts.length === 0 ? (
              <p className="mt-2 rounded-xl border-2 border-white/30 bg-neutral-950 p-3 text-sm font-semibold text-neutral-300 sm:text-base">
                {t.emptyState}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {contacts.map((contact) => (
                  <li
                    key={contact.id}
                    className="flex items-center justify-between gap-3 rounded-xl border-2 border-white bg-neutral-950 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-lg font-black text-white sm:text-xl">
                        {contact.name}
                      </p>
                      <p className="text-xs font-bold text-[#30D158]">
                        {t.consentBadge}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(contact)}
                      aria-label={`${t.deleteBtn} ${contact.name}`}
                      className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#FF3B30] bg-black px-3 text-sm font-black text-[#FF3B30] active:scale-95 sm:text-base"
                    >
                      <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{t.deleteBtn}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-13 w-full rounded-xl border-2 border-white bg-black text-lg font-black text-white active:scale-95 sm:text-xl"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
