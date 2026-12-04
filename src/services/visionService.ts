import {
  GoogleGenAI,
  type ContentListUnion,
  type GenerateContentConfig,
  type Part,
} from '@google/genai';
import {
  GEMINI_FAST_FALLBACK_MODELS,
  GEMINI_FAST_MODEL,
  GEMINI_PRECISION_FALLBACK_MODELS,
  GEMINI_PRECISION_MODEL,
  getLanguageMeta,
  STORAGE_KEYS,
  VISION_TIMEOUT_MS,
  type LanguageCode,
} from '../config/appConfig';
import type { GpsCoordinates } from './emergencyService';
import { getAllContacts } from './contactDbService';

const PRECISION_CHAIN: readonly string[] = [
  GEMINI_PRECISION_MODEL,
  ...GEMINI_PRECISION_FALLBACK_MODELS,
];

const FAST_CHAIN: readonly string[] = [
  GEMINI_FAST_MODEL,
  ...GEMINI_FAST_FALLBACK_MODELS,
];

export interface VisualConversationTurn {
  role: 'user' | 'model';
  text: string;
}

export interface VisualMemoryContext {
  previousImage?: string;
  history?: VisualConversationTurn[];
}

export interface ApiKeyTestResult {
  ok: boolean;
  model?: string;
  error?: string;
}

export function resolveApiKey(): string {
  try {
    const stored = localStorage
      .getItem(STORAGE_KEYS.geminiApiKey)
      ?.replace(/[\r\n]+/g, '')
      .trim();
    if (stored) {
      return stored;
    }
  } catch {
    // Ignore localStorage access errors.
  }

  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)
    ?.replace(/[\r\n]+/g, '')
    .trim();
  return envKey || '';
}

