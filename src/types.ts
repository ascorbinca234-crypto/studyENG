export type Category = 'work' | 'life' | 'content';

export type TabId = 'home' | 'roleplay' | 'phrases' | 'lab' | 'vault';

export type AIProvider = 'none' | 'gemini' | 'openai';

export interface AppSettings {
  aiProvider: AIProvider;
  apiKey: string;
  speechRate: number; // 0.8 or 1.0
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
  phrase: string;
  meaningRu: string;
  category: Category;
  vibe: string;
  insteadOf: string;
  example: string;
  exampleRu: string;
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
