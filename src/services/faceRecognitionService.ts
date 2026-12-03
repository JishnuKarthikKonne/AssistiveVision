import {
  FaceDetector,
  FilesetResolver,
  type Detection,
} from '@mediapipe/tasks-vision';
import { FACE_CONFIG, RADAR_CONFIG, STORAGE_KEYS } from '../config/appConfig';

export type FaceDirection =
  | 'on your left'
  | 'directly ahead'
  | 'on your right';

export interface SavedContact {
  id: string;
  name: string;
  consentGranted: true;
  descriptor: number[];
  createdAt: number;
}

export interface RecognizedFaceResult {
  name: string;
  direction: FaceDirection;
  confidence: number;
}

const PATCH_GRID = 4; // 4x4 grid * 4 channels (gray + R, G, B) = 64-D descriptor
const DESCRIPTOR_DIM = PATCH_GRID * PATCH_GRID * 4;

function classifyFaceDirection(centerX: number): FaceDirection {
  if (centerX < 0.34) {
    return 'on your left';
  }
  if (centerX > 0.66) {
    return 'on your right';
  }
  return 'directly ahead';
}

function zNormalize(values: number[]): number[] {
  const n = values.length;
  if (n === 0) return [];
  let sum = 0;
  for (let i = 0; i < n; i += 1) {
    sum += values[i];
  }
  const mean = sum / n;
  let sqSum = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = values[i] - mean;
    sqSum += diff * diff;
  }
  const std = Math.sqrt(sqSum / n) || 1;
  return values.map((v) => (v - mean) / std);
}

function l2Normalize(vec: number[]): number[] {
  let normSq = 0;
  for (let i = 0; i < vec.length; i += 1) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq) || 1;
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export function getSavedContacts(): SavedContact[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.savedContacts);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedContact =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SavedContact).id === 'string' &&
        typeof (item as SavedContact).name === 'string' &&
        (item as SavedContact).consentGranted === true &&
        Array.isArray((item as SavedContact).descriptor) &&
        (item as SavedContact).descriptor.length === DESCRIPTOR_DIM,
    );
  } catch {
    return [];
  }
}

function persistContacts(contacts: SavedContact[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.savedContacts, JSON.stringify(contacts));
  } catch {
    throw new Error('Unable to save contact to local storage.');
  }
}

export function deleteContact(id: string): SavedContact[] {
  const remaining = getSavedContacts().filter((c) => c.id !== id);
  persistContacts(remaining);
  return remaining;
}

class FaceRecognitionService {
  private detector: FaceDetector | null = null;
  private initPromise: Promise<FaceDetector> | null = null;
  private patchCanvas: HTMLCanvasElement | null = null;
  private lastVideoTimeMs = -1;

