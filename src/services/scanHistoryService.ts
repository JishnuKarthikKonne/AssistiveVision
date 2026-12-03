import { STORAGE_KEYS, type LanguageCode } from '../config/appConfig';

export interface ScanHistoryEntry {
  id: string;
  mode: string;
  text: string;
  language: LanguageCode;
  timestamp: number;
}

const MAX_HISTORY_ITEMS = 10;

export function getScanHistory(): ScanHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.scanHistory);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanHistoryEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ScanHistoryEntry).id === 'string' &&
        typeof (item as ScanHistoryEntry).mode === 'string' &&
        typeof (item as ScanHistoryEntry).text === 'string' &&
        typeof (item as ScanHistoryEntry).timestamp === 'number',
    );
  } catch {
    return [];
  }
}

export function addScanHistoryEntry(entry: {
  mode: string;
  text: string;
  language: LanguageCode;
}): ScanHistoryEntry[] {
  const trimmed = entry.text.trim();
  if (!trimmed) {
    return getScanHistory();
  }

  const nextItem: ScanHistoryEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    mode: entry.mode,
    text: trimmed,
    language: entry.language,
    timestamp: Date.now(),
  };

  const existing = getScanHistory().filter(
    (item) => !(item.text === nextItem.text && item.mode === nextItem.mode),
  );
  const updated = [nextItem, ...existing].slice(0, MAX_HISTORY_ITEMS);

  try {
    localStorage.setItem(STORAGE_KEYS.scanHistory, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors.
  }

  return updated;
}

export function clearScanHistory(): ScanHistoryEntry[] {
  try {
    localStorage.removeItem(STORAGE_KEYS.scanHistory);
  } catch {
    // Ignore storage errors.
  }
  return [];
}
