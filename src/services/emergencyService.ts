import { Capacitor, registerPlugin } from '@capacitor/core';
import { STORAGE_KEYS } from '../config/appConfig';

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface SosPreferences {
  autoCall: boolean;
  autoSms: boolean;
  autoWhatsapp: boolean;
}

export interface SosDispatchResult {
  smsSent: boolean;
  callPlaced: boolean;
  whatsappLaunched: boolean;
  callPermissionGranted: boolean;
  whatsappAutoSendEnabled?: boolean;
  message: string;
}

export interface SosPermissionStatus {
  callPhone: boolean;
  sendSms: boolean;
  location: boolean;
  readPhoneState: boolean;
  whatsappAutoSend: boolean;
}

interface EmergencyBridgePlugin {
  executeEmergencySos(options: {
    phone: string;
    message: string;
    autoCall: boolean;
    autoSms: boolean;
    autoWhatsapp: boolean;
  }): Promise<{
    smsSent: boolean;
    callPlaced: boolean;
    whatsappLaunched: boolean;
    callPermissionGranted: boolean;
    whatsappAutoSendEnabled?: boolean;
  }>;
  openEmergencyWhatsapp(options: {
    phone: string;
    message: string;
  }): Promise<{
    whatsappLaunched: boolean;
  }>;
  openAccessibilitySettings(): Promise<{ opened: boolean }>;
  getEmergencyStatus(): Promise<SosPermissionStatus>;
  getPermissionStatus(): Promise<SosPermissionStatus>;
  requestSosPermissions(): Promise<SosPermissionStatus>;
}

const EmergencyBridge = registerPlugin<EmergencyBridgePlugin>('EmergencyBridge');

/**
 * Normalizes emergency phone numbers: preserves leading '+' and digits,
 * prefixing '+91' when 10 digits are supplied without a country code.
 */
export function normalizeEmergencyPhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/[^\d]/g, '');
  if (!digitsOnly) return '';
  if (!hasPlus && digitsOnly.length === 10) {
    return `+91${digitsOnly}`;
  }
  return hasPlus ? `+${digitsOnly}` : digitsOnly;
}

export function getEmergencyPhone(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.emergencyPhone)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveEmergencyPhone(phone: string): string {
  const cleaned = phone.trim();
  try {
    if (cleaned) {
      localStorage.setItem(STORAGE_KEYS.emergencyPhone, cleaned);
    } else {
      localStorage.removeItem(STORAGE_KEYS.emergencyPhone);
    }
  } catch {
    // Ignore storage errors.
  }
  return cleaned;
}

function readBoolPref(key: string, fallback: boolean): boolean {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val === 'true';
  } catch {
    return fallback;
  }
}

export function getSosPreferences(): SosPreferences {
  return {
    autoCall: readBoolPref(STORAGE_KEYS.sosAutoCall, true),
    autoSms: readBoolPref(STORAGE_KEYS.sosAutoSms, true),
    autoWhatsapp: readBoolPref(STORAGE_KEYS.sosAutoWhatsapp, true),
  };
}

export function saveSosPreferences(prefs: SosPreferences): SosPreferences {
  try {
    localStorage.setItem(STORAGE_KEYS.sosAutoCall, String(prefs.autoCall));
    localStorage.setItem(STORAGE_KEYS.sosAutoSms, String(prefs.autoSms));
    localStorage.setItem(
      STORAGE_KEYS.sosAutoWhatsapp,
      String(prefs.autoWhatsapp),
    );
  } catch {
    // Ignore storage errors.
  }
  return prefs;
}

function requestPosition(options: PositionOptions): Promise<GpsCoordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation API is not supported on this device.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (err) => {
        reject(new Error(err.message || 'Unable to determine GPS location.'));
      },
      options,
    );
  });
}

export async function getCurrentLocation(): Promise<GpsCoordinates> {
  try {
    return await requestPosition({
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 10000,
    });
  } catch {
    // Fast last-known / coarse network fallback so SOS never stalls indoors.
    return requestPosition({
      enableHighAccuracy: false,
      timeout: 3000,
      maximumAge: 60000,
    });
  }
}

export async function getCurrentLocationFast(): Promise<GpsCoordinates | null> {
  try {
    return await getCurrentLocation();
  } catch {
    return null;
  }
}

export function buildEmergencyMessage(coords: GpsCoordinates | null): string {
  if (!coords) {
    return 'EMERGENCY: I need assistance immediately. Live GPS coordinates unavailable.';
  }
  const lat = coords.latitude.toFixed(6);
  const lng = coords.longitude.toFixed(6);
  return `EMERGENCY: I need assistance. My live location: https://maps.google.com/?q=${lat},${lng}`;
}

