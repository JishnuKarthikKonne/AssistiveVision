import { GoogleGenAI, type ContentListUnion } from '@google/genai';
import {
  GEMINI_FALLBACK_MODELS,
  GEMINI_MODEL,
  getLanguageMeta,
  STORAGE_KEYS,
  VISION_TIMEOUT_MS,
  type LanguageCode,
} from '../config/appConfig';

const MODEL_CHAIN: readonly string[] = [
  GEMINI_MODEL,
  ...GEMINI_FALLBACK_MODELS,
];

export interface ApiKeyTestResult {
  ok: boolean;
  model?: string;
  error?: string;
}

export function resolveApiKey(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.geminiApiKey)?.trim();
    if (stored) {
      return stored;
    }
  } catch {
    // Ignore localStorage access errors.
  }

  const envKey = (
    import.meta.env.VITE_GEMINI_API_KEY as string | undefined
  )?.trim();
  return envKey || '';
}

export function saveApiKey(key: string): string {
  const trimmed = key.trim();
  try {
    if (trimmed) {
      localStorage.setItem(STORAGE_KEYS.geminiApiKey, trimmed);
    } else {
      localStorage.removeItem(STORAGE_KEYS.geminiApiKey);
    }
  } catch {
    // Ignore localStorage errors.
  }
  return trimmed;
}

export function clearApiKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.geminiApiKey);
  } catch {
    // Ignore localStorage errors.
  }
}

function extractBase64JpegData(base64Image: string): string {
  const commaIdx = base64Image.indexOf(',');
  return commaIdx >= 0 ? base64Image.slice(commaIdx + 1) : base64Image;
}

function formatErrorMessage(err: unknown): string {
  const raw =
    err instanceof Error
      ? err.name === 'AbortError'
        ? 'Request timed out after 12 seconds. Please try again.'
        : err.message || 'Unknown Gemini API error.'
      : String(err || 'Unknown Gemini API error.');

  const jsonStart = raw.indexOf('{');
  if (jsonStart >= 0) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      const apiMsg = parsed.error?.message?.trim();
      const code = parsed.error?.code;
      if (apiMsg) {
        return code ? `${apiMsg} (HTTP ${code})` : apiMsg;
      }
    } catch {
      // Fall back to raw message if not valid JSON.
    }
  }

  return raw;
}

function isFallbackEligibleError(err: unknown): boolean {
  const msg = formatErrorMessage(err).toLowerCase();
  return (
    msg.includes('404') ||
    msg.includes('not found') ||
    msg.includes('429') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('timeout') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

async function generateWithFallback(
  apiKey: string,
  contents: ContentListUnion,
  options: {
    systemInstruction?: string;
    maxOutputTokens?: number;
    temperature?: number;
  },
): Promise<{ text: string; model: string }> {
  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown = null;

  for (let i = 0; i < MODEL_CHAIN.length; i += 1) {
    const model = MODEL_CHAIN[i];
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, VISION_TIMEOUT_MS);

    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          abortSignal: controller.signal,
          systemInstruction: options.systemInstruction,
          maxOutputTokens: options.maxOutputTokens,
          temperature: options.temperature ?? 0.2,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      const text = response.text?.trim() ?? '';
      if (!text) {
        throw new Error(`Model ${model} returned an empty response.`);
      }

      return { text, model };
    } catch (err) {
      lastError = err;
      const hasNextModel = i < MODEL_CHAIN.length - 1;
      if (!hasNextModel || !isFallbackEligibleError(err)) {
        throw new Error(formatErrorMessage(err));
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  throw new Error(formatErrorMessage(lastError));
}

export async function testApiKey(apiKey: string): Promise<ApiKeyTestResult> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a Google Gemini API key.' };
  }

  try {
    const result = await generateWithFallback(trimmed, 'Reply with OK', {
      maxOutputTokens: 5,
      temperature: 0,
    });
    return { ok: true, model: result.model };
  } catch (err) {
    return { ok: false, error: formatErrorMessage(err) };
  }
}

function buildImageContents(
  base64Image: string,
  prompt: string,
): ContentListUnion {
  const data = extractBase64JpegData(base64Image);
  return [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data,
      },
    },
    prompt,
  ];
}

