import {
  FaceDetector,
  FilesetResolver,
  type Detection,
} from '@mediapipe/tasks-vision';
import { FACE_CONFIG, RADAR_CONFIG } from '../config/appConfig';
import {
  deleteContact as deleteDbContact,
  exportContactsBackup,
  getAllContacts,
  importContactsBackup,
  saveContact,
  type SavedContactRecord,
} from './contactDbService';

export type FaceDirection =
  | 'on your left'
  | 'directly ahead'
  | 'on your right';

export type SavedContact = SavedContactRecord;

export interface RecognizedFaceResult {
  name: string;
  relationship: string;
  direction: FaceDirection;
  confidence: number;
}

export { deleteDbContact as deleteContact, exportContactsBackup, getAllContacts, importContactsBackup };

const PATCH_GRID = 4; // 4x4 grid * 4 channels (gray + R, G, B) = 64-D descriptor
const DESCRIPTOR_DIM = PATCH_GRID * PATCH_GRID * 4;
const PHOTO_MAX_DIM = 320;
const PHOTO_JPEG_QUALITY = 0.85;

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

function renderThumbnailJpeg(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
): string {
  const largest = Math.max(srcWidth, srcHeight, 1);
  const scale = largest > PHOTO_MAX_DIM ? PHOTO_MAX_DIM / largest : 1;
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable for contact photo capture.');
  }

  ctx.drawImage(source, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', PHOTO_JPEG_QUALITY);
  if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
    throw new Error('Failed to encode contact portrait JPEG.');
  }
  return dataUrl;
}

