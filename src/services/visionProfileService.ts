import { STORAGE_KEYS } from '../config/appConfig';

export type ContrastTheme = 'STANDARD_AAA' | 'YELLOW_BLACK' | 'WHITE_BLACK';

export interface SightProfile {
  noSpectaclesMode: boolean;
  diopter: number;
  contrastTheme: ContrastTheme;
  guidedVoiceAssist: boolean;
}

export interface OpticalCalibration {
  uiScaleFactor: number;
  letterSpacingEm: number;
  edgeSharpenStrength: number;
  cameraDigitalZoom: number;
}

export const SIGHT_DIOPTER_MIN = -10.0;
export const SIGHT_DIOPTER_MAX = 10.0;
export const SIGHT_DIOPTER_STEP = 0.25;

export const SIGHT_DIOPTER_PRESETS = [
  { key: 'mild', diopter: -1.5 },
  { key: 'moderate', diopter: -3.5 },
  { key: 'high', diopter: -6.0 },
  { key: 'reading', diopter: 2.5 },
] as const;

export const DEFAULT_SIGHT_PROFILE: SightProfile = {
  noSpectaclesMode: false,
  diopter: 0.0,
  contrastTheme: 'STANDARD_AAA',
  guidedVoiceAssist: false,
};

export function clampDiopter(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.max(
    SIGHT_DIOPTER_MIN,
    Math.min(SIGHT_DIOPTER_MAX, value),
  );
  return Math.round(clamped * 4) / 4;
}

export function formatDiopter(diopter: number): string {
  const normalized = clampDiopter(diopter);
  const sign = normalized > 0 ? '+' : '';
  return `${sign}${normalized.toFixed(2)} D`;
}

export function isGuidedTouchActive(profile: SightProfile): boolean {
  return profile.noSpectaclesMode && Math.abs(profile.diopter) >= 2.5;
}

export function normalizeSightProfile(raw: Partial<SightProfile>): SightProfile {
  const noSpectaclesMode = Boolean(raw.noSpectaclesMode);
  const diopter = clampDiopter(
    typeof raw.diopter === 'number' ? raw.diopter : 0,
  );
  const contrastTheme: ContrastTheme =
    raw.contrastTheme === 'YELLOW_BLACK' || raw.contrastTheme === 'WHITE_BLACK'
      ? raw.contrastTheme
      : 'STANDARD_AAA';

  return {
    noSpectaclesMode,
    diopter,
    contrastTheme,
    guidedVoiceAssist: noSpectaclesMode && Math.abs(diopter) >= 2.5,
  };
}

export function getStoredSightProfile(): SightProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.sightProfile);
    if (!raw) return DEFAULT_SIGHT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<SightProfile>;
    return normalizeSightProfile(parsed);
  } catch {
    return DEFAULT_SIGHT_PROFILE;
  }
}

export function saveSightProfile(profile: SightProfile): SightProfile {
  const normalized = normalizeSightProfile(profile);
  try {
    localStorage.setItem(STORAGE_KEYS.sightProfile, JSON.stringify(normalized));
  } catch {
    // Ignore storage errors.
  }
  return normalized;
}

export function computeOpticalCalibration(
  profile: SightProfile,
): OpticalCalibration {
  if (!profile.noSpectaclesMode) {
    return {
      uiScaleFactor: 1.0,
      letterSpacingEm: 0,
      edgeSharpenStrength: 0,
      cameraDigitalZoom: 1.0,
    };
  }

  const absD = Math.abs(clampDiopter(profile.diopter));

  const uiScaleFactor =
    absD >= 4.75 ? 1.3 : absD >= 2.75 ? 1.22 : absD >= 1.25 ? 1.12 : 1.0;

  const letterSpacingEm = Number(
    Math.min(0.08, 0.02 + (absD / 10) * 0.06).toFixed(3),
  );

  const edgeSharpenStrength = Number(
    Math.min(1.5, (absD / 10) * 1.5).toFixed(2),
  );

  const cameraDigitalZoom =
    absD > 5.0 ? 3.0 : absD >= 3.25 ? 2.2 : absD >= 1.75 ? 1.5 : 1.0;

  return {
    uiScaleFactor,
    letterSpacingEm,
    edgeSharpenStrength,
    cameraDigitalZoom,
  };
}
