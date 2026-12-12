import { AppSettings, NativeUpgrade } from '../types';
import { CURATED_PHRASES } from '../data/phrases';

export interface AIRoleplayResult {
  reply: string;
  replyRu: string;
  upgrade: NativeUpgrade;
}

export interface ExtractedPhrase {
  phrase: string;
  meaningRu: string;
  example: string;
  exampleRu?: string;
  insteadOf?: string;
}

function safeJsonParse<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

async function callLLM(settings: AppSettings, systemPrompt: string, userPrompt: string): Promise<string> {
  if (settings.aiProvider === 'gemini' && settings.apiKey.trim()) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      settings.apiKey.trim()
    )}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini API error (${res.status})`);
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  if (settings.aiProvider === 'openai' && settings.apiKey.trim()) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API error (${res.status})`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? '';
  }

  throw new Error('AI provider not configured');
}

export function isAIConfigured(settings: AppSettings): boolean {
  return settings.aiProvider !== 'none' && settings.apiKey.trim().length > 8;
}

export async function generateAIRoleplayTurn(params: {
  settings: AppSettings;
  scenarioPrompt: string;
  history: { role: 'partner' | 'user'; text: string }[];
  userMessage: string;
}): Promise<AIRoleplayResult> {
  const system = `${params.scenarioPrompt}
You are helping a Russian-speaking A2-B1 English learner practice natural conversation without boredom or harsh grammar lecturing.
Respond strictly in valid JSON with this exact schema:
{
  "reply": "Your natural, concise next reply in English (1-2 sentences)",
  "replyRu": "Natural Russian translation of your reply",
  "upgrade": {
    "youSaid": "The user's message (cleaned up slightly if needed)",
    "nativeWay": "One natural, casual way a native speaker would express the user's intent",
    "whyRu": "1 short, encouraging sentence in Russian explaining why this sounds natural"
  }
}`;

  const historyText = params.history
    .map((m) => `${m.role === 'partner' ? 'Partner' : 'Learner'}: ${m.text}`)
    .join('\n');

  const userPrompt = `Conversation so far:\n${historyText}\n\nLearner's latest reply: "${params.userMessage}"\n\nReturn JSON only.`;

  const raw = await callLLM(params.settings, system, userPrompt);
  const parsed = safeJsonParse<AIRoleplayResult>(raw);
  if (!parsed || !parsed.reply) {
    throw new Error('Could not parse AI response');
  }
  return parsed;
}

export async function extractPhrasesWithAI(
  settings: AppSettings,
  inputText: string
): Promise<ExtractedPhrase[]> {
  const system = `You extract the 4-5 most useful real-life conversational English chunks/phrases (B1-B2 level) from a text for a Russian-speaking learner.
Focus on multi-word expressions, phrasal verbs, or spoken transitions (not single basic words).
Return strictly valid JSON:
{
  "phrases": [
    {
      "phrase": "exact useful chunk",
      "meaningRu": "short natural Russian meaning",
      "insteadOf": "simpler textbook equivalent in English",
      "example": "one short fresh real-life example sentence",
      "exampleRu": "Russian translation of the example"
    }
  ]
}`;

  const raw = await callLLM(settings, system, `Extract useful phrases from this text:\n\n${inputText}`);
  const parsed = safeJsonParse<{ phrases?: ExtractedPhrase[] }>(raw);
  if (!parsed?.phrases?.length) {
    throw new Error('Could not extract phrases');
  }
  return parsed.phrases;
}

