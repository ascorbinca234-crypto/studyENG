// Browser-native Speech Synthesis (TTS) and Speech Recognition (STT)

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

let cachedVoice: SpeechSynthesisVoice | null = null;
let currentSpeakingText: string | null = null;
const speakingListeners = new Set<(text: string | null) => void>();

function notifySpeaking(text: string | null) {
  currentSpeakingText = text;
  speakingListeners.forEach((fn) => fn(text));
}

export function getSpeakingText(): string | null {
  return currentSpeakingText;
}

export function subscribeSpeaking(listener: (text: string | null) => void): () => void {
  speakingListeners.add(listener);
  return () => {
    speakingListeners.delete(listener);
  };
}

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  // Prefer natural-sounding English voices
  const preferred = [
    (v: SpeechSynthesisVoice) => v.lang === 'en-US' && /Natural|Aria|Jenny|Google US English/i.test(v.name),
    (v: SpeechSynthesisVoice) => v.lang === 'en-GB' && /Natural|Sonia|Google UK English/i.test(v.name),
    (v: SpeechSynthesisVoice) => v.lang.startsWith('en-US'),
    (v: SpeechSynthesisVoice) => v.lang.startsWith('en'),
  ];

  for (const predicate of preferred) {
    const found = voices.find(predicate);
    if (found) {
      cachedVoice = found;
      return found;
    }
  }
  return null;
}

export function speakEnglish(text: string, rate = 0.95): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) return;
  window.speechSynthesis.cancel();

  const trimmed = text.trim();
  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = 'en-US';
  utterance.rate = rate;
  utterance.pitch = 1;

  const voice = cachedVoice || pickBestEnglishVoice();
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => notifySpeaking(trimmed);
  utterance.onend = () => {
    if (currentSpeakingText === trimmed) notifySpeaking(null);
  };
  utterance.onerror = () => {
    if (currentSpeakingText === trimmed) notifySpeaking(null);
  };

  notifySpeaking(trimmed);
  window.speechSynthesis.speak(utterance);
}

export interface SpeechRecognitionHandle {
  stop: () => void;
}

export function startEnglishListening(callbacks: {
  onTranscript: (text: string, isFinal: boolean) => void;
  onEnd: () => void;
  onError: (message: string) => void;
}): SpeechRecognitionHandle | null {
  if (!isSpeechRecognitionSupported()) {
    callbacks.onError('Голосовой ввод не поддерживается в этом браузере. Попробуй Chrome или Edge.');
    return null;
  }

  const w = window as unknown as Record<string, new () => {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
    onerror: ((e: { error: string }) => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
  }>;

  const SpeechRecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
  const recognition = new SpeechRecognitionCtor();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    let combined = '';
    let isFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      combined += event.results[i][0].transcript;
      if (event.results[i].isFinal) isFinal = true;
    }
    callbacks.onTranscript(combined.trim(), isFinal);
  };

  recognition.onerror = (event) => {
    if (event.error === 'no-speech') {
      callbacks.onError('Не услышал речь — попробуй ещё раз поближе к микрофону.');
    } else if (event.error === 'not-allowed') {
      callbacks.onError('Нет доступа к микрофону. Разреши его в настройках браузера.');
    } else {
      callbacks.onError(`Ошибка микрофона: ${event.error}`);
    }
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError('Не удалось запустить микрофон.');
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
  };
}
