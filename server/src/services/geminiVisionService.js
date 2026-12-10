/**
 * @file geminiVisionService.js
 * @desc Verifies student sustainability challenge photo proofs using Google Gemini Vision.
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-3.5-flash';
const REQUEST_TIMEOUT_MS = 25000;

/**
 * Parse a data:image/...;base64,... URL into { mimeType, data }
 */
export function parseBase64DataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;

  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const data = match[2].replace(/\s+/g, '');

  // Cap raw base64 length (~4.5MB decoded)
  if (data.length > 6_000_000) {
    return null;
  }

  return { mimeType, data };
}

/**
 * Verify whether an uploaded photo shows genuine evidence of a sustainability challenge
 * @returns {Promise<{ verified: boolean, unavailable?: boolean, reason: string }>}
 */
export async function verifyChallengePhoto({
  imageBase64,
  challengeTitle,
  challengeDescription,
  challengeCategory,
  proofNote = '',
}) {
  const parsed = parseBase64DataUrl(imageBase64);
  if (!parsed) {
    return {
      verified: false,
      reason: 'Invalid image format. Please upload a valid JPG, PNG, or WEBP photo under 4 MB.',
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return {
      verified: false,
      unavailable: true,
      reason: 'AI photo verification service is currently unconfigured; submission queued for review.',
    };
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const prompt = `You are a fair, practical campus sustainability verifier for EcoPulse.
A student is submitting a photo as proof for completing this daily eco-challenge:
- Title: ${challengeTitle}
- Category: ${challengeCategory}
- Description: ${challengeDescription}
${proofNote ? `- Student Note: ${proofNote}` : ''}

Examine the attached photo carefully:
1. Approve (verified: true) if the photo plausibly shows a real-world scene, object, or action related to the challenge or campus sustainability (e.g., reusable bottle/cup/bag, bicycle/walking commute, turned-off switch/unplugged charger, recycling/compost bin, plant/tree, vegetarian meal, or campus eco-effort).
2. Reject (verified: false) if the photo is blank/solid black, blurry/unrecognizable noise, a meme/text-only screenshot, or clearly unrelated to the challenge.

Respond strictly with valid JSON only (no markdown fences):
{"verified": true or false, "reason": "One short, friendly sentence explaining your decision."}`;

  const payload = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: parsed.mimeType,
              data: parsed.data,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 200,
      thinkingConfig: { thinkingBudget: 0 },
    },
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        verified: false,
        unavailable: true,
        reason: 'AI verification is temporarily busy. Your photo has been saved for review.',
      };
    }

    const json = await response.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();

    try {
      const parsedDecision = JSON.parse(cleaned);
      return {
        verified: Boolean(parsedDecision.verified),
        reason:
          typeof parsedDecision.reason === 'string' && parsedDecision.reason.trim()
            ? parsedDecision.reason.trim()
            : parsedDecision.verified
            ? 'Photo verified successfully!'
            : 'Photo does not clearly show the completed sustainability activity.',
      };
    } catch {
      const lower = rawText.toLowerCase();
      if (lower.includes('"verified": true') || lower.includes('"verified":true')) {
        return { verified: true, reason: 'Photo verified by EcoPulse AI.' };
      }
      return {
        verified: false,
        reason: 'Could not confirm the activity in this photo. Please upload a clearer picture.',
      };
    }
  } catch {
    return {
      verified: false,
      unavailable: true,
      reason: 'Verification timed out. Your photo was saved for review.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