  public async initialize(): Promise<FaceDetector> {
    if (this.detector) {
      return this.detector;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(
        RADAR_CONFIG.wasmPath,
      );

      try {
        const gpuDetector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: FACE_CONFIG.modelPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          minDetectionConfidence: FACE_CONFIG.minDetectionConfidence,
        });
        this.detector = gpuDetector;
        return gpuDetector;
      } catch {
        const cpuDetector = await FaceDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: FACE_CONFIG.modelPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          minDetectionConfidence: FACE_CONFIG.minDetectionConfidence,
        });
        this.detector = cpuDetector;
        return cpuDetector;
      }
    })();

    try {
      return await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  private getPatchCanvas(): HTMLCanvasElement {
    if (!this.patchCanvas) {
      const canvas = document.createElement('canvas');
      canvas.width = PATCH_GRID;
      canvas.height = PATCH_GRID;
      this.patchCanvas = canvas;
    }
    return this.patchCanvas;
  }

  private extractDescriptor(
    video: HTMLVideoElement,
    detection: Detection,
  ): number[] | null {
    const box = detection.boundingBox;
    if (!box || box.width <= 4 || box.height <= 4) {
      return null;
    }

    const canvas = this.getPatchCanvas();
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return null;
    }

    // Trim outer 8% margin to focus on internal facial geometry and reduce background noise.
    const sx = Math.max(0, box.originX + box.width * 0.08);
    const sy = Math.max(0, box.originY + box.height * 0.08);
    const sw = Math.min(video.videoWidth - sx, box.width * 0.84);
    const sh = Math.min(video.videoHeight - sy, box.height * 0.84);
    if (sw <= 2 || sh <= 2) {
      return null;
    }

    ctx.clearRect(0, 0, PATCH_GRID, PATCH_GRID);
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, PATCH_GRID, PATCH_GRID);
    const pixels = ctx.getImageData(0, 0, PATCH_GRID, PATCH_GRID).data;

    const grayChannel: number[] = [];
    const rChroma: number[] = [];
    const gChroma: number[] = [];
    const bChroma: number[] = [];

    const cellCount = PATCH_GRID * PATCH_GRID;
    for (let i = 0; i < cellCount; i += 1) {
      const idx = i * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const rgbSum = r + g + b + 1e-3;

      grayChannel.push(gray);
      rChroma.push(r / rgbSum);
      gChroma.push(g / rgbSum);
      bChroma.push(b / rgbSum);
    }

    const combined = [
      ...zNormalize(grayChannel),
      ...zNormalize(rChroma),
      ...zNormalize(gChroma),
      ...zNormalize(bChroma),
    ];

    return l2Normalize(combined);
  }

  private detectVideoFaces(video: HTMLVideoElement): Detection[] {
    if (
      !this.detector ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return [];
    }

    const nowMs = performance.now();
    const timestampMs =
      nowMs <= this.lastVideoTimeMs ? this.lastVideoTimeMs + 1 : nowMs;
    this.lastVideoTimeMs = timestampMs;

    const result = this.detector.detectForVideo(video, timestampMs);
    return result.detections ?? [];
  }

  public async enrollContact(
    videoElement: HTMLVideoElement | null,
    name: string,
  ): Promise<SavedContact> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Enter the person’s name before capturing.');
    }

    if (
      !videoElement ||
      videoElement.readyState < 2 ||
      videoElement.videoWidth === 0
    ) {
      throw new Error(
        'Camera preview is not ready. Ensure camera access is granted.',
      );
    }

    await this.initialize();
    const detections = this.detectVideoFaces(videoElement);

    if (detections.length === 0) {
      throw new Error(
        'No clear face detected. Position one face clearly in front of the camera.',
      );
    }

    if (detections.length > 1) {
      throw new Error(
        'Multiple faces detected. Ensure only one person is in frame to enroll.',
      );
    }

    const descriptor = this.extractDescriptor(videoElement, detections[0]);
    if (!descriptor) {
      throw new Error('Could not capture facial features. Try moving closer.');
    }

    const existing = getSavedContacts();
    const contact: SavedContact = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `contact-${Date.now()}`,
      name: trimmedName,
      consentGranted: true,
      descriptor,
      createdAt: Date.now(),
    };

    persistContacts([contact, ...existing]);
    return contact;
  }

  public async recognizeFaces(
    videoElement: HTMLVideoElement | null,
  ): Promise<RecognizedFaceResult | null> {
    if (
      !videoElement ||
      videoElement.readyState < 2 ||
      videoElement.videoWidth === 0
    ) {
      return null;
    }

    const contacts = getSavedContacts().filter((c) => c.consentGranted);
    if (contacts.length === 0) {
      return null;
    }

    await this.initialize();
    const detections = this.detectVideoFaces(videoElement);
    if (detections.length === 0) {
      return null;
    }

    let bestMatch: RecognizedFaceResult | null = null;

    for (const det of detections) {
      if (!det.boundingBox) continue;
      const descriptor = this.extractDescriptor(videoElement, det);
      if (!descriptor) continue;

      const centerX = Math.max(
        0,
        Math.min(
          1,
          (det.boundingBox.originX + det.boundingBox.width / 2) /
            videoElement.videoWidth,
        ),
      );
      const direction = classifyFaceDirection(centerX);

      for (const contact of contacts) {
        const similarity = cosineSimilarity(descriptor, contact.descriptor);
        if (
          similarity >= FACE_CONFIG.cosineThreshold &&
          (!bestMatch || similarity > bestMatch.confidence)
        ) {
          bestMatch = {
            name: contact.name,
            direction,
            confidence: similarity,
          };
        }
      }
    }

    return bestMatch;
  }

  public dispose(): void {
    if (this.detector) {
      try {
        this.detector.close();
      } catch {
        // Ignore close errors.
      }
      this.detector = null;
    }
    this.initPromise = null;
    this.lastVideoTimeMs = -1;
  }
}

export const faceRecognitionService = new FaceRecognitionService();

export async function enrollContact(
  videoElement: HTMLVideoElement | null,
  name: string,
): Promise<SavedContact> {
  return faceRecognitionService.enrollContact(videoElement, name);
}

export async function recognizeFaces(
  videoElement: HTMLVideoElement | null,
): Promise<RecognizedFaceResult | null> {
  return faceRecognitionService.recognizeFaces(videoElement);
}