export function saveApiKey(key: string): string {
  const trimmed = key.replace(/[\r\n]+/g, '').trim();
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

function stripBase64DataPrefix(base64Image: string): string {
  const cleanBase64 = base64Image
    .replace(/^data:image\/\w+;base64,/, '')
    .trim();
  if (cleanBase64.length < 200) {
    throw new Error('Camera frame not ready, please try again');
  }
  return cleanBase64;
}

function tryStripBase64(base64Image: string | null | undefined): string | null {
  if (!base64Image) return null;
  const clean = base64Image.replace(/^data:image\/\w+;base64,/, '').trim();
  return clean.length >= 200 ? clean : null;
}

function logRawGenAiError(model: string, err: unknown): void {
  const rawBody =
    err instanceof Error
      ? {
          name: err.name,
          message: err.message,
          stack: err.stack,
          cause: (err as Error & { cause?: unknown }).cause,
        }
      : err;
  console.error(
    `[visionService] Gemini request failed on model "${model}":`,
    rawBody,
  );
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
  if (msg.includes('api key not valid') || msg.includes('api_key_invalid')) {
    return false;
  }
  return (
    msg.includes('404') ||
    msg.includes('not found') ||
    msg.includes('400') ||
    msg.includes('invalid argument') ||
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
  modelChain: readonly string[],
  contents: ContentListUnion,
  options?: {
    systemInstruction?: string;
    temperature?: number;
    maxOutputTokens?: number;
  },
): Promise<{ text: string; model: string }> {
  const cleanKey = apiKey.replace(/[\r\n]+/g, '').trim();
  const ai = new GoogleGenAI({ apiKey: cleanKey });
  let lastError: unknown = null;

  for (let i = 0; i < modelChain.length; i += 1) {
    const model = modelChain[i];
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, VISION_TIMEOUT_MS);

    try {
      const config: GenerateContentConfig = {
        abortSignal: controller.signal,
      };
      if (options?.systemInstruction) {
        config.systemInstruction = options.systemInstruction;
      }
      if (typeof options?.temperature === 'number') {
        config.temperature = options.temperature;
      }
      if (typeof options?.maxOutputTokens === 'number') {
        config.maxOutputTokens = options.maxOutputTokens;
      }

      const response = await ai.models.generateContent({
        model,
        contents,
        config,
      });

      const text = response.text?.trim() ?? '';
      if (!text) {
        throw new Error(`Model ${model} returned an empty response.`);
      }

      return { text, model };
    } catch (err) {
      logRawGenAiError(model, err);
      lastError = err;
      const hasNextModel = i < modelChain.length - 1;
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
  const trimmed = apiKey.replace(/[\r\n]+/g, '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a Google Gemini API key.' };
  }

  const ai = new GoogleGenAI({ apiKey: trimmed });
  let lastError: unknown = null;

  for (let i = 0; i < FAST_CHAIN.length; i += 1) {
    const model = FAST_CHAIN[i];
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, VISION_TIMEOUT_MS);

    try {
      const response = await ai.models.generateContent({
        model,
        contents: 'Reply with OK',
        config: {
          abortSignal: controller.signal,
        },
      });
      const text = response.text?.trim() ?? '';
      if (!text) {
        throw new Error(`Model ${model} returned an empty response.`);
      }
      return { ok: true, model };
    } catch (err) {
      logRawGenAiError(model, err);
      lastError = err;
      const hasNextModel = i < FAST_CHAIN.length - 1;
      if (!hasNextModel || !isFallbackEligibleError(err)) {
        return { ok: false, error: formatErrorMessage(err) };
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  return { ok: false, error: formatErrorMessage(lastError) };
}

function buildImageContents(
  base64Image: string,
  promptText: string,
): ContentListUnion {
  const cleanBase64 = stripBase64DataPrefix(base64Image);
  return [
    { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } },
    promptText,
  ];
}

function getTargetLanguageInstruction(languageCode: string): {
  targetLang: string;
  scriptRule: string;
} {
  const meta = getLanguageMeta(languageCode as LanguageCode);
  if (meta.code === 'en-US') {
    return {
      targetLang: 'English',
      scriptRule: 'Respond strictly in clear, natural English.',
    };
  }
  return {
    targetLang: `${meta.name} (${meta.nativeName})`,
    scriptRule: `Respond STRICTLY in pure ${meta.name} (${meta.nativeName}) native script. Do NOT include English filler words or Romanized transliteration.`,
  };
}

export async function readTextAndCurrency(
  base64Image: string,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are an assistive vision reader for a blind or low-vision user.`,
    scriptRule,
    `Do NOT use filler openings like "The image shows", "I see", "Here is", or "In this photo". Start directly with the answer.`,
    `SPEECH-FRIENDLY NUMBERS & CURRENCY: Write ALL numbers, prices, dosages, and currency amounts in natural spoken words in ${targetLang} native script (for example, write "Five hundred rupee note" or native script words instead of symbols like "₹500" or digits) so text-to-speech pronounces every amount clearly.`,
    `CURRENCY COUNTER PRIORITY: If one or more banknotes or coins are visible (especially Indian Rupee notes ten, twenty, fifty, one hundred, two hundred, five hundred, or foreign currency), state each visible denomination and the exact total value immediately in words. If any banknote is partially cut off or too blurry to verify its denomination safely, warn immediately: "Note partially out of frame, move camera slightly back" (translated naturally into ${targetLang}).`,
    `MEDICINE, PRODUCT & DOCUMENT READER: If printed or handwritten text, medicine strips/boxes, expiry dates, prices, labels, or signage are visible, read the critical information clearly in natural reading order. Highlight medicine names, dosage, and expiry dates when present.`,
    `If no readable text or currency is visible, respond with the exact equivalent in ${targetLang} of: "No clear text or currency detected. Hold steady and try again."`,
  ].join('\n');

  const promptText = `Read all visible currency denominations (with total) or critical text, medicine details, and expiry dates in ${targetLang}.`;

  const { text } = await generateWithFallback(
    apiKey,
    PRECISION_CHAIN,
    buildImageContents(base64Image, promptText),
    {
      systemInstruction: systemPrompt,
      temperature: 0.2,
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

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are a spatial orientation assistant for a blind user standing behind the camera.`,
    scriptRule,
    `Respond in 2 to 3 crisp, natural spoken sentences. Write numbers in spoken words.`,
    `Do NOT use filler openings like "The image shows" or "I see".`,
    `Start immediately with path clearance directly ahead, then describe key obstacles, doorways, stairs, curbs, people, and objects organized by left, center, and right.`,
  ].join('\n');

  const promptText = `Describe the surroundings and path clearance from the user's point of view in ${targetLang}.`;

  const { text } = await generateWithFallback(
    apiKey,
    FAST_CHAIN,
    buildImageContents(base64Image, promptText),
    {
      systemInstruction: systemPrompt,
      temperature: 0.2,
    },
  );

  return text;
}

export async function checkMedicineAndExpiry(
  base64Image: string,
  languageCode: string,
  todayDate = '2026-12-03',
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are a medical packaging and expiry-date verification assistant for a blind user.`,
    scriptRule,
    `Today's date is ${todayDate}.`,
    `Do NOT use filler openings. Write all numbers, dosages, and dates in natural spoken words in ${targetLang} native script so TTS reads them clearly.`,
    `Extract the medicine name, strength/dosage, brief usage instructions if visible, and printed expiry (EXP) or manufacturing (MFG) date.`,
    `Compare the expiry date against ${todayDate}: if expired, start IMMEDIATELY with an urgent warning. If the expiry date is blurry, cut off, or unreadable, warn clearly to rotate or move the medicine strip slightly back.`,
  ].join('\n');

  const promptText = `Check medicine name, dosage, usage, and verify whether this product is expired compared to ${todayDate} in ${targetLang}.`;

  const { text } = await generateWithFallback(
    apiKey,
    PRECISION_CHAIN,
    buildImageContents(base64Image, promptText),
    {
      systemInstruction: systemPrompt,
      temperature: 0.2,
    },
  );

  return text;
}

export async function identifyColorAndOutfit(
  base64Image: string,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are a color, fabric pattern, and outfit assistant for a blind or low-vision user.`,
    scriptRule,
    `Do NOT use filler openings. Respond in 2 crisp spoken sentences.`,
    `Identify the exact primary and secondary colors, patterns (solid, striped, checked, floral, printed), garment type if visible, and mention any visible stains, wrinkles, or color mismatches.`,
  ].join('\n');

  const promptText = `Identify the primary and secondary colors, pattern, and visible stains or wrinkles in ${targetLang}.`;

  const { text } = await generateWithFallback(
    apiKey,
    FAST_CHAIN,
    buildImageContents(base64Image, promptText),
    {
      systemInstruction: systemPrompt,
      temperature: 0.2,
    },
  );

  return text;
}

export async function summarizeBillReceipt(
  base64Image: string,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are a bill and receipt reader for a blind or low-vision user.`,
    scriptRule,
    `Do NOT use filler openings. Write ALL prices, quantities, taxes, and final totals in spoken words in ${targetLang} native script instead of currency symbols or raw digits.`,
    `State the store or merchant name, key purchased items with prices, tax/GST if shown, and the final payable total clearly.`,
    `If the total or bill text is cut off or unreadable, warn clearly which part needs to be centered.`,
  ].join('\n');

  const promptText = `Summarize this bill or receipt (store name, key items, tax, and final payable total in spoken words) in ${targetLang}.`;

  const { text } = await generateWithFallback(
    apiKey,
    PRECISION_CHAIN,
    buildImageContents(base64Image, promptText),
    {
      systemInstruction: systemPrompt,
      temperature: 0.2,
    },
  );

  return text;
}

