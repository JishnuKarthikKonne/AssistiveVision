import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  Compass,
  Copy,
  Crosshair,
  Eye,
  Flashlight,
  Gauge,
  Headphones,
  History,
  ImagePlus,
  Minus,
  Phone,
  Play,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  RADAR_CONFIG,
  SPEECH_RATE_OPTIONS,
  type LanguageCode,
} from '../config/appConfig';
import { getFeatureTranslations } from '../i18n/featureTranslations';
import { formatTemplate, getTranslations } from '../i18n/translations';
import {
  getEmergencyStatus,
  openEmergencyAccessibilitySettings,
  requestSosPermissions,
  type SosPermissionStatus,
  type SosPreferences,
} from '../services/emergencyService';
import type { ScanHistoryEntry } from '../services/scanHistoryService';
import { HAPTIC_PATTERNS, speechService } from '../services/speechService';
import {
  clampDiopter,
  computeOpticalCalibration,
  formatDiopter,
  SIGHT_DIOPTER_MAX,
  SIGHT_DIOPTER_MIN,
  SIGHT_DIOPTER_PRESETS,
  SIGHT_DIOPTER_STEP,
  type ContrastTheme,
  type SightProfile,
} from '../services/visionProfileService';

interface SettingsModalProps {
  language: LanguageCode;
  cameraLabel: string;
  autoTorchEnabled: boolean;
  collisionVoiceEnabled: boolean;
  stepStairAlertsEnabled: boolean;
  sonarEnabled: boolean;
  wearableEnabled: boolean;
  savedContactsCount: number;
  emergencyPhone: string;
  sosPrefs: SosPreferences;
  speechRate: number;
  sightProfile: SightProfile;
  activeFindTarget: string | null;
  scanHistory: ScanHistoryEntry[];
  onSwitchCamera: () => void;
  onToggleAutoTorch: () => void;
  onToggleCollisionVoice: () => void;
  onToggleStepStairAlerts: () => void;
  onToggleSonar: () => void;
  onToggleWearable: () => void;
  onEmergencyPhoneChange: (phone: string) => void;
  onSosPrefsChange: (prefs: SosPreferences) => void;
  onSpeechRateChange: (rate: number) => void;
  onSightProfileChange: (next: SightProfile) => void;
  onStartFindObject: (target: string) => void;
  onStopFindObject: () => void;
  onInspectGalleryImage: (dataUrl: string) => void;
  onGalleryError: (message: string) => void;
  onReplayScan: (entry: ScanHistoryEntry) => void;
  onClearHistory: () => void;
  onOpenContacts: () => void;
  onClose: () => void;
}