function makeContactId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `contact-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

class FaceRecognitionService {
  private videoDetector: FaceDetector | null = null;
  private videoInitPromise: Promise<FaceDetector> | null = null;
  private imageDetector: FaceDetector | null = null;
  private imageInitPromise: Promise<FaceDetector> | null = null;
  private patchCanvas: HTMLCanvasElement | null = null;
  private lastVideoTimeMs = -1;

  public async initialize(): Promise<FaceDetector> {
    if (this.videoDetector) {
      return this.videoDetector;
    }

    if (this.videoInitPromise) {
      return this.videoInitPromise;
    }

    this.videoInitPromise = this.createDetector('VIDEO').then((detector) => {
      this.videoDetector = detector;
      return detector;
    });

    try {
      return await this.videoInitPromise;
    } catch (err) {
      this.videoInitPromise = null;
      throw err;
    }
  }

  private async initializeImageDetector(): Promise<FaceDetector> {
    if (this.imageDetector) {
      return this.imageDetector;
    }

    if (this.imageInitPromise) {
      return this.imageInitPromise;
    }

    this.imageInitPromise = this.createDetector('IMAGE').then((detector) => {
      this.imageDetector = detector;
      return detector;
    });

    try {
      return await this.imageInitPromise;
    } catch (err) {
      this.imageInitPromise = null;
      throw err;
    }
  }

  private async createDetector(
    runningMode: 'VIDEO' | 'IMAGE',
  ): Promise<FaceDetector> {
    const vision = await FilesetResolver.forVisionTasks(RADAR_CONFIG.wasmPath);

    try {
      return await FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: FACE_CONFIG.modelPath,
          delegate: 'GPU',
        },
        runningMode,
        minDetectionConfidence: FACE_CONFIG.minDetectionConfidence,
      });
    } catch {
      return FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: FACE_CONFIG.modelPath,
          delegate: 'CPU',
        },
        runningMode,
        minDetectionConfidence: FACE_CONFIG.minDetectionConfidence,
      });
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

  private extractDescriptorFromBox(
    source: CanvasImageSource,
    srcWidth: number,
    srcHeight: number,
    box: { originX: number; originY: number; width: number; height: number },
  ): number[] | null {
    if (box.width <= 4 || box.height <= 4) {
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
    const sw = Math.min(srcWidth - sx, box.width * 0.84);
    const sh = Math.min(srcHeight - sy, box.height * 0.84);
    if (sw <= 2 || sh <= 2) {
      return null;
    }

    ctx.clearRect(0, 0, PATCH_GRID, PATCH_GRID);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, PATCH_GRID, PATCH_GRID);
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

  private detectVideoFaces(
    source: HTMLVideoElement | HTMLCanvasElement,
  ): Detection[] {
    if (!this.videoDetector) {
      return [];
    }

    if (source instanceof HTMLVideoElement) {
      if (
        source.readyState < 2 ||
        source.videoWidth === 0 ||
        source.videoHeight === 0
      ) {
        return [];
      }
    } else if (source.width === 0 || source.height === 0) {
      return [];
    }

    const nowMs = performance.now();
    const timestampMs =
      nowMs <= this.lastVideoTimeMs ? this.lastVideoTimeMs + 1 : nowMs;
    this.lastVideoTimeMs = timestampMs;

    const result = this.videoDetector.detectForVideo(source, timestampMs);
    return result.detections ?? [];
  }

  public async enrollContact(
    videoElement: HTMLVideoElement | null,
    name: string,
    relationship = '',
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

    const box = detections[0].boundingBox;
    const descriptor = box
      ? this.extractDescriptorFromBox(
          videoElement,
          videoElement.videoWidth,
          videoElement.videoHeight,
          box,
        )
      : null;

    if (!descriptor) {
      throw new Error('Could not capture facial features. Try moving closer.');
    }

    const photoBase64 = renderThumbnailJpeg(
      videoElement,
      videoElement.videoWidth,
      videoElement.videoHeight,
    );

    const contact: SavedContact = {
      id: makeContactId(),
      name: trimmedName,
      relationship: relationship.trim(),
      photoBase64,
      consentGranted: true,
      descriptor,
      createdAt: Date.now(),
    };

    return saveContact(contact);
  }

  public async enrollContactFromGallery(
    file: File,
    name: string,
    relationship = '',
  ): Promise<SavedContact> {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Enter the person’s name before saving.');
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not load selected image.'));
        el.src = objectUrl;
      });

      const srcW = Math.max(img.naturalWidth, 1);
      const srcH = Math.max(img.naturalHeight, 1);
      const scale = Math.max(srcW, srcH) > PHOTO_MAX_DIM ? PHOTO_MAX_DIM / Math.max(srcW, srcH) : 1;
      const width = Math.max(1, Math.round(srcW * scale));
      const height = Math.max(1, Math.round(srcH * scale));

      const portraitCanvas = document.createElement('canvas');
      portraitCanvas.width = width;
      portraitCanvas.height = height;
      const ctx = portraitCanvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas unavailable.');
      }
      ctx.drawImage(img, 0, 0, width, height);
      const photoBase64 = portraitCanvas.toDataURL(
        'image/jpeg',
        PHOTO_JPEG_QUALITY,
      );

      let detections: Detection[] = [];
      try {
        const detector = await this.initializeImageDetector();
        detections = detector.detect(portraitCanvas).detections ?? [];
      } catch {
        // Continue with centered crop descriptor fallback if detector fails offline.
        detections = [];
      }

      if (detections.length > 1) {
        throw new Error(
          'Multiple faces detected. Ensure only one person is in the photo.',
        );
      }

      const detectedBox = detections[0]?.boundingBox ?? {
        originX: width * 0.2,
        originY: height * 0.12,
        width: width * 0.6,
        height: height * 0.7,
      };

      const descriptor =
        this.extractDescriptorFromBox(
          portraitCanvas,
          width,
          height,
          detectedBox,
        ) ?? [];

      const contact: SavedContact = {
        id: makeContactId(),
        name: trimmedName,
        relationship: relationship.trim(),
        photoBase64,
        consentGranted: true,
        descriptor,
        createdAt: Date.now(),
      };

      return saveContact(contact);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  public async recognizeFaces(
    source: HTMLVideoElement | HTMLCanvasElement | null,
  ): Promise<RecognizedFaceResult | null> {
    if (!source) {
      return null;
    }

    const srcWidth =
      source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const srcHeight =
      source instanceof HTMLVideoElement ? source.videoHeight : source.height;

    if (source instanceof HTMLVideoElement && source.readyState < 2) {
      return null;
    }
    if (srcWidth <= 0 || srcHeight <= 0) {
      return null;
    }

    const contacts = (await getAllContacts()).filter(
      (c) => c.consentGranted && c.descriptor.length === DESCRIPTOR_DIM,
    );
    if (contacts.length === 0) {
      return null;
    }

    await this.initialize();
    const detections = this.detectVideoFaces(source);
    if (detections.length === 0) {
      return null;
    }

    let bestMatch: RecognizedFaceResult | null = null;

    for (const det of detections) {
      if (!det.boundingBox) continue;
      const descriptor = this.extractDescriptorFromBox(
        source,
        srcWidth,
        srcHeight,
        det.boundingBox,
      );
      if (!descriptor) continue;

      const centerX = Math.max(
        0,
        Math.min(
          1,
          (det.boundingBox.originX + det.boundingBox.width / 2) / srcWidth,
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
            relationship: contact.relationship,
            direction,
            confidence: similarity,
          };
        }
      }
    }

    return bestMatch;
  }

  public dispose(): void {
    if (this.videoDetector) {
      try {
        this.videoDetector.close();
      } catch {
        // Ignore close errors.
      }
      this.videoDetector = null;
    }
    if (this.imageDetector) {
      try {
        this.imageDetector.close();
      } catch {
        // Ignore close errors.
      }
      this.imageDetector = null;
    }
    this.videoInitPromise = null;
    this.imageInitPromise = null;
    this.lastVideoTimeMs = -1;
  }
}

export const faceRecognitionService = new FaceRecognitionService();

export async function enrollContact(
  videoElement: HTMLVideoElement | null,
  name: string,
  relationship = '',
): Promise<SavedContact> {
  return faceRecognitionService.enrollContact(videoElement, name, relationship);
}

export async function enrollContactFromGallery(
  file: File,
  name: string,
  relationship = '',
): Promise<SavedContact> {
  return faceRecognitionService.enrollContactFromGallery(
    file,
    name,
    relationship,
  );
}

export async function recognizeFaces(
  source: HTMLVideoElement | HTMLCanvasElement | null,
): Promise<RecognizedFaceResult | null> {
  return faceRecognitionService.recognizeFaces(source);
}
