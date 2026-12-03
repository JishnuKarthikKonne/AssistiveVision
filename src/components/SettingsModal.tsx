import { useEffect, useState } from 'react';
import {
  Camera,
  Flashlight,
  Headphones,
  Phone,
  SlidersHorizontal,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { LanguageCode } from '../config/appConfig';
import { getFeatureTranslations } from '../i18n/featureTranslations';
import { formatTemplate, getTranslations } from '../i18n/translations';

interface SettingsModalProps {
  language: LanguageCode;
  cameraLabel: string;
  autoTorchEnabled: boolean;
  sonarEnabled: boolean;
  wearableEnabled: boolean;
  savedContactsCount: number;
  emergencyPhone: string;
  onSwitchCamera: () => void;
  onToggleAutoTorch: () => void;
  onToggleSonar: () => void;
  onToggleWearable: () => void;
  onEmergencyPhoneChange: (phone: string) => void;
  onOpenContacts: () => void;
  onClose: () => void;
}

export function SettingsModal({
  language,
  cameraLabel,
  autoTorchEnabled,
  sonarEnabled,
  wearableEnabled,
  savedContactsCount,
  emergencyPhone,
  onSwitchCamera,
  onToggleAutoTorch,
  onToggleSonar,
  onToggleWearable,
  onEmergencyPhoneChange,
  onOpenContacts,
  onClose,
}: SettingsModalProps) {
  const t = getTranslations(language).settingsModal;
  const f = getFeatureTranslations(language).settings;
  const [phoneDraft, setPhoneDraft] = useState(emergencyPhone);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePhoneChange = (nextValue: string) => {
    setPhoneDraft(nextValue);
    onEmergencyPhoneChange(nextValue);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-3 sm:p-4"
    >
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-2xl border-4 border-[#FFD60A] bg-black p-4 text-white shadow-2xl sm:p-5">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <SlidersHorizontal
              className="h-7 w-7 shrink-0 text-[#FFD60A]"
              aria-hidden="true"
            />
            <h2
              id="settings-modal-title"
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

        <div className="mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={onSwitchCamera}
            aria-label={`${t.switchCamera}. ${t.activePrefix}: ${cameraLabel}`}
            className="flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 border-[#FFD60A] bg-neutral-950 px-3.5 py-2.5 text-left active:scale-[0.98]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Camera
                className="h-6 w-6 shrink-0 text-[#FFD60A]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight text-white sm:text-lg">
                  {t.switchCamera}
                </p>
                <p className="truncate text-xs font-semibold text-[#FFD60A] sm:text-sm">
                  {t.activePrefix}: {cameraLabel}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-lg border-2 border-[#FFD60A] px-2.5 py-1 text-xs font-black text-[#FFD60A]">
              {t.cycle}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoTorch}
            aria-pressed={autoTorchEnabled}
            aria-label={`${f.autoTorch} ${autoTorchEnabled ? t.on : t.off}`}
            className={`flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left active:scale-[0.98] ${
              autoTorchEnabled
                ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                : 'border-white bg-neutral-950 text-white'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <Flashlight className="h-6 w-6 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight sm:text-lg">
                  {f.autoTorch}
                </p>
                <p className="text-xs font-semibold leading-tight sm:text-sm">
                  {f.autoTorchSub}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-xs font-black sm:text-sm ${
                autoTorchEnabled
                  ? 'border-black bg-black text-[#FFD60A]'
                  : 'border-white bg-black text-white'
              }`}
            >
              {autoTorchEnabled ? t.on : t.off}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSonar}
            aria-pressed={sonarEnabled}
            aria-label={`${t.stereoSonar} ${sonarEnabled ? t.on : t.off}`}
            className={`flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left active:scale-[0.98] ${
              sonarEnabled
                ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                : 'border-white bg-neutral-950 text-white'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              {sonarEnabled ? (
                <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="h-6 w-6 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="text-base font-black leading-tight sm:text-lg">
                  {t.stereoSonar}
                </p>
                <p className="text-xs font-semibold leading-tight sm:text-sm">
                  {t.stereoSonarSub}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-xs font-black sm:text-sm ${
                sonarEnabled
                  ? 'border-black bg-black text-[#FFD60A]'
                  : 'border-white bg-black text-white'
              }`}
            >
              {sonarEnabled ? t.on : t.off}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleWearable}
            aria-pressed={wearableEnabled}
            aria-label={`${t.wearableControls} ${wearableEnabled ? t.on : t.off}`}
            className={`flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left active:scale-[0.98] ${
              wearableEnabled
                ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                : 'border-white bg-neutral-950 text-white'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <Headphones className="h-6 w-6 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight sm:text-lg">
                  {t.wearableControls}
                </p>
                <p className="text-xs font-semibold leading-tight sm:text-sm">
                  {t.wearableControlsSub}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-xs font-black sm:text-sm ${
                wearableEnabled
                  ? 'border-black bg-black text-[#FFD60A]'
                  : 'border-white bg-black text-white'
              }`}
            >
              {wearableEnabled ? t.on : t.off}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenContacts}
            aria-label={`${t.savedContacts}: ${savedContactsCount}`}
            className="flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 border-white bg-neutral-950 px-3.5 py-2.5 text-left active:scale-[0.98]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Users
                className="h-6 w-6 shrink-0 text-[#FFD60A]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight text-white sm:text-lg">
                  {t.savedContacts}
                </p>
                <p className="text-xs font-semibold text-[#30D158] sm:text-sm">
                  {formatTemplate(t.savedContactsSub, {
                    count: savedContactsCount,
                  })}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-lg border-2 border-[#FFD60A] px-2.5 py-1 text-xs font-black text-[#FFD60A]">
              {t.manage}
            </span>
          </button>

          <div className="shrink-0 rounded-xl border-2 border-white/70 bg-neutral-950 p-3">
            <label
              htmlFor="emergency-phone-input"
              className="flex items-center gap-2 text-sm font-black text-[#FFD60A] sm:text-base"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{f.emergencyPhone}</span>
            </label>
            <input
              id="emergency-phone-input"
              type="tel"
              inputMode="tel"
              value={phoneDraft}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder={f.emergencyPhonePlaceholder}
              className="mt-1.5 min-h-12 w-full rounded-xl border-2 border-white bg-black px-3 text-base font-bold text-white placeholder:text-neutral-500 sm:text-lg"
            />
            <p className="mt-1 text-xs font-semibold text-neutral-300">
              {f.emergencyPhoneHint}
            </p>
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