function getTargetLanguageName(languageCode: string): string {
  return getLanguageMeta(languageCode as LanguageCode).name;
}

export async function readTextAndCurrency(
  base64Image: string,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const targetLang = getTargetLanguageName(languageCode);

  const systemInstruction = [
    `You are an assistive vision reader for a blind or low-vision user.`,
    `Respond STRICTLY in ${targetLang}.`,
    `Do NOT use filler openings like "The image shows", "I see", "Here is", or "In this photo". Start directly with the answer.`,
    `CURRENCY COUNTER PRIORITY: If one or more banknotes or coins are visible (especially Indian Rupee notes ₹10, ₹20, ₹50, ₹100, ₹200, ₹500, or foreign currency), state each visible denomination and the exact total value immediately (for example: "Five hundred rupee note" or "Total six hundred rupees: one five hundred and one hundred rupee note"). If any banknote is partially cut off or too blurry to verify its denomination safely, warn immediately: "Note partially out of frame, move camera slightly back" (translated naturally into ${targetLang}).`,
    `MEDICINE, PRODUCT & DOCUMENT READER: If printed or handwritten text, medicine strips/boxes, expiry dates, prices, labels, or signage are visible, read the critical information clearly in natural reading order. Highlight medicine names, dosage, and expiry dates when present.`,
    `If no readable text or currency is visible, respond with the exact equivalent in ${targetLang} of: "No clear text or currency detected. Hold steady and try again."`,
  ].join('\n');

  const { text } = await generateWithFallback(
    apiKey,
    buildImageContents(
      base64Image,
      `Read all visible currency denominations (with total) or critical text, medicine details, and expiry dates in ${targetLang}.`,
    ),
    {
      systemInstruction,
      maxOutputTokens: 320,
      temperature: 0.1,
    },
  );

  return text;
}

export async function describeScene(
  base64Image: string,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const targetLang = getTargetLanguageName(languageCode);

  const systemInstruction = [
    `You are a spatial orientation assistant for a blind user standing behind the camera.`,
    `Respond STRICTLY in ${targetLang} in 2 to 3 crisp, natural spoken sentences.`,
    `Do NOT use filler openings like "The image shows" or "I see".`,
    `Start immediately with path clearance directly ahead, then describe key obstacles, doorways, stairs, curbs, people, and objects organized by left, center, and right.`,
  ].join('\n');

  const { text } = await generateWithFallback(
    apiKey,
    buildImageContents(
      base64Image,
      `Describe the surroundings and path clearance from the user's point of view in ${targetLang}.`,
    ),
    {
      systemInstruction,
      maxOutputTokens: 220,
      temperature: 0.2,
    },
  );

  return text;
}

export async function answerVisualQuestion(
  base64Image: string,
  question: string,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const targetLang = getTargetLanguageName(languageCode);

  const systemInstruction = [
    `You are an assistive vision Q&A companion for a blind or low-vision user.`,
    `Respond STRICTLY in ${targetLang} in 1 to 2 direct, factual sentences.`,
    `Do NOT use filler openings like "The image shows" or "Based on the photo".`,
    `If the requested detail (like an expiry date, label, or denomination) is unreadable or out of frame, state that clearly and suggest how to adjust the camera.`,
  ].join('\n');

  const { text } = await generateWithFallback(
    apiKey,
    buildImageContents(
      base64Image,
      `User question: "${question}". Answer directly in ${targetLang}.`,
    ),
    {
      systemInstruction,
      maxOutputTokens: 200,
      temperature: 0.2,
    },
  );

  return text;
}
