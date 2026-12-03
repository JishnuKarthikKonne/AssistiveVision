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
import {
  deleteContact,
  enrollContact,
  getSavedContacts,
  type SavedContact,
} from '../services/faceRecognitionService';
import { soundService } from '../services/soundService';
import { PRIORITY, speechService } from '../services/speechService';

interface ContactsModalProps {
  getVideoElement: () => HTMLVideoElement | null;
  onContactsChange?: (count: number) => void;
  onClose: () => void;
}

export function ContactsModal({
  getVideoElement,
  onContactsChange,
  onClose,
}: ContactsModalProps) {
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

  const handleEnroll = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      const msg = 'Enter a person’s name first.';
      setStatus({ type: 'error', message: msg });
      soundService.playAlert();
      speechService.speak(msg, PRIORITY.NORMAL);
      return;
    }

    if (!consentGranted) {
      const msg = 'Explicit consent must be granted before saving a face.';
      setStatus({ type: 'error', message: msg });
      soundService.playAlert();
      speechService.speak(msg, PRIORITY.NORMAL);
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
      const msg = `Saved ${saved.name} on this device.`;
      setStatus({ type: 'success', message: msg });
      soundService.playSuccess();
      void speechService.triggerHaptic('success');
      speechService.speak(msg, PRIORITY.NORMAL);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to capture face.';
      setStatus({ type: 'error', message: errMsg });
      soundService.playAlert();
      void speechService.triggerHaptic('warning');
      speechService.speak(errMsg, PRIORITY.NORMAL);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (contact: SavedContact) => {
    const updated = deleteContact(contact.id);
    setContacts(updated);
    onContactsChange?.(updated.length);
    const msg = `Removed ${contact.name}`;
    setStatus({ type: 'success', message: msg });
    soundService.playAlert();
    void speechService.triggerHaptic('tap');
    speechService.speak(msg, PRIORITY.NORMAL);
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
          <div className="flex items-center gap-2.5">
            <Users
              className="h-7 w-7 shrink-0 text-[#FFD60A]"
              aria-hidden="true"
            />
            <h2
              id="contacts-modal-title"
              className="text-2xl font-black tracking-wide text-[#FFD60A]"
            >
              SAVED PEOPLE
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved people modal"
            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-xl border-2 border-white bg-black text-white active:scale-95"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl border-2 border-[#30D158] bg-black px-3 py-2 text-sm font-extrabold text-[#30D158] sm:text-base">
          <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>100% On-Device • Never uploaded to cloud</span>
        </div>

        <div className="mt-3 flex-1 overflow-y-auto pr-1">
          <label
            htmlFor="contact-name-input"
            className="block text-lg font-extrabold text-[#FFD60A]"
          >
            Person’s Name
          </label>
          <input
            id="contact-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rahul, Mom, Priya"
            autoComplete="off"
            className="mt-1.5 min-h-13 w-full rounded-xl border-2 border-white bg-neutral-950 px-4 text-xl font-bold text-white placeholder:text-neutral-500"
          />

          <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-white/60 bg-neutral-950 px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
              className="h-6 w-6 shrink-0 accent-[#FFD60A]"
            />
            <span className="text-base font-extrabold text-white sm:text-lg">
              Explicit Consent Granted
            </span>
          </label>

          {status && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-3 flex items-start gap-2 rounded-xl border-2 p-3 text-base font-bold ${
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
            className="mt-4 flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] px-4 text-xl font-black text-black active:scale-95 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <Camera className="h-6 w-6 shrink-0" aria-hidden="true" />
            )}
            <span>
              {saving ? 'CAPTURING FACE…' : 'CAPTURE & SAVE FACE'}
            </span>
          </button>

          <div className="mt-5">
            <div className="flex items-center gap-2 text-lg font-black text-[#FFD60A]">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              <span>SAVED CONTACTS ({contacts.length})</span>
            </div>

            {contacts.length === 0 ? (
              <p className="mt-2 rounded-xl border-2 border-white/30 bg-neutral-950 p-3 text-base font-semibold text-neutral-300">
                No contacts saved yet. Point camera at a person’s face with
                consent to enroll.
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {contacts.map((contact) => (
                  <li
                    key={contact.id}
                    className="flex items-center justify-between gap-3 rounded-xl border-2 border-white bg-neutral-950 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xl font-black text-white">
                        {contact.name}
                      </p>
                      <p className="text-xs font-bold text-[#30D158]">
                        Consent Granted • On-Device
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(contact)}
                      aria-label={`Delete ${contact.name}`}
                      className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border-2 border-[#FF3B30] bg-black px-3 text-base font-black text-[#FF3B30] active:scale-95"
                    >
                      <Trash2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>DELETE</span>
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
          className="mt-4 min-h-13 w-full rounded-xl border-2 border-white bg-black text-xl font-black text-white active:scale-95"
        >
          CLOSE
        </button>
      </div>
    </div>
  );
}