export async function describeLocationWithGps(
  base64Image: string | null,
  coords: GpsCoordinates,
  languageCode: string,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);
  const lat = coords.latitude.toFixed(5);
  const lng = coords.longitude.toFixed(5);

  const systemPrompt = [
    `You are a spatial location and orientation guide for a blind user.`,
    scriptRule,
    `Do NOT use filler openings. Respond in 2 to 3 crisp spoken sentences.`,
    `Combine visual clues from the camera (street signs, shop boards, indoor/outdoor landmarks, doorways, crossings) with the user's live GPS coordinates (${lat}, ${lng}) to explain where they appear to be and what is immediately around them. Mention numbers in spoken words.`,
  ].join('\n');

  const promptText = `Describe my immediate surroundings and location context using GPS latitude ${lat}, longitude ${lng} in ${targetLang}.`;

  const cleanFresh = tryStripBase64(base64Image);
  const contents: ContentListUnion = cleanFresh
    ? [
        { inlineData: { mimeType: 'image/jpeg', data: cleanFresh } },
        promptText,
      ]
    : promptText;

  const { text } = await generateWithFallback(apiKey, FAST_CHAIN, contents, {
    systemInstruction: systemPrompt,
    temperature: 0.2,
  });

  return text;
}

export async function answerVisualQuestion(
  base64Image: string,
  question: string,
  languageCode: string,
  memory?: VisualMemoryContext,
): Promise<string> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are an assistive vision Q&A companion for a blind or low-vision user.`,
    scriptRule,
    `Respond in 1 to 2 direct, factual sentences. Write numbers and currency amounts in spoken words in ${targetLang} native script instead of symbols like "₹500" for clear text-to-speech.`,
    `Do NOT use filler openings like "The image shows" or "Based on the photo".`,
    `When a prior scanned image and recent Q&A history are provided, use them if the user lowered the item and is asking a follow-up question; otherwise prioritize the fresh live camera frame.`,
    `If the requested detail (like an expiry date, label, or denomination) is unreadable or out of frame, state that clearly and suggest how to adjust the camera.`,
  ].join('\n');

  const cleanFresh = stripBase64DataPrefix(base64Image);
  const cleanPrevious = tryStripBase64(memory?.previousImage);
  const recentHistory = (memory?.history ?? []).slice(-4);

  const historyText =
    recentHistory.length > 0
      ? `Recent visual Q&A context:\n${recentHistory
          .map(
            (turn) =>
              `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text}`,
          )
          .join('\n')}\n\n`
      : '';

  const parts: Part[] = [];
  if (cleanPrevious) {
    parts.push({
      text: 'Earlier scanned reference image (within the last 90 seconds):',
    });
    parts.push({
      inlineData: { mimeType: 'image/jpeg', data: cleanPrevious },
    });
    parts.push({
      text: 'Fresh live camera frame:',
    });
  }
  parts.push({
    inlineData: { mimeType: 'image/jpeg', data: cleanFresh },
  });
  parts.push({
    text: `${historyText}User question: "${question}". Answer directly in ${targetLang}.`,
  });

  const { text } = await generateWithFallback(apiKey, FAST_CHAIN, parts, {
    systemInstruction: systemPrompt,
    temperature: 0.2,
  });

  return text;
}

export async function identifyPersonWithGemini(
  liveFrameBase64: string,
  languageCode: string,
): Promise<string | null> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new Error('NO_API_KEY');
  }

  const allContacts = await getAllContacts();
  const referenceContacts = allContacts
    .filter(
      (c) =>
        c.consentGranted &&
        (c.samples.some((s) => tryStripBase64(s.photoBase64) !== null) ||
          tryStripBase64(c.photoBase64) !== null),
    )
    .slice(0, 6);

  if (referenceContacts.length === 0) {
    return null;
  }

  const cleanLive = stripBase64DataPrefix(liveFrameBase64);
  const { targetLang, scriptRule } = getTargetLanguageInstruction(languageCode);

  const systemPrompt = [
    `You are an assistive face recognition assistant helping a blind user identify saved family or friends.`,
    scriptRule,
    `Respond in 1 crisp natural spoken sentence without filler openings like "Based on the images" or "The photo shows".`,
    `Compare the person(s) in the Live camera frame against each labeled Reference photo carefully (matching facial structure, glasses, hair, or distinctive features across angles).`,
    `If one or more saved contacts match a person visible in the Live frame, state their name, relationship if provided, and position in frame (left, center, or right).`,
    `If no person in the Live frame confidently matches any saved Reference photo, clearly state in ${targetLang} that none of the saved contacts appear in front of the user.`,
  ].join('\n');

  const parts: Part[] = [
    { text: 'Live camera frame:' },
    { inlineData: { mimeType: 'image/jpeg', data: cleanLive } },
  ];

  referenceContacts.forEach((contact, idx) => {
    const relLabel = contact.relationship ? ` (${contact.relationship})` : '';
    const refSamples =
      contact.samples.length > 0
        ? contact.samples
        : [
            {
              photoBase64: contact.photoBase64,
              descriptor: contact.descriptor,
              angleLabel: 'Front',
            },
          ];
    refSamples.slice(0, 3).forEach((sample) => {
      const cleanRef = tryStripBase64(sample.photoBase64);
      if (!cleanRef) return;
      parts.push({
        text: `Reference ${idx + 1}: ${contact.name}${relLabel} [${sample.angleLabel}]`,
      });
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: cleanRef } });
    });
  });

  parts.push({
    text: `Identify whether any labeled Reference person is visible in the Live camera frame and state their left/center/right position in ${targetLang}.`,
  });

  const { text } = await generateWithFallback(apiKey, PRECISION_CHAIN, parts, {
    systemInstruction: systemPrompt,
    temperature: 0.2,
  });

  return text;
}

export type TerrainHazardToken =
  | 'STAIRS_UP'
  | 'STAIRS_DOWN'
  | 'CURB_DROP'
  | 'CLEAR';

export async function checkWalkingHazards(
  frameBase64: string,
): Promise<TerrainHazardToken> {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    return 'CLEAR';
  }

  try {
    const { text } = await generateWithFallback(
      apiKey,
      [GEMINI_FAST_MODEL],
      buildImageContents(
        frameBase64,
        'Inspect the walking path ahead. Reply ONLY with one token: STAIRS_UP, STAIRS_DOWN, CURB_DROP, or CLEAR.',
      ),
      {
        temperature: 0.1,
        maxOutputTokens: 12,
      },
    );

    const token = text.toUpperCase().trim();
    if (token.includes('STAIRS_UP')) return 'STAIRS_UP';
    if (token.includes('STAIRS_DOWN')) return 'STAIRS_DOWN';
    if (token.includes('CURB_DROP')) return 'CURB_DROP';
    return 'CLEAR';
  } catch {
    return 'CLEAR';
  }
}
