export type Category = 'core' | 'science' | 'work' | 'life' | 'content';

export type TabId = 'home' | 'grind' | 'roleplay' | 'phrases' | 'lab' | 'vault';

export type AIProvider = 'none' | 'gemini' | 'openai';

export interface AppSettings {
  aiProvider: AIProvider;
  apiKey: string;
  speechRate: number; // 0.82 or 0.95
  showHintsByDefault: boolean;
}

export interface NativeUpgrade {
  youSaid: string;
  nativeWay: string;
  whyRu: string;
}

export interface RoleplayStep {
  partnerLine: string;
  partnerLineRu: string;
  suggestions: {
    text: string;
    tag: 'Просто (A2)' | 'Естественно (B1)' | 'Как носитель';
  }[];
  nativeUpgrade: {
    nativeWay: string;
    whyRu: string;
  };
}

export interface Scenario {
  id: string;
  title: string;
  subtitle: string;
  category: Category;
  durationMin: number;
  partnerName: string;
  partnerRole: string;
  contextRu: string;
  systemPrompt: string;
  steps: RoleplayStep[];
  closingLine: string;
  closingLineRu: string;
}

export interface PhraseItem {
  id: string;
  phrase: string; // Core phrase or construction title
  pattern: string; // Reusable sentence frame with [slots]
  whenToUseRu: string; // Exact real-life situation cue
  meaningRu: string;
  category: Category;
  group?: string; // Optional sub-section label (e.g. for Core Conversation 10 blocks)
  vibe: string;
  insteadOf: string;
  example: string;
  exampleRu: string;
  slotOptions?: string[]; // Quick drop-in fillers for interactive practice
  quizSentence: string; // Use ___ as blank
  quizAnswer: string;
  distractors: string[];
}

export interface SavedPhrase {
  id: string;
  phrase: string;
  meaningRu: string;
  example: string;
  exampleRu?: string;
  insteadOf?: string;
  source: string;
  status: 'new' | 'active';
  addedAt: number;
}

export interface SessionLog {
  date: string; // YYYY-MM-DD
  minutes: number;
  sessionsCount: number;
}

export type SRSRating = 'again' | 'good' | 'easy';

export interface SRSCardState {
  itemId: string;
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}
