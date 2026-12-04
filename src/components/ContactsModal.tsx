import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { LanguageCode } from '../config/appConfig';
import { getFeatureTranslations } from '../i18n/featureTranslations';
import { formatTemplate, getTranslations } from '../i18n/translations';
import {
  ANGLE_LABELS,
  MAX_CONTACT_SAMPLES,
  type ContactAngleLabel,
} from '../services/contactDbService';
import {
  deleteContact,
  exportContactsBackup,
  faceRecognitionService,
  getAllContacts,
  importContactsBackup,
  type ContactSample,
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

function pickNextAngle(samples: ContactSample[]): ContactAngleLabel {
  for (const label of ANGLE_LABELS) {
    if (!samples.some((s) => s.angleLabel === label)) {
      return label;
    }
  }
  return ANGLE_LABELS[0];
}

export function ContactsModal({
  language,
  getVideoElement,
  onContactsChange,
  onClose,
}: ContactsModalProps) {
  const t = getTranslations(language).contactsModal;
  const cu = getFeatureTranslations(language).contactsUpgrade;

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const existingGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const targetExistingContactRef = useRef<SavedContact | null>(null);

  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [consentGranted, setConsentGranted] = useState(false);
  const [activeAngle, setActiveAngle] = useState<ContactAngleLabel>('Front');
  const [pendingSamples, setPendingSamples] = useState<ContactSample[]>([]);
  const [contacts, setContacts] = useState<SavedContact[]>([]);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void getAllContacts().then((loaded) => {
      if (!active) return;
      setContacts(loaded);
      onContactsChange?.(loaded.length);
    });
    return () => {
      active = false;
    };
  }, [onContactsChange]);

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

  const upsertPendingSample = (sample: ContactSample) => {
    setPendingSamples((prev) => {
      const idx = prev.findIndex((s) => s.angleLabel === sample.angleLabel);
      const next = [...prev];
      if (idx >= 0) {
        next[idx] = sample;
      } else if (next.length < MAX_CONTACT_SAMPLES) {
        next.push(sample);
      } else {
        next[MAX_CONTACT_SAMPLES - 1] = sample;
      }
      setActiveAngle(pickNextAngle(next));
      return next;
    });
  };

  const handleCapturePendingAngle = async () => {
    setSaving(true);
    setStatus(null);
    soundService.playScanStart();
    try {
      const sample = await faceRecognitionService.captureSampleFromVideo(
        getVideoElement(),
        activeAngle,
      );
      upsertPendingSample(sample);
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch (err) {
      setStatus({ type: 'error', message: localizeEnrollError(err) });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    } finally {
      setSaving(false);
    }
  };

  const handlePendingGalleryChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setSaving(true);
    setStatus(null);
    soundService.playScanStart();
    try {
      const sample = await faceRecognitionService.captureSampleFromGallery(
        file,
        activeAngle,
      );
      upsertPendingSample(sample);
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch (err) {
      setStatus({ type: 'error', message: localizeEnrollError(err) });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNewContact = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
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

    if (pendingSamples.length === 0) {
      await handleCapturePendingAngle();
      return;
    }

    setSaving(true);
    setStatus(null);
    try {
      const saved = await faceRecognitionService.saveContactWithSamples(
        trimmedName,
        relationship.trim(),
        pendingSamples,
      );
      const updated = await getAllContacts();
      setContacts(updated);
      onContactsChange?.(updated.length);
      setName('');
      setRelationship('');
      setConsentGranted(false);
      setPendingSamples([]);
      setActiveAngle('Front');
      setStatus({
        type: 'success',
        message: formatTemplate(t.savedSuccessTemplate, { name: saved.name }),
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch (err) {
      setStatus({ type: 'error', message: localizeEnrollError(err) });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAngleFromCamera = async (contact: SavedContact) => {
    const nextAngle = pickNextAngle(contact.samples);
    setSaving(true);
    setStatus(null);
    soundService.playScanStart();
    try {
      const sample = await faceRecognitionService.captureSampleFromVideo(
        getVideoElement(),
        nextAngle,
      );
      await faceRecognitionService.addSampleToContact(contact, sample);
      const updated = await getAllContacts();
      setContacts(updated);
      onContactsChange?.(updated.length);
      setStatus({
        type: 'success',
        message: `${contact.name}: ${nextAngle} added`,
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch (err) {
      setStatus({ type: 'error', message: localizeEnrollError(err) });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    } finally {
      setSaving(false);
    }
  };

  const handleExistingGalleryChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    const targetContact = targetExistingContactRef.current;
    event.target.value = '';
    targetExistingContactRef.current = null;
    if (!file || !targetContact) return;

    const nextAngle = pickNextAngle(targetContact.samples);
    setSaving(true);
    setStatus(null);
    soundService.playScanStart();
    try {
      const sample = await faceRecognitionService.captureSampleFromGallery(
        file,
        nextAngle,
      );
      await faceRecognitionService.addSampleToContact(targetContact, sample);
      const updated = await getAllContacts();
      setContacts(updated);
      onContactsChange?.(updated.length);
      setStatus({
        type: 'success',
        message: `${targetContact.name}: ${nextAngle} added`,
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch (err) {
      setStatus({ type: 'error', message: localizeEnrollError(err) });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = async () => {
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    try {
      const jsonText = await exportContactsBackup();
      const blob = new Blob([jsonText], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'assistive-vision-contacts-backup.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setStatus({
        type: 'success',
        message: formatTemplate(cu.exportedSuccessTemplate, {
          count: contacts.length,
        }),
      });
      soundService.playSuccess();
    } catch {
      setStatus({ type: 'error', message: t.captureFailed });
      soundService.playAlert();
    }
  };

  const handleImportFileChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const updated = await importContactsBackup(text);
      setContacts(updated);
      onContactsChange?.(updated.length);
      setStatus({
        type: 'success',
        message: formatTemplate(cu.importedSuccessTemplate, {
          count: updated.length,
        }),
      });
      soundService.playSuccess();
      speechService.vibrate(HAPTIC_PATTERNS.SUCCESS);
    } catch {
      setStatus({ type: 'error', message: cu.importFailed });
      soundService.playAlert();
      speechService.vibrate(HAPTIC_PATTERNS.OBSTACLE_WARNING);
    }
  };

  const handleDelete = async (contact: SavedContact) => {
    const updated = await deleteContact(contact.id);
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
        <div className="flex shrink-0 items-center justify-between gap-3">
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

        <div className="mt-3 flex shrink-0 items-center gap-2 rounded-xl border-2 border-[#30D158] bg-black px-3 py-2 text-xs font-extrabold text-[#30D158] sm:text-sm">
          <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t.privacyNotice}</span>
        </div>

        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handlePendingGalleryChange(e)}
          aria-label={cu.chooseGalleryPhoto}
          className="sr-only"
        />
        <input
          ref={existingGalleryInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleExistingGalleryChange(e)}
          aria-label="Add angle gallery photo"
          className="sr-only"
        />
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          onChange={(e) => void handleImportFileChange(e)}
          aria-label={cu.importBackup}
          className="sr-only"
        />

        <div className="mt-3 flex-1 overflow-x-hidden overflow-y-auto pr-1">
          <label
            htmlFor="contact-name-input"
            className="block text-sm font-extrabold text-[#FFD60A] sm:text-base"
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
            className="mt-1 min-h-12 w-full rounded-xl border-2 border-white bg-neutral-950 px-3.5 text-base font-bold text-white placeholder:text-neutral-500 sm:text-lg"
          />

          <label
            htmlFor="contact-relationship-input"
            className="mt-2.5 block text-sm font-extrabold text-[#FFD60A] sm:text-base"
          >
            {cu.relationshipLabel}
          </label>
          <input
            id="contact-relationship-input"
            type="text"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
            placeholder={cu.relationshipPlaceholder}
            autoComplete="off"
            className="mt-1 min-h-12 w-full rounded-xl border-2 border-white/80 bg-neutral-950 px-3.5 text-base font-bold text-white placeholder:text-neutral-500 sm:text-lg"
          />

          <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-white/60 bg-neutral-950 px-3.5 py-2">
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

          {/* Multi-angle selector (Front, Left Angle, Right Angle — 1 to 3 photos) */}
          <div className="mt-3 rounded-xl border-2 border-white/50 bg-neutral-950 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black tracking-wide text-[#FFD60A] sm:text-sm">
                REFERENCE ANGLES ({pendingSamples.length}/{MAX_CONTACT_SAMPLES})
              </span>
              <span className="text-[11px] font-bold text-neutral-300">
                1–3 photos
              </span>
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {ANGLE_LABELS.map((angle) => {
                const captured = pendingSamples.some(
                  (s) => s.angleLabel === angle,
                );
                const selected = activeAngle === angle;
                return (
                  <button
                    key={angle}
                    type="button"
                    onClick={() => setActiveAngle(angle)}
                    aria-pressed={selected}
                    className={`min-h-10 rounded-lg border-2 px-1.5 py-1 text-xs font-black transition-transform active:scale-95 ${
                      selected
                        ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                        : captured
                          ? 'border-[#00E676] bg-black text-[#00E676]'
                          : 'border-white/50 bg-black text-white'
                    }`}
                  >
                    {captured ? `✓ ${angle}` : angle}
                  </button>
                );
              })}
            </div>

            {pendingSamples.length > 0 && (
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {pendingSamples.map((sample) => (
                  <div
                    key={sample.angleLabel}
                    className="relative flex flex-col items-center rounded-xl border-2 border-[#00E676] bg-black p-1"
                  >
                    <img
                      src={sample.photoBase64}
                      alt={sample.angleLabel}
                      className="h-14 w-full rounded-lg object-cover"
                    />
                    <span className="mt-1 truncate text-[10px] font-black text-[#00E676]">
                      {sample.angleLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingSamples((prev) =>
                          prev.filter((s) => s.angleLabel !== sample.angleLabel),
                        )
                      }
                      aria-label={`Remove ${sample.angleLabel}`}
                      className="mt-1 inline-flex min-h-7 w-full items-center justify-center rounded-md border border-[#FF3B30] bg-black text-[10px] font-black text-[#FF3B30]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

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

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleCapturePendingAngle()}
              disabled={saving}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] px-3 py-2 text-sm font-black leading-tight text-black active:scale-95 disabled:opacity-60 sm:text-base"
            >
              {saving ? (
                <Loader2
                  className="h-5 w-5 animate-spin shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? t.capturing
                  : `Capture (${activeAngle})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={saving}
              className="flex min-h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00E5FF] bg-black px-3 py-2 text-sm font-black leading-tight text-[#00E5FF] active:scale-95 disabled:opacity-60 sm:text-base"
            >
              <ImagePlus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{cu.chooseGalleryPhoto}</span>
            </button>
          </div>

          {pendingSamples.length > 0 && (
            <button
              type="button"
              onClick={() => void handleSaveNewContact()}
              disabled={saving}
              className="mt-2.5 flex min-h-13 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#00E676] bg-[#00E676] px-4 py-2 text-base font-black text-black active:scale-95 disabled:opacity-60"
            >
              <Save className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                SAVE CONTACT ({pendingSamples.length}/{MAX_CONTACT_SAMPLES})
              </span>
            </button>
          )}

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-white/80 bg-neutral-950 px-2.5 py-1.5 text-xs font-black text-white active:scale-95 sm:text-sm"
            >
              <Download
                className="h-4 w-4 shrink-0 text-[#FFD60A]"
                aria-hidden="true"
              />
              <span className="truncate">{cu.exportBackup}</span>
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-white/80 bg-neutral-950 px-2.5 py-1.5 text-xs font-black text-white active:scale-95 sm:text-sm"
            >
              <Upload
                className="h-4 w-4 shrink-0 text-[#30D158]"
                aria-hidden="true"
              />
              <span className="truncate">{cu.importBackup}</span>
            </button>
          </div>

          <div className="mt-4">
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
                {contacts.map((contact) => {
                  const samples =
                    contact.samples.length > 0
                      ? contact.samples
                      : contact.photoBase64
                        ? [
                            {
                              photoBase64: contact.photoBase64,
                              descriptor: contact.descriptor,
                              angleLabel: 'Front',
                            },
                          ]
                        : [];
                  const canAddMore = samples.length < MAX_CONTACT_SAMPLES;
                  const nextAngle = pickNextAngle(samples);

                  return (
                    <li
                      key={contact.id}
                      className="flex flex-col gap-2 rounded-xl border-2 border-white bg-neutral-950 px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {samples.length > 0 ? (
                            <div className="flex shrink-0 items-center gap-1">
                              {samples.map((s) => (
                                <img
                                  key={`${contact.id}-${s.angleLabel}`}
                                  src={s.photoBase64}
                                  alt={`${contact.name} ${s.angleLabel}`}
                                  title={s.angleLabel}
                                  className="h-11 w-11 shrink-0 rounded-lg border-2 border-[#00E676] object-cover"
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-white/60 bg-black text-white">
                              <User className="h-6 w-6" aria-hidden="true" />
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-base font-black text-white sm:text-lg">
                                {contact.name}
                              </p>
                              {contact.relationship && (
                                <span className="shrink-0 rounded-md border border-[#00E5FF] bg-black px-1.5 py-0.5 text-[11px] font-black text-[#00E5FF]">
                                  {contact.relationship}
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-bold text-[#30D158]">
                              {cu.consentDbBadge} • {samples.length}/{MAX_CONTACT_SAMPLES}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleDelete(contact)}
                          aria-label={`${t.deleteBtn} ${contact.name}`}
                          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#FF3B30] bg-black px-3 text-xs font-black text-[#FF3B30] active:scale-95 sm:text-sm"
                        >
                          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{t.deleteBtn}</span>
                        </button>
                      </div>

                      {canAddMore && (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleAddAngleFromCamera(contact)}
                            disabled={saving}
                            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-[#FFD60A] bg-black px-2 text-xs font-black text-[#FFD60A] active:scale-95 disabled:opacity-60"
                          >
                            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">Cam: {nextAngle}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              targetExistingContactRef.current = contact;
                              existingGalleryInputRef.current?.click();
                            }}
                            disabled={saving}
                            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-[#00E5FF] bg-black px-2 text-xs font-black text-[#00E5FF] active:scale-95 disabled:opacity-60"
                          >
                            <ImagePlus
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="truncate">Gallery: {nextAngle}</span>
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3 min-h-13 shrink-0 w-full rounded-xl border-2 border-white bg-black text-lg font-black text-white active:scale-95 sm:text-xl"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}