export async function getSosPermissionStatus(): Promise<SosPermissionStatus> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await EmergencyBridge.getEmergencyStatus();
      return {
        callPhone: Boolean(res.callPhone),
        sendSms: Boolean(res.sendSms),
        location: Boolean(res.location),
        readPhoneState: Boolean(res.readPhoneState),
        whatsappAutoSend: Boolean(res.whatsappAutoSend),
      };
    } catch {
      return {
        callPhone: false,
        sendSms: false,
        location: false,
        readPhoneState: false,
        whatsappAutoSend: false,
      };
    }
  }

  let locationGranted = false;
  if (
    typeof navigator !== 'undefined' &&
    'permissions' in navigator &&
    typeof navigator.permissions.query === 'function'
  ) {
    try {
      const status = await navigator.permissions.query({
        name: 'geolocation' as PermissionName,
      });
      locationGranted = status.state === 'granted';
    } catch {
      locationGranted = false;
    }
  }
  return {
    callPhone: false,
    sendSms: false,
    location: locationGranted,
    readPhoneState: false,
    whatsappAutoSend: false,
  };
}

export async function getEmergencyStatus(): Promise<SosPermissionStatus> {
  return getSosPermissionStatus();
}

export async function openEmergencyAccessibilitySettings(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }
  try {
    const res = await EmergencyBridge.openAccessibilitySettings();
    return Boolean(res.opened);
  } catch {
    return false;
  }
}

export async function requestSosPermissions(): Promise<SosPermissionStatus> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await EmergencyBridge.requestSosPermissions();
      return {
        callPhone: Boolean(res.callPhone),
        sendSms: Boolean(res.sendSms),
        location: Boolean(res.location),
        readPhoneState: Boolean(res.readPhoneState),
        whatsappAutoSend: Boolean(res.whatsappAutoSend),
      };
    } catch {
      return getSosPermissionStatus();
    }
  }
  await getCurrentLocationFast();
  return getSosPermissionStatus();
}

export async function executeEmergencySosDispatch(
  phone: string,
  coords: GpsCoordinates | null,
  prefs: SosPreferences = getSosPreferences(),
): Promise<SosDispatchResult> {
  const message = buildEmergencyMessage(coords);
  const cleanPhone = normalizeEmergencyPhone(phone);

  if (Capacitor.isNativePlatform()) {
    try {
      const nativeResult = await EmergencyBridge.executeEmergencySos({
        phone: cleanPhone,
        message,
        autoCall: prefs.autoCall,
        autoSms: prefs.autoSms,
        autoWhatsapp: prefs.autoWhatsapp,
      });
      return {
        smsSent: Boolean(nativeResult.smsSent),
        callPlaced: Boolean(nativeResult.callPlaced),
        whatsappLaunched: Boolean(nativeResult.whatsappLaunched),
        callPermissionGranted: Boolean(nativeResult.callPermissionGranted),
        message,
      };
    } catch {
      // Fall through to web deep links if native plugin throws.
    }
  }

  const encodedBody = encodeURIComponent(message);
  let smsSent = false;
  let whatsappLaunched = false;
  let callPlaced = false;

  try {
    if (prefs.autoCall && cleanPhone) {
      window.location.href = `tel:${cleanPhone}`;
      callPlaced = true;
    } else if (prefs.autoWhatsapp) {
      const digitsOnly = cleanPhone.replace(/[^\d]/g, '');
      const waUrl = digitsOnly
        ? `https://api.whatsapp.com/send?phone=${digitsOnly}&text=${encodedBody}`
        : `https://wa.me/?text=${encodedBody}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      whatsappLaunched = true;
    } else if (prefs.autoSms && cleanPhone) {
      window.location.href = `sms:${cleanPhone}?body=${encodedBody}`;
      smsSent = true;
    }
  } catch {
    // Ignore navigation errors in headless/sandboxed runtimes.
  }

  return {
    smsSent,
    callPlaced,
    whatsappLaunched,
    callPermissionGranted: false,
    message,
  };
}

export async function openEmergencyWhatsappDispatch(
  phone: string,
  coords: GpsCoordinates | null,
): Promise<{ whatsappLaunched: boolean; message: string }> {
  const message = buildEmergencyMessage(coords);
  const cleanPhone = normalizeEmergencyPhone(phone);

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await EmergencyBridge.openEmergencyWhatsapp({
        phone: cleanPhone,
        message,
      });
      return { whatsappLaunched: Boolean(res.whatsappLaunched), message };
    } catch {
      // Fall through to web deep link below.
    }
  }

  const encodedBody = encodeURIComponent(message);
  const digitsOnly = cleanPhone.replace(/[^\d]/g, '');
  const waUrl = digitsOnly
    ? `https://api.whatsapp.com/send?phone=${digitsOnly}&text=${encodedBody}`
    : `https://wa.me/?text=${encodedBody}`;
  try {
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    return { whatsappLaunched: true, message };
  } catch {
    return { whatsappLaunched: false, message };
  }
}
