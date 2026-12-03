import { STORAGE_KEYS } from '../config/appConfig';

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  accuracy?: number;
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

export function getCurrentLocation(): Promise<GpsCoordinates> {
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
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 5000,
      },
    );
  });
}

export function buildEmergencyMessage(coords: GpsCoordinates): string {
  const lat = coords.latitude.toFixed(6);
  const lng = coords.longitude.toFixed(6);
  return `EMERGENCY: I need assistance. My live location: https://maps.google.com/?q=${lat},${lng}`;
}

export function openEmergencyDispatch(
  phone: string,
  coords: GpsCoordinates,
): { channel: 'sms' | 'whatsapp'; url: string; message: string } {
  const message = buildEmergencyMessage(coords);
  const encodedBody = encodeURIComponent(message);
  const sanitizedPhone = phone.replace(/[^\d+]/g, '');

  const url = sanitizedPhone
    ? `sms:${sanitizedPhone}?body=${encodedBody}`
    : `https://wa.me/?text=${encodedBody}`;
  const channel = sanitizedPhone ? 'sms' : 'whatsapp';

  try {
    if (channel === 'sms') {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  } catch {
    // Ignore navigation errors in headless/sandboxed runtimes.
  }

  return { channel, url, message };
}
