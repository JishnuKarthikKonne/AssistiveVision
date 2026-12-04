import { STORAGE_KEYS } from '../config/appConfig';

export interface ContactSample {
  photoBase64: string;
  descriptor: number[];
  angleLabel: string;
}

export interface SavedContactRecord {
  id: string;
  name: string;
  relationship: string;
  photoBase64: string;
  descriptor: number[];
  samples: ContactSample[];
  consentGranted: boolean;
  createdAt: number;
}

export const MAX_CONTACT_SAMPLES = 3;
export const ANGLE_LABELS = ['Front', 'Left Angle', 'Right Angle'] as const;
export type ContactAngleLabel = (typeof ANGLE_LABELS)[number];

const DB_NAME = 'AssistiveVisionDB';
const DB_VERSION = 1;
const STORE_NAME = 'contacts';

let dbPromise: Promise<IDBDatabase | null> | null = null;
let migratedLegacy = false;
const memoryFallback = new Map<string, SavedContactRecord>();

function normalizeDescriptor(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v),
  );
}

function normalizeSample(raw: unknown, fallbackLabel = 'Front'): ContactSample | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const photoBase64 = typeof s.photoBase64 === 'string' ? s.photoBase64.trim() : '';
  const descriptor = normalizeDescriptor(s.descriptor);
  if (!photoBase64 && descriptor.length === 0) return null;
  const angleLabel =
    typeof s.angleLabel === 'string' && s.angleLabel.trim().length > 0
      ? s.angleLabel.trim()
      : fallbackLabel;
  return { photoBase64, descriptor, angleLabel };
}

function normalizeContactRecord(raw: unknown): SavedContactRecord | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    !obj.id.trim() ||
    typeof obj.name !== 'string' ||
    !obj.name.trim() ||
    obj.consentGranted !== true
  ) {
    return null;
  }

  const topDescriptor = normalizeDescriptor(obj.descriptor);
  const topPhoto =
    typeof obj.photoBase64 === 'string' ? obj.photoBase64.trim() : '';

  let samples: ContactSample[] = [];
  if (Array.isArray(obj.samples)) {
    samples = obj.samples
      .map((item, idx) =>
        normalizeSample(item, ANGLE_LABELS[idx] ?? `Angle ${idx + 1}`),
      )
      .filter((item): item is ContactSample => item !== null)
      .slice(0, MAX_CONTACT_SAMPLES);
  }

  if (samples.length === 0 && (topDescriptor.length > 0 || topPhoto.length > 0)) {
    samples = [
      {
        photoBase64: topPhoto,
        descriptor: topDescriptor,
        angleLabel: 'Front',
      },
    ];
  }

  if (samples.length === 0 && !Array.isArray(obj.descriptor)) {
    return null;
  }

  const primary = samples[0];
  return {
    id: obj.id.trim(),
    name: obj.name.trim(),
    relationship:
      typeof obj.relationship === 'string' ? obj.relationship.trim() : '',
    photoBase64: primary?.photoBase64 || topPhoto,
    descriptor: primary?.descriptor ?? topDescriptor,
    samples,
    consentGranted: true,
    createdAt:
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now(),
  };
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function idbRequestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

async function putRecord(
  db: IDBDatabase | null,
  record: SavedContactRecord,
): Promise<void> {
  memoryFallback.set(record.id, record);
  if (!db) return;

  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  await idbRequestToPromise(store.put(record));
}

async function migrateLegacyContactsIfNeeded(
  db: IDBDatabase | null,
): Promise<void> {
  if (migratedLegacy) return;
  migratedLegacy = true;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.savedContacts);
    if (!raw) return;

    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        const normalized = normalizeContactRecord(item);
        if (normalized) {
          await putRecord(db, normalized);
        }
      }
    }

    localStorage.removeItem(STORAGE_KEYS.savedContacts);
  } catch {
    // Ignore malformed legacy localStorage data.
  }
}

export async function getAllContacts(): Promise<SavedContactRecord[]> {
  const db = await openDatabase();
  await migrateLegacyContactsIfNeeded(db);

  let records: SavedContactRecord[] = [];
  if (db) {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const rawAll = await idbRequestToPromise(store.getAll());
      records = (rawAll as unknown[])
        .map(normalizeContactRecord)
        .filter((item): item is SavedContactRecord => item !== null);
    } catch {
      records = Array.from(memoryFallback.values());
    }
  } else {
    records = Array.from(memoryFallback.values());
  }

  return records.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveContact(
  contact: SavedContactRecord,
): Promise<SavedContactRecord> {
  const normalized = normalizeContactRecord(contact);
  if (!normalized) {
    throw new Error('Invalid contact record.');
  }

  const db = await openDatabase();
  await migrateLegacyContactsIfNeeded(db);
  await putRecord(db, normalized);
  return normalized;
}

export async function deleteContact(id: string): Promise<SavedContactRecord[]> {
  const db = await openDatabase();
  await migrateLegacyContactsIfNeeded(db);

  memoryFallback.delete(id);
  if (db) {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    await idbRequestToPromise(store.delete(id));
  }

  return getAllContacts();
}

export async function exportContactsBackup(): Promise<string> {
  const contacts = await getAllContacts();
  return JSON.stringify(
    {
      app: 'AssistiveVision',
      version: 1,
      exportedAt: new Date().toISOString(),
      contacts,
    },
    null,
    2,
  );
}

export async function importContactsBackup(
  jsonString: string,
): Promise<SavedContactRecord[]> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('Invalid backup JSON file.');
  }

  const rawList: unknown = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object'
      ? (parsed as { contacts?: unknown }).contacts
      : null;

  if (!Array.isArray(rawList)) {
    throw new Error('Backup file does not contain a valid contacts list.');
  }

  const validRecords = rawList
    .map(normalizeContactRecord)
    .filter((item): item is SavedContactRecord => item !== null);

  if (validRecords.length === 0 && rawList.length > 0) {
    throw new Error('No valid consented contact records found in backup.');
  }

  const db = await openDatabase();
  await migrateLegacyContactsIfNeeded(db);

  for (const record of validRecords) {
    await putRecord(db, record);
  }

  return getAllContacts();
}