async function resizeGalleryImageToJpeg(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });

    const maxDim = RADAR_CONFIG.captureMaxWidth;
    const largest = Math.max(img.naturalWidth, img.naturalHeight, 1);
    const scale = largest > maxDim ? maxDim / largest : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas unavailable');
    }

    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', RADAR_CONFIG.captureJpegQuality);
    if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('Invalid image encoding');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function SettingsModal({
  language,
  cameraLabel,
  autoTorchEnabled,
  collisionVoiceEnabled,
  stepStairAlertsEnabled,
  sonarEnabled,
  wearableEnabled,
  savedContactsCount,
  emergencyPhone,
  sosPrefs,
  speechRate,
  sightProfile,
  activeFindTarget,
  scanHistory,
  onSwitchCamera,
  onToggleAutoTorch,
  onToggleCollisionVoice,
  onToggleStepStairAlerts,
  onToggleSonar,
  onToggleWearable,
  onEmergencyPhoneChange,
  onSosPrefsChange,
  onSpeechRateChange,
  onSightProfileChange,
  onStartFindObject,
  onStopFindObject,
  onInspectGalleryImage,
  onGalleryError,
  onReplayScan,
  onClearHistory,
  onOpenContacts,
  onClose,
}: SettingsModalProps) {
  const t = getTranslations(language).settingsModal;
  const ft = getFeatureTranslations(language);
  const f = ft.settings;
  const fo = ft.findObject;
  const sp = ft.sightProfile;
  const sa = ft.sosAutomation;
  const calibration = computeOpticalCalibration({
    ...sightProfile,
    noSpectaclesMode: true,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [phoneDraft, setPhoneDraft] = useState(emergencyPhone);
  const [findQuery, setFindQuery] = useState(activeFindTarget ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [permStatus, setPermStatus] = useState<SosPermissionStatus | null>(
    null,
  );

  useEffect(() => {
    const refreshStatus = () => {
      void getEmergencyStatus().then(setPermStatus);
    };
    refreshStatus();
    window.addEventListener('focus', refreshStatus);
    window.addEventListener('native-permissions-granted', refreshStatus);
    return () => {
      window.removeEventListener('focus', refreshStatus);
      window.removeEventListener('native-permissions-granted', refreshStatus);
    };
  }, []);

  const handleTestSosPermissions = async () => {
    const next = await requestSosPermissions();
    setPermStatus(next);
  };

  const handleOpenAccessibilitySettings = async () => {
    speechService.vibrate(HAPTIC_PATTERNS.TAP);
    await openEmergencyAccessibilitySettings();
  };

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

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const jpegDataUrl = await resizeGalleryImageToJpeg(file);
      onClose();
      onInspectGalleryImage(jpegDataUrl);
    } catch {
      onGalleryError(ft.announcements.galleryError);
    }
  };

  const handleCopyScan = async (entry: ScanHistoryEntry) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(entry.text);
      }
      setCopiedId(entry.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1500);
    } catch {
      // Ignore clipboard failures on restricted contexts.
    }
  };

  const rateLabels: Record<number, string> = {
    0.85: f.speechRateSlow,
    1.0: f.speechRateNormal,
    1.3: f.speechRateFast,
    1.6: f.speechRateRapid,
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

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileSelected(e)}
          aria-label={f.inspectGallery}
          className="sr-only"
        />

        <div className="mt-3 flex flex-1 flex-col gap-2.5 overflow-x-hidden overflow-y-auto pr-1">
          {/* No-Spectacles / Sight Index Profile */}
          <section
            aria-label={sp.sectionTitle}
            className="shrink-0 rounded-xl border-2 border-[#FFD60A] bg-neutral-950 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Eye
                  className="h-5 w-5 shrink-0 text-[#FFD60A]"
                  aria-hidden="true"
                />
                <div className="min-w-0">
              <h3 className="text-sm font-black leading-tight text-[#FFD60A] sm:text-base">
                    {sp.sectionTitle}
                  </h3>
                  <p className="text-xs font-semibold text-neutral-300">
                    {sp.sectionSub}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onSightProfileChange({
                  ...sightProfile,
                  noSpectaclesMode: !sightProfile.noSpectaclesMode,
                })
              }
              aria-pressed={sightProfile.noSpectaclesMode}
              aria-label={`${sp.modeToggle} ${sightProfile.noSpectaclesMode ? t.on : t.off}`}
              className={`mt-2.5 flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border-2 px-3 py-2 text-left active:scale-[0.98] ${
                sightProfile.noSpectaclesMode
                  ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                  : 'border-white bg-black text-white'
              }`}
            >
              <span className="text-sm font-black sm:text-base">
                {sp.modeToggle}
              </span>
              <span
                className={`shrink-0 rounded-lg border-2 px-2.5 py-0.5 text-xs font-black ${
                  sightProfile.noSpectaclesMode
                    ? 'border-black bg-black text-[#FFD60A]'
                    : 'border-white bg-black text-white'
                }`}
              >
                {sightProfile.noSpectaclesMode ? t.on : t.off}
              </span>
            </button>

            <div className="mt-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-white sm:text-sm">
                <label htmlFor="sight-diopter-slider">{sp.diopterLabel}</label>
                <span className="rounded-lg border border-[#FFD60A] bg-black px-2 py-0.5 font-black text-[#FFD60A]">
                  {formatDiopter(sightProfile.diopter)}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSightProfileChange({
                      ...sightProfile,
                      diopter: clampDiopter(
                        sightProfile.diopter - SIGHT_DIOPTER_STEP,
                      ),
                    })
                  }
                  aria-label={sp.diopterDecreaseAria}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border-2 border-white bg-black text-white active:scale-95"
                >
                  <Minus className="h-5 w-5" aria-hidden="true" />
                </button>
                <input
                  id="sight-diopter-slider"
                  type="range"
                  min={SIGHT_DIOPTER_MIN}
                  max={SIGHT_DIOPTER_MAX}
                  step={SIGHT_DIOPTER_STEP}
                  value={sightProfile.diopter}
                  onChange={(e) =>
                    onSightProfileChange({
                      ...sightProfile,
                      diopter: clampDiopter(Number.parseFloat(e.target.value)),
                    })
                  }
                  aria-label={sp.diopterLabel}
                  className="h-3 min-w-0 flex-1 accent-[#FFD60A]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onSightProfileChange({
                      ...sightProfile,
                      diopter: clampDiopter(
                        sightProfile.diopter + SIGHT_DIOPTER_STEP,
                      ),
                    })
                  }
                  aria-label={sp.diopterIncreaseAria}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border-2 border-white bg-black text-white active:scale-95"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {SIGHT_DIOPTER_PRESETS.map((preset) => {
                  const selected =
                    Math.abs(sightProfile.diopter - preset.diopter) < 0.01;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        onSightProfileChange({
                          ...sightProfile,
                          noSpectaclesMode: true,
                          diopter: preset.diopter,
                        })
                      }
                      className={`min-h-10 truncate rounded-lg border-2 px-2 py-1 text-xs font-black active:scale-95 ${
                        selected
                          ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                          : 'border-white/70 bg-black text-white'
                      }`}
                    >
                      {sp.presets[preset.key]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2.5">
              <p className="text-xs font-extrabold text-white sm:text-sm">
                {sp.polarityLabel}
              </p>
              <div
                className="mt-1.5 grid grid-cols-3 gap-1.5"
                role="group"
                aria-label={sp.polarityLabel}
              >
                {(
                  [
                    { id: 'STANDARD_AAA', label: sp.themeStandard },
                    { id: 'YELLOW_BLACK', label: sp.themeYellowBlack },
                    { id: 'WHITE_BLACK', label: sp.themeWhiteBlack },
                  ] as Array<{ id: ContrastTheme; label: string }>
                ).map((theme) => {
                  const active = sightProfile.contrastTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onSightProfileChange({
                          ...sightProfile,
                          contrastTheme: theme.id,
                        })
                      }
                      className={`min-h-11 rounded-lg border-2 px-1.5 py-1 text-[11px] font-black leading-tight active:scale-95 sm:text-xs ${
                        active
                          ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                          : 'border-white/70 bg-black text-white'
                      }`}
                    >
                      {theme.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Visual Calibration Preview Card */}
            <div
              className={`mt-2.5 rounded-xl border-2 bg-black p-2.5 ${
                sightProfile.contrastTheme === 'WHITE_BLACK'
                  ? 'border-white text-white'
                  : sightProfile.contrastTheme === 'YELLOW_BLACK'
                    ? 'border-[#FFE600] text-[#FFE600]'
                    : 'border-[#FFD60A] text-white'
              }`}
            >
              <p className="text-[10px] font-black tracking-wider opacity-80">
                {sp.previewTitle}
              </p>
              <p
                style={{
                  fontSize: `${Math.round(14 * calibration.uiScaleFactor)}px`,
                  letterSpacing: `${calibration.letterSpacingEm}em`,
                  filter:
                    calibration.edgeSharpenStrength > 0
                      ? `url(#av-sight-sharpen) contrast(${(1 + calibration.edgeSharpenStrength * 0.14).toFixed(2)})`
                      : undefined,
                }}
                className={`mt-1 truncate font-black leading-tight ${
                  sightProfile.contrastTheme === 'YELLOW_BLACK'
                    ? 'text-[#FFE600]'
                    : 'text-white'
                }`}
              >
                {sp.previewSample}
              </p>
              <p className="mt-1 text-[11px] font-bold text-[#30D158]">
                {formatTemplate(sp.previewMetaTemplate, {
                  scale: calibration.uiScaleFactor.toFixed(2),
                  zoom: calibration.cameraDigitalZoom.toFixed(1),
                  sharpen: calibration.edgeSharpenStrength.toFixed(1),
                })}
              </p>
            </div>
          </section>

          {/* Gallery / WhatsApp Image Inspector */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label={f.inspectGallery}
            className="flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 border-[#00E5FF] bg-neutral-950 px-3.5 py-2.5 text-left active:scale-[0.98]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <ImagePlus
                className="h-6 w-6 shrink-0 text-[#00E5FF]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight text-white sm:text-lg">
                  {f.inspectGallery}
                </p>
                <p className="text-xs font-semibold leading-tight text-[#00E5FF] sm:text-sm">
                  {f.inspectGallerySub}
                </p>
              </div>
            </div>
          </button>

          {/* Find Object Directional Radar Launcher */}
          <div className="shrink-0 rounded-xl border-2 border-[#00E5FF]/80 bg-neutral-950 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Crosshair
                  className="h-5 w-5 shrink-0 text-[#00E5FF]"
                  aria-hidden="true"
                />
                <p className="truncate text-sm font-black text-[#00E5FF] sm:text-base">
                  {fo.sectionTitle}
                </p>
              </div>
              {activeFindTarget && (
                <button
                  type="button"
                  onClick={onStopFindObject}
                  className="shrink-0 rounded-lg border-2 border-[#FF3B30] bg-black px-2.5 py-1 text-xs font-black text-[#FF3B30] active:scale-95"
                >
                  {fo.stopFind}
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs font-semibold text-neutral-300">
              {fo.sectionSub}
            </p>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && findQuery.trim()) {
                    onStartFindObject(findQuery.trim());
                    onClose();
                  }
                }}
                placeholder={fo.placeholder}
                aria-label={fo.sectionTitle}
                className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-white bg-black px-3 text-sm font-bold text-white placeholder:text-neutral-500"
              />
              <button
                type="button"
                onClick={() => {
                  const target = findQuery.trim() || 'bottle';
                  onStartFindObject(target);
                  onClose();
                }}
                className="min-h-11 shrink-0 rounded-xl border-2 border-[#00E5FF] bg-[#00E5FF] px-3.5 text-sm font-black text-black active:scale-95"
              >
                {fo.startBtn}
              </button>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'phone', label: fo.presets.phone },
                  { id: 'bag', label: fo.presets.bag },
                  { id: 'bottle', label: fo.presets.bottle },
                  { id: 'chair', label: fo.presets.chair },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onStartFindObject(preset.id);
                    onClose();
                  }}
                  className="min-h-10 truncate rounded-lg border-2 border-white/70 bg-black px-1.5 py-1 text-xs font-black text-white active:scale-95"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* TTS Speech Speed Selector */}
          <div className="shrink-0 rounded-xl border-2 border-white/80 bg-neutral-950 p-3">
            <div className="flex items-center gap-2">
              <Gauge
                className="h-5 w-5 shrink-0 text-[#FFD60A]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-black text-[#FFD60A] sm:text-base">
                  {f.speechRateTitle}
                </p>
                <p className="text-xs font-semibold text-neutral-300">
                  {f.speechRateSub}
                </p>
              </div>
            </div>
            <div
              className="mt-2 grid grid-cols-4 gap-1.5"
              role="group"
              aria-label={f.speechRateTitle}
            >
              {SPEECH_RATE_OPTIONS.map((rate) => {
                const selected = Math.abs(speechRate - rate) < 0.05;
                return (
                  <button
                    key={rate}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSpeechRateChange(rate)}
                    className={`flex min-h-11 flex-col items-center justify-center rounded-xl border-2 px-1 py-1 text-xs font-black leading-tight active:scale-95 ${
                      selected
                        ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                        : 'border-white bg-black text-white'
                    }`}
                  >
                    <span>{rate}×</span>
                    <span className="truncate text-[10px] font-bold">
                      {rateLabels[rate] ?? ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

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
            onClick={onToggleCollisionVoice}
            aria-pressed={collisionVoiceEnabled}
            aria-label={`${f.collisionVoice} ${collisionVoiceEnabled ? t.on : t.off}`}
            className={`flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left active:scale-[0.98] ${
              collisionVoiceEnabled
                ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                : 'border-white bg-neutral-950 text-white'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              {collisionVoiceEnabled ? (
                <Volume2 className="h-6 w-6 shrink-0" aria-hidden="true" />
              ) : (
                <VolumeX className="h-6 w-6 shrink-0" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="text-base font-black leading-tight sm:text-lg">
                  {f.collisionVoice}
                </p>
                <p className="text-xs font-semibold leading-tight sm:text-sm">
                  {f.collisionVoiceSub}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-xs font-black sm:text-sm ${
                collisionVoiceEnabled
                  ? 'border-black bg-black text-[#FFD60A]'
                  : 'border-white bg-black text-white'
              }`}
            >
              {collisionVoiceEnabled ? t.on : t.off}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleStepStairAlerts}
            aria-pressed={stepStairAlertsEnabled}
            aria-label={`${t.stepStairAlerts} ${stepStairAlertsEnabled ? t.on : t.off}`}
            className={`flex min-h-15 shrink-0 w-full items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left active:scale-[0.98] ${
              stepStairAlertsEnabled
                ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                : 'border-white bg-neutral-950 text-white'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <Compass className="h-6 w-6 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-base font-black leading-tight sm:text-lg">
                  {t.stepStairAlerts}
                </p>
                <p className="text-xs font-semibold leading-tight sm:text-sm">
                  {t.stepStairAlertsSub}
                </p>
              </div>
            </div>
            <span
              className={`shrink-0 rounded-lg border-2 px-2.5 py-1 text-xs font-black sm:text-sm ${
                stepStairAlertsEnabled
                  ? 'border-black bg-black text-[#FFD60A]'
                  : 'border-white bg-black text-white'
              }`}
            >
              {stepStairAlertsEnabled ? t.on : t.off}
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

            <div className="mt-2.5 flex flex-col gap-1.5">
              {(
                [
                  {
                    key: 'autoCall' as const,
                    label: sa.autoCall,
                    value: sosPrefs.autoCall,
                  },
                  {
                    key: 'autoSms' as const,
                    label: sa.autoSms,
                    value: sosPrefs.autoSms,
                  },
                  {
                    key: 'autoWhatsapp' as const,
                    label: sa.autoWhatsapp,
                    value: sosPrefs.autoWhatsapp,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={item.value}
                  onClick={() =>
                    onSosPrefsChange({
                      ...sosPrefs,
                      [item.key]: !item.value,
                    })
                  }
                  className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-black active:scale-[0.98] sm:text-sm ${
                    item.value
                      ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                      : 'border-white/70 bg-black text-white'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-black ${
                      item.value
                        ? 'border-black bg-black text-[#FFD60A]'
                        : 'border-white bg-black text-white'
                    }`}
                  >
                    {item.value ? t.on : t.off}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-white/40 bg-black p-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleTestSosPermissions()}
                  className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#00E5FF] bg-neutral-950 px-2 py-1 text-[11px] font-black text-[#00E5FF] active:scale-95"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{sa.testPermissions}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleOpenAccessibilitySettings()}
                  className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#00E676] bg-neutral-950 px-2 py-1 text-[11px] font-black text-[#00E676] active:scale-95"
                >
                  <span className="truncate">{sa.enableWhatsappAutoSend}</span>
                </button>
              </div>
              {permStatus && (
                <div className="grid grid-cols-2 gap-1.5 text-center text-[10px] font-black">
                  {(
                    [
                      {
                        label: sa.statusBackgroundSms,
                        ok: permStatus.sendSms,
                        okText: sa.activeBadge,
                        offText: sa.needed,
                      },
                      {
                        label: sa.statusDirectCall,
                        ok: permStatus.callPhone,
                        okText: sa.activeBadge,
                        offText: sa.needed,
                      },
                      {
                        label: sa.statusWhatsappAuto,
                        ok: permStatus.whatsappAutoSend,
                        okText: sa.activeBadge,
                        offText: sa.offBadge,
                      },
                      {
                        label: sa.permLocation,
                        ok: permStatus.location,
                        okText: sa.granted,
                        offText: sa.needed,
                      },
                    ] as const
                  ).map((p) => (
                    <div
                      key={p.label}
                      className={`truncate rounded border px-1.5 py-1 ${
                        p.ok
                          ? 'border-[#30D158] text-[#30D158]'
                          : 'border-[#FF3B30] text-[#FF3B30]'
                      }`}
                    >
                      {p.label}: {p.ok ? p.okText : p.offText}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Scans History */}
          <section
            aria-label={f.recentScansTitle}
            className="shrink-0 rounded-xl border-2 border-white/70 bg-neutral-950 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <History
                  className="h-5 w-5 shrink-0 text-[#FFD60A]"
                  aria-hidden="true"
                />
                <h3 className="truncate text-sm font-black text-[#FFD60A] sm:text-base">
                  {f.recentScansTitle}
                </h3>
              </div>
              {scanHistory.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  aria-label={f.clearHistory}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-white/70 bg-black px-2 py-1 text-xs font-bold text-white active:scale-95"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{f.clearHistory}</span>
                </button>
              )}
            </div>

            {scanHistory.length === 0 ? (
              <p className="mt-2 text-xs font-semibold text-neutral-400 sm:text-sm">
                {f.recentScansEmpty}
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {scanHistory.map((item) => {
                  const isCopied = copiedId === item.id;
                  return (
                    <li
                      key={item.id}
                      className="rounded-lg border border-white/40 bg-black p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-black text-[#FFD60A]">
                        <span className="truncate">{item.mode}</span>
                        <span className="shrink-0 text-neutral-400">
                          {new Date(item.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 break-words text-xs font-semibold text-white sm:text-sm">
                        {item.text}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onReplayScan(item)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#FFD60A] bg-black px-2.5 py-1 text-xs font-black text-[#FFD60A] active:scale-95"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{f.replay}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyScan(item)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-white bg-black px-2.5 py-1 text-xs font-black text-white active:scale-95"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-[#30D158]" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{isCopied ? f.copied : f.copy}</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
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