// Offline smart fallback extractor: matches curated phrases + common B1-B2 spoken chunks
const EXTRA_OFFLINE_PATTERNS: (ExtractedPhrase & { match: RegExp })[] = [
  {
    match: /\bheads[- ]up\b/i,
    phrase: 'quick heads-up',
    meaningRu: 'короткое предупреждение / держу в курсе',
    insteadOf: 'I want to inform you in advance',
    example: 'Just a quick heads-up: I will be offline for an hour after lunch.',
    exampleRu: 'Просто держу в курсе: я буду оффлайн час после обеда.',
  },
  {
    match: /\bwrap(?:ping)?\s+up\b/i,
    phrase: 'wrapping up',
    meaningRu: 'заканчиваю / закругляюсь с делом',
    insteadOf: 'I am finishing my task',
    example: 'Give me five minutes, I am just wrapping up this email.',
    exampleRu: 'Дай мне пять минут, я как раз дописываю это письмо.',
  },
  {
    match: /\bdouble[- ]check\b/i,
    phrase: 'double-check',
    meaningRu: 'перепроверить на всякий случай',
    insteadOf: 'Check one more time carefully',
    example: 'Let me double-check the flight time before we leave.',
    exampleRu: 'Дай я перепроверю время вылета, прежде чем мы выйдем.',
  },
  {
    match: /\bonce it clicks\b|\bit clicks\b/i,
    phrase: 'once it clicks',
    meaningRu: 'как только дойдёт / когда пазл сложится',
    insteadOf: 'When you finally understand it',
    example: 'Git feels confusing at first, but once it clicks, it is super easy.',
    exampleRu: 'Git сначала кажется запутанным, но как только разберёшься — всё супер просто.',
  },
  {
    match: /\bedge cases?\b/i,
    phrase: 'edge cases',
    meaningRu: 'крайние / нестандартные случаи',
    insteadOf: 'Unusual situations that might happen',
    example: 'The main flow works, now we just need to test a few edge cases.',
    exampleRu: 'Основной сценарий работает, осталось проверить пару крайних случаев.',
  },
  {
    match: /\bby the way\b/i,
    phrase: 'by the way',
    meaningRu: 'кстати',
    insteadOf: 'Also I want to add',
    example: 'By the way, did you get a chance to look at the slides?',
    exampleRu: 'Кстати, у тебя была минутка глянуть слайды?',
  },
  {
    match: /\bends? up\b|\bended up\b/i,
    phrase: 'end up doing something',
    meaningRu: 'в итоге оказаться / в конечном счёте сделать',
    insteadOf: 'Finally did something unexpectedly',
    example: 'We planned to stay for an hour and ended up talking until midnight.',
    exampleRu: 'Мы планировали зайти на час, а в итоге проболтали до полуночи.',
  },
];

export function extractPhrasesOffline(inputText: string): ExtractedPhrase[] {
  const lower = inputText.toLowerCase();
  const found: ExtractedPhrase[] = [];
  const seen = new Set<string>();

  // 1. Match against curated phrases
  for (const p of CURATED_PHRASES) {
    const core = p.phrase.toLowerCase().replace(/[?.!]/g, '');
    const tokens = core.split(/\s+/).filter((t) => t.length > 2 && t !== 'someone' && t !== 'something');
    const matched =
      lower.includes(core) ||
      (tokens.length >= 2 && tokens.every((t) => lower.includes(t.replace(/['’]s|['’]m/g, ''))));

    if (matched && !seen.has(p.phrase.toLowerCase())) {
      seen.add(p.phrase.toLowerCase());
      found.push({
        phrase: p.phrase,
        meaningRu: p.meaningRu,
        insteadOf: p.insteadOf,
        example: p.example,
        exampleRu: p.exampleRu,
      });
    }
  }

  // 2. Match extra offline patterns
  for (const pat of EXTRA_OFFLINE_PATTERNS) {
    if (pat.match.test(inputText) && !seen.has(pat.phrase.toLowerCase())) {
      seen.add(pat.phrase.toLowerCase());
      found.push({
        phrase: pat.phrase,
        meaningRu: pat.meaningRu,
        insteadOf: pat.insteadOf,
        example: pat.example,
        exampleRu: pat.exampleRu,
      });
    }
  }

  // 3. If user pasted arbitrary custom English text and nothing matched, extract interesting 2-4 word chunks
  if (found.length === 0) {
    const sentences = inputText
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 15);

    for (const sentence of sentences.slice(0, 3)) {
      const words = sentence.split(/\s+/);
      const snippet = words.slice(0, Math.min(5, words.length)).join(' ');
      found.push({
        phrase: snippet,
        meaningRu: 'Подключи Gemini/OpenAI в настройках для автоматического перевода и разбора произвольного текста',
        example: sentence,
      });
    }
  }

  return found.slice(0, 6);
}
